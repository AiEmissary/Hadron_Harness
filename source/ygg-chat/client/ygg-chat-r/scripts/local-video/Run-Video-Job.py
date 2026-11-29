"""Isolated, headless FramePack prototype; no Hadron or Andromeda profile access.

Uses the Apache-2.0 licensed upstream sampling worker from the pinned FramePack
checkout, with local model paths and explicit error propagation. Model licences
remain applicable separately. The upstream source is not modified.
"""
from pathlib import Path
import argparse
import ast
import hashlib
import html
import json
import math
import os
import re
import sys
import time
import traceback
from video_state import write_json

ROOT = Path('D:/Hadron-Video')
UPSTREAM = ROOT / 'runtime/FramePack'
SOURCE_SHA256 = '35784cd34ee8165e67ca0d3bdab0253ffce094a4f07206b4dab18130ad8021b5'


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--job', required=True)
    arguments = parser.parse_args()
    job_file = Path(arguments.job).resolve()
    config = json.loads(job_file.read_text(encoding='utf-8-sig'))
    job_name = config['id']
    if not re.fullmatch(r'[A-Za-z0-9_-]{1,80}', job_name):
        raise ValueError('Invalid job identifier')
    seconds = float(config.get('seconds', 2.4))
    steps = int(config.get('steps', 10))
    resolution = int(config.get('resolution', 384))
    if not (1 <= seconds <= 30 and 4 <= steps <= 50 and resolution in (256, 320, 384, 448, 512, 640)):
        raise ValueError('Unsupported duration, sampling steps or resolution')
    prompt = config['prompt'].strip()
    if not prompt or len(prompt) > 3000:
        raise ValueError('A motion prompt of 1–3000 characters is required')
    input_image_path = Path(config['image']).resolve(strict=True)
    output_dir = ROOT / 'outputs' / job_name
    output_dir.mkdir(parents=True, exist_ok=False)
    progress_file = output_dir / 'progress.json'
    cancel_file = output_dir / 'cancel.requested'
    state = dict(id=job_name, success=False, stage='starting', started=time.time(),
                 request=config, outputDirectory=str(output_dir), partialVideos=[])

    def save(stage=None, **details):
        if stage:
            state['stage'] = stage
        state.update(details)
        state['updated'] = time.time()
        write_json(progress_file, state)

    save()
    try:
        os.environ.update(HF_HOME=str(ROOT / 'models'), HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1',
                          HF_HUB_DISABLE_TELEMETRY='1', GRADIO_ANALYTICS_ENABLED='False',
                          TEMP=str(ROOT / 'temp'), TMP=str(ROOT / 'temp'))
        os.environ.pop('HF_TOKEN', None)
        # Loading these local, verified weights never needs provider sign-ins.
        models_receipt = json.loads((ROOT / 'runtime/setup-logs/model-download-status.json').read_text())
        if not models_receipt.get('success'):
            raise RuntimeError('The pinned model download has not verified yet')
        model_paths = {x['repo']: x['path'] for x in models_receipt['models']}
        source_path = UPSTREAM / 'demo_gradio.py'
        source = source_path.read_bytes().replace(b'\r\n', b'\n')
        if hashlib.sha256(source).hexdigest() != SOURCE_SHA256:
            raise RuntimeError('The upstream worker changed; review it before running')
        tree = ast.parse(source, filename=str(source_path))
        # Keep the original imports, model setup and worker; omit all UI/server code.
        worker_index = next(i for i, node in enumerate(tree.body)
                            if isinstance(node, ast.FunctionDef) and node.name == 'worker')
        tree.body = [node for node in tree.body[:worker_index + 1]
                     if isinstance(node, (ast.Import, ast.ImportFrom))
                     or isinstance(node, ast.FunctionDef) and node.name == 'worker']
        tree.body = [node for node in tree.body if not (isinstance(node, ast.Import)
                     and any(alias.name == 'gradio' for alias in node.names))]

        class LocalPaths(ast.NodeTransformer):
            preparation_hooks = 0
            def visit_Call(self, node):
                self.generic_visit(node)
                if isinstance(node.func, ast.Attribute) and node.func.attr == 'from_pretrained' and node.args:
                    value = node.args[0]
                    if isinstance(value, ast.Constant) and value.value in model_paths:
                        node.args[0] = ast.Constant(model_paths[value.value])
                        node.keywords.append(ast.keyword(arg='local_files_only', value=ast.Constant(True)))
                return node

            def visit_Assign(self, node):
                self.generic_visit(node)
                if any(isinstance(t, ast.Name) and t.id == 'outputs_folder' for t in node.targets):
                    node.value = ast.Constant(str(output_dir))
                if any(isinstance(t, ast.Subscript) and isinstance(t.slice, ast.Constant)
                       and t.slice.value == 'HF_HOME' for t in node.targets):
                    node.value = ast.Constant(str(ROOT / 'models'))
                if (any(isinstance(t, ast.Name) and t.id == 'image_encoder_last_hidden_state' for t in node.targets)
                        and isinstance(node.value, ast.Attribute) and node.value.attr == 'last_hidden_state'):
                    self.preparation_hooks += 1
                    return [node, ast.Expr(ast.Call(func=ast.Name(id='prepare_sampling_models', ctx=ast.Load()), args=[], keywords=[]))]
                if any(isinstance(t, ast.Name) and t.id in ('history_pixels', 'current_pixels') for t in node.targets) and isinstance(node.value, ast.Call):
                    node.value = ast.Call(func=ast.Name(id='render_pixels', ctx=ast.Load()), args=[node.value], keywords=[])
                return node

            def visit_Attribute(self, node):
                self.generic_visit(node)
                if isinstance(node.value, ast.Name) and node.value.id == 'transformer' and node.attr == 'dtype':
                    return ast.Attribute(value=ast.Name(id='torch', ctx=ast.Load()), attr='bfloat16', ctx=ast.Load())
                return node

            def visit_Expr(self, node):
                self.generic_visit(node)
                if isinstance(node.value, ast.Call) and isinstance(node.value.func, ast.Name):
                    if node.value.func.id == 'offload_model_from_device_for_memory_preservation':
                        return ast.Expr(ast.Call(func=ast.Name(id='release_sampling_model', ctx=ast.Load()), args=[], keywords=[]))
                    if node.value.func.id == 'move_model_to_device_with_memory_preservation':
                        return [ast.Expr(ast.Call(func=ast.Name(id='prepare_sampling_models', ctx=ast.Load()), args=[], keywords=[])), node]
                return node

            def visit_ExceptHandler(self, node):
                self.generic_visit(node)
                # Upstream's interactive worker logs errors and returns normally.
                # A headless job must report failure, including partial rendering.
                if node.type is None:
                    node.body.append(ast.Raise())
                return node

            def visit_For(self, node):
                self.generic_visit(node)
                if isinstance(node.target, ast.Name) and node.target.id == 'latent_padding':
                    boundary = next(i for i, item in enumerate(node.body)
                        if isinstance(item, ast.Assign) and any(isinstance(t, ast.Name)
                        and t.id == 'history_latents' for t in item.targets))
                    checkpoint = ast.Expr(ast.Call(func=ast.Name(id='record_latent_section', ctx=ast.Load()),
                        args=[ast.Name(id=name, ctx=ast.Load()) for name in
                              ('history_latents', 'total_generated_latent_frames', 'latent_window_size', 'is_last_section')], keywords=[]))
                    node.body = node.body[:boundary+1] + [checkpoint,
                        ast.If(test=ast.Name(id='is_last_section', ctx=ast.Load()), body=[ast.Break()], orelse=[])]
                return node

        adapter = LocalPaths()
        tree = ast.fix_missing_locations(adapter.visit(tree))
        if adapter.preparation_hooks != 1:
            raise RuntimeError('The reviewed worker must have exactly one preparation boundary')
        sys.path.insert(0, str(UPSTREAM))
        sys.argv = ['hadron-framepack-worker']
        save('loading local video models')
        namespace = {'__file__': str(source_path), '__name__': 'hadron_framepack_worker'}
        exec(compile(tree, str(source_path), 'exec'), namespace)
        import numpy as np
        import torch
        import gc
        from PIL import Image
        from low_memory_models import load_compact_model, install_compact_swap
        from video_outputs import render_pixels, append_pixels, write_video
        namespace['render_pixels'] = render_pixels
        namespace['soft_append_bcthw'] = append_pixels
        namespace['save_bcthw_as_mp4'] = lambda pixels, filename, fps=30, crf=18: write_video(
            pixels, filename, fps=fps, crf=crf, maximum_seconds=seconds)

        def model_progress(name, shard, total_shards, loaded, total):
            if cancel_file.exists():
                raise KeyboardInterrupt('Video job cancelled')
            save('loading compact ' + name, shard=shard, totalShards=total_shards,
                 loadedParameters=loaded, totalParameters=total)

        def pretrained(name, model_name, subfolder, **kwargs):
            folder = str(Path(model_paths[model_name]) / subfolder)
            return namespace[name].from_pretrained(folder, local_files_only=True, **kwargs)

        namespace['high_vram'] = False
        namespace['outputs_folder'] = str(output_dir)
        namespace['transformer'] = torch.nn.Module()
        namespace['text_encoder'] = load_compact_model(namespace['LlamaModel'],
            Path(model_paths['hunyuanvideo-community/HunyuanVideo']) / 'text_encoder', model_progress)
        install_compact_swap(namespace['text_encoder'], namespace['gpu'], torch.float16)
        namespace['text_encoder_2'] = pretrained('CLIPTextModel', 'hunyuanvideo-community/HunyuanVideo',
                                                'text_encoder_2', torch_dtype=torch.float16).eval().requires_grad_(False)
        namespace['tokenizer'] = pretrained('LlamaTokenizerFast', 'hunyuanvideo-community/HunyuanVideo', 'tokenizer')
        namespace['tokenizer_2'] = pretrained('CLIPTokenizer', 'hunyuanvideo-community/HunyuanVideo', 'tokenizer_2')
        namespace['vae'] = pretrained('AutoencoderKLHunyuanVideo', 'hunyuanvideo-community/HunyuanVideo',
                                     'vae', torch_dtype=torch.float16).eval().requires_grad_(False)
        namespace['vae'].enable_slicing()
        namespace['vae'].enable_tiling()
        namespace['feature_extractor'] = pretrained('SiglipImageProcessor', 'lllyasviel/flux_redux_bfl', 'feature_extractor')
        namespace['image_encoder'] = pretrained('SiglipVisionModel', 'lllyasviel/flux_redux_bfl',
                                               'image_encoder', torch_dtype=torch.float16).eval().requires_grad_(False)

        def prepare_sampling_models():
            if namespace.get('sampling_models_loaded'):
                return
            save('releasing image and text models')
            namespace['unload_complete_models']()
            for key in ('text_encoder', 'text_encoder_2', 'image_encoder'):
                namespace[key] = torch.nn.Module()
            gc.collect()
            torch.cuda.empty_cache()
            namespace['transformer'] = load_compact_model(namespace['HunyuanVideoTransformer3DModelPacked'],
                model_paths['lllyasviel/FramePackI2V_HY'], model_progress)
            namespace['transformer'].high_quality_fp32_output_for_inference = True
            namespace['transformer'].proj_out._hadron_compute_dtype = torch.float32
            install_compact_swap(namespace['transformer'], namespace['gpu'], torch.bfloat16)
            namespace['sampling_models_loaded'] = True

        namespace['prepare_sampling_models'] = prepare_sampling_models

        def release_sampling_model():
            save('releasing video model before frame decoding')
            namespace['transformer'] = torch.nn.Module()
            namespace['sampling_models_loaded'] = False
            gc.collect()
            torch.cuda.empty_cache()

        namespace['release_sampling_model'] = release_sampling_model

        def record_latent_section(history, generated_frames, window, is_last):
            from safetensors.torch import save_file
            sections = state.setdefault('latentSections', [])
            count = generated_frames if not sections else window*2 + (1 if is_last else 0)
            path = output_dir / ('latents-' + str(len(sections)+1) + '.safetensors')
            save('checkpointing generated video section')
            save_file({'latents': history[:, :, :count].detach().cpu().contiguous()}, str(path))
            sections.append(dict(path=str(path), overlap=window*4-3, isLast=is_last))
            save('video section checkpoint saved')

        namespace['record_latent_section'] = record_latent_section
        save('preparation models loaded', gpu=str(torch.cuda.get_device_name()), cpuWeightStorage='FP8',
             freeGpuGB=namespace['get_cuda_free_memory_gb']())

        class InputQueue:
            def top(self):
                return 'end' if cancel_file.exists() else None

        class OutputQueue:
            def push(self, item):
                flag, data = item
                if flag == 'file':
                    state['partialVideos'].append(str(Path(data).resolve()))
                    save('rendered video section')
                elif flag == 'progress':
                    torch.cuda.empty_cache()
                    _, description, markup = data
                    text = html.unescape(re.sub('<[^>]*>', ' ', markup))
                    hint = re.search(r'Sampling\s+\d+/\d+', text)
                    stage = hint.group() if hint else re.sub(r'\s+', ' ', text).strip()[-250:]
                    save(stage or 'working', description=description)

        class Stream:
            input_queue = InputQueue()
            output_queue = OutputQueue()

        namespace['stream'] = Stream()
        original_bucket = namespace['find_nearest_bucket']

        def sized_bucket(h, w, resolution=640):
            height, width = original_bucket(h, w, 640)
            target = int(config.get('resolution', 384))
            scale = target / math.sqrt(height * width)
            return max(64, round(height * scale / 64) * 64), max(64, round(width * scale / 64) * 64)

        namespace['find_nearest_bucket'] = sized_bucket
        image = np.asarray(Image.open(input_image_path).convert('RGB'))
        expected_sections = math.ceil(seconds * 30 / 36)
        namespace['worker'](image, prompt, '', int(config.get('seed', 42)), expected_sections*36/30, 9, steps,
                            1.0, 10.0, 0.0, float(config.get('preservedGpuGB', 3.0)),
                            bool(config.get('teaCache', True)), 18)
        if cancel_file.exists():
            raise KeyboardInterrupt('Video job cancelled')
        if len(state.get('latentSections', [])) != expected_sections:
            raise RuntimeError('The worker ended before all video sections were produced')
        save('awaiting frame decoding', generationComplete=True, generationElapsedSeconds=time.time()-state['started'])
    except BaseException as error:
        traceback.print_exc()
        save('cancelled' if isinstance(error, KeyboardInterrupt) else 'failed', error=str(error),
             elapsedSeconds=time.time()-state['started'])
    finally:
        if state.get('generationComplete'):
            save(generationProcessFinished=time.time())
        else:
            save(finished=time.time())
    print(json.dumps(state))
    return 0 if state.get('generationComplete') else 1


if __name__ == '__main__':
    raise SystemExit(main())
