"""Create the starting frame locally, then write a FramePack video job."""
from pathlib import Path
import argparse
import json
import os
import re
import time
import traceback
from video_state import write_json
from video_lock import GpuLock

ROOT = Path('D:/Hadron-Video')
os.environ.update(HF_HOME=str(ROOT / 'models'), HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1',
                  HF_HUB_DISABLE_TELEMETRY='1', TEMP=str(ROOT / 'temp'), TMP=str(ROOT / 'temp'))
parser = argparse.ArgumentParser()
parser.add_argument('--scene', required=True)
arguments = parser.parse_args()
scene = json.loads(Path(arguments.scene).read_text(encoding='utf-8-sig'))
if not re.fullmatch(r'[A-Za-z0-9_-]{1,80}', scene['id']):
    raise ValueError('Invalid scene identifier')
folder = ROOT / 'projects' / scene['id']
folder.mkdir(parents=True, exist_ok=False)
status_file = folder / 'image-status.json'
status = dict(success=False, stage='loading local image model', started=time.time())


def save(stage=None, **details):
    if stage:
        status['stage'] = stage
    status.update(details)
    write_json(status_file, status)


save()
gpu_lock = GpuLock(ROOT)
try:
    gpu_lock.acquire()
    import torch
    from diffusers import StableDiffusionPipeline
    receipt = json.loads((ROOT / 'runtime/setup-logs/initial-image-model-status.json').read_text())
    if not receipt.get('success'):
        raise RuntimeError('The starting-image model has not verified yet')
    prompt = scene['description'].strip()
    if not prompt or len(prompt) > 3000:
        raise ValueError('A scene description of 1–3000 characters is required')
    pipe = StableDiffusionPipeline.from_pretrained(receipt['models'][0]['path'], variant='fp16',
                torch_dtype=torch.float16, local_files_only=True, use_safetensors=True)
    pipe.enable_model_cpu_offload()
    pipe.enable_attention_slicing('max')

    def progress(pipeline, step, timestep, values):
        save('drawing starting frame', step=step+1, totalSteps=len(pipeline.scheduler.timesteps))
        return values

    result = pipe(prompt, negative_prompt=scene.get('negativePrompt', ''), width=512, height=512, num_inference_steps=20, guidance_scale=7.5,
                  generator=torch.Generator('cpu').manual_seed(int(scene.get('seed', 42))),
                  callback_on_step_end=progress)
    if any(result.nsfw_content_detected or []):
        raise RuntimeError('The local image model flagged the starting image; no video job was created')
    image = folder / 'starting-frame.png'
    result.images[0].save(image)
    job = dict(id=scene['id'], image=str(image), prompt=scene['motion'],
               seconds=scene.get('seconds', 2.4), steps=scene.get('steps', 10),
               resolution=scene.get('resolution', 384), seed=scene.get('seed', 42),
               teaCache=True, preservedGpuGB=3.0)
    (folder / 'job.json').write_text(json.dumps(job, indent=2))
    save('complete', success=True, image=str(image), job=str(folder / 'job.json'),
         elapsedSeconds=time.time()-status['started'])
except BaseException as error:
    traceback.print_exc()
    save('failed', error=str(error))
finally:
    save(finished=time.time())
    gpu_lock.release()
print(json.dumps(status))
raise SystemExit(0 if status['success'] else 1)
