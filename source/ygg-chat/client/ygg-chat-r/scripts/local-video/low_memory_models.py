"""Compact CPU weight storage with ordinary fp16/bf16 computation on the GPU."""
import gc
import json
import time
from pathlib import Path
import torch
from accelerate import init_empty_weights
from accelerate.utils import set_module_tensor_to_device
from safetensors import safe_open


def load_compact_model(model_class, folder, progress):
    folder = Path(folder)
    if hasattr(model_class, 'load_config'):
        config = model_class.load_config(str(folder))
        with init_empty_weights():
            model = model_class.from_config(config)
    else:
        from transformers import AutoConfig
        config = AutoConfig.from_pretrained(str(folder), local_files_only=True)
        config._attn_implementation = 'sdpa'
        with init_empty_weights():
            model = model_class(config)
    index = next(folder.glob('*.safetensors.index.json'))
    mapping = json.loads(index.read_text())['weight_map']
    shards = sorted(set(mapping.values()))
    loaded = 0
    last_progress = 0
    for shard_number, shard in enumerate(shards, 1):
        progress(model_class.__name__, shard_number, len(shards), loaded, len(mapping))
        with safe_open(str(folder / shard), framework='pt', device='cpu', backend='pread') as stream:
            for name in stream.keys():
                view = stream.get_tensor(name)
                dtype = torch.float8_e4m3fn if view.is_floating_point() and view.ndim >= 2 else view.dtype
                # All parameters own their storage. Keeping even a small norm as a
                # view would retain an entire mapped shard's Windows commit charge.
                value = view.to(device='cpu', dtype=dtype, copy=True)
                set_module_tensor_to_device(model, name, 'cpu', value=value, dtype=dtype)
                del view, value
                loaded += 1
                if time.monotonic() - last_progress > 2:
                    progress(model_class.__name__, shard_number, len(shards), loaded, len(mapping))
                    last_progress = time.monotonic()
        gc.collect()
    if loaded != len(mapping) or any(value.is_meta for value in model.state_dict().values()):
        raise RuntimeError('Compact model loading left missing weights')
    return model.eval().requires_grad_(False)


def install_compact_swap(model, device, compute_dtype):
    for module in model.modules():
        original_class = module.__class__

        def get_attribute(self, name, original_class=original_class):
            parameters = self.__dict__.get('_parameters', {})
            if name in parameters:
                parameter = parameters[name]
                if parameter is None:
                    return None
                kwargs = {'device': device}
                if parameter.is_floating_point():
                    kwargs['dtype'] = self.__dict__.get('_hadron_compute_dtype', compute_dtype)
                # Inference only: never construct another trainable Parameter.
                return parameter.to(**kwargs)
            buffers = self.__dict__.get('_buffers', {})
            if name in buffers:
                buffer = buffers[name]
                return None if buffer is None else buffer.to(device=device)
            return super(original_class, self).__getattr__(name)

        module.__class__ = type('HadronCompact_' + original_class.__name__, (original_class,),
                                {'__getattr__': get_attribute})
