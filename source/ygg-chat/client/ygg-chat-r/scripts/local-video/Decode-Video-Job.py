"""Decode verified local latent checkpoints in a fresh GPU process."""
from pathlib import Path
import argparse
import json
import os
import sys
import time
import traceback
from video_state import write_json

ROOT = Path('D:/Hadron-Video')
os.environ.update(HF_HOME=str(ROOT / 'models'), HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1',
                  HF_HUB_DISABLE_TELEMETRY='1', TEMP=str(ROOT / 'temp'), TMP=str(ROOT / 'temp'))
parser = argparse.ArgumentParser()
parser.add_argument('--progress', required=True)
arguments = parser.parse_args()
progress = Path(arguments.progress).resolve(strict=True)
if not progress.is_relative_to((ROOT / 'outputs').resolve()):
    raise ValueError('The video checkpoint is outside the output store')
state = json.loads(progress.read_text())


def save(stage=None, **details):
    if stage:
        state['stage'] = stage
    state.update(details)
    state['updated'] = time.time()
    write_json(progress, state)


try:
    state.pop('finished', None)
    state.pop('error', None)
    save('loading frame decoder', success=False, partialVideos=[], decodeStarted=time.time())
    import torch
    import av
    from diffusers import AutoencoderKLHunyuanVideo
    from safetensors.torch import load_file
    from video_outputs import render_pixels, append_pixels, write_video
    if not state.get('generationComplete'):
        raise RuntimeError('The video generator did not finish all requested sections')
    sys.path.insert(0, str(ROOT / 'runtime/FramePack'))
    from diffusers_helper.hunyuan import vae_decode
    vae = AutoencoderKLHunyuanVideo.from_pretrained(
        str(ROOT / 'models/hunyuanvideo-community--HunyuanVideo/vae'),
        torch_dtype=torch.float16, local_files_only=True).eval().requires_grad_(False)
    vae.enable_slicing()
    vae.enable_tiling(tile_sample_min_height=192, tile_sample_min_width=192,
                      tile_sample_min_num_frames=8, tile_sample_stride_height=128,
                      tile_sample_stride_width=128, tile_sample_stride_num_frames=4)
    vae.to('cuda')
    pixels = None
    with torch.inference_mode():
        for index, section in enumerate(state['latentSections'], 1):
            if (progress.parent / 'cancel.requested').exists():
                raise KeyboardInterrupt('Video job cancelled')
            path = Path(section['path']).resolve(strict=True)
            if not path.is_relative_to(progress.parent):
                raise ValueError('Invalid latent checkpoint path')
            save('decoding video section', section=index, totalSections=len(state['latentSections']))
            latent = load_file(str(path), device='cpu')['latents']
            decoded = render_pixels(vae_decode(latent, vae).cpu())
            pixels = decoded if pixels is None else append_pixels(decoded, pixels, section['overlap'])
            del latent, decoded
            output = progress.parent / ('section-' + str(index) + '.mp4')
            save('encoding playable video', section=index)
            write_video(pixels, output, fps=30, crf=18, maximum_seconds=state['request']['seconds'])
            state['partialVideos'].append(str(output))
            save(video=str(output))
    save('verifying rendered video')
    with av.open(str(output)) as container:
        video = container.streams.video[0]
        width, height, fps = video.width, video.height, float(video.average_rate)
        frames = sum(1 for _ in container.decode(video=0))
    expected_frames = int(float(state['request']['seconds'])*30 + 1e-6)
    if frames != expected_frames or abs(fps-30) > .001:
        raise RuntimeError('The rendered video has an invalid length')
    save('complete', success=True, video=str(output), frames=frames, fps=fps,
         seconds=frames/fps, width=width, height=height, elapsedSeconds=time.time()-state['started'])
except BaseException as error:
    traceback.print_exc()
    save('cancelled' if isinstance(error, KeyboardInterrupt) else 'failed', success=False, error=str(error))
finally:
    save(finished=time.time())
print(json.dumps(state))
raise SystemExit(0 if state['success'] else 1)
