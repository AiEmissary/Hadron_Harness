# Hadron local video engine prototype

This is an optional Windows prototype of a local video engine. It is separate from the Hadron desktop chat interface. It does not rebuild or change the installer, saved chats, provider sign-ins, or Andromeda. Its large runtime, model files, temporary data and generated scenes stay in `D:\Hadron-Video`.

The engine uses FramePack for image-to-video and Stable Diffusion v1.5 for a starting image from a description. Inference runs locally after the model downloads; no paid video API or additional provider sign-in is used. Model quality and composition remain model-dependent. This is not a production promise of precise scene editing or fast rendering.

For editable 2D and 3D animation, the user has chosen Remotion/Three.js in `../animation`, now connected to the development app's chat and existing preview through an optional local runtime. That is the preferred direction for precise scene changes. This neural engine remains a separate optional photographic experiment. The installer has not been rebuilt for either engine.

## Installation

Requirements: Windows, Git, an existing 64-bit Python 3.12 interpreter, an NVIDIA RTX 30-series or newer GPU with at least 6 GB VRAM, and enough system memory. Initial installation needs roughly 70 GB free on D:. The tested machine has an RTX 3060 Laptop GPU, 6 GB VRAM and about 28 GB usable RAM. The scripts do not alter the graphics driver, page file, Windows execution policy or user account configuration.

From this directory, run in PowerShell:

```powershell
.\Setup-Local-Video.ps1 -BasePython C:\Python312\python.exe
```

Choose the actual path to your own Python 3.12 installation. Do not use an unrelated application's virtual environment. The setup creates a separate environment, pins the upstream source and downloads approximately 42.9 GB of video model data plus 2.74 GB of image model data. Large weights are checked against their published SHA-256 hashes. Interrupted downloads can resume. Existing runtime scripts are backed up before replacement; source checkouts with tracked edits are not reset.

Weights, environments, caches, scene requests, generated media and local reports are not included in this Git repository or in the current Hadron installer. A clean-PC installation of the combined setup script remains a separate acceptance check; its underlying steps were exercised on the development PC.

## A scene from a description

Create a JSON scene file, using a new `id` for each version:

```json
{
  "id": "my-scene-001",
  "description": "A small red ball on a wooden tabletop, wide shot, soft daylight",
  "negativePrompt": "cropped, text, watermark",
  "motion": "The red ball rolls slowly to the right. The camera stays still.",
  "seconds": 2.4,
  "steps": 10,
  "resolution": 320,
  "seed": 42
}
```

```powershell
& D:\Hadron-Video\runtime\framepack-venv\Scripts\python.exe D:\Hadron-Video\runtime\Generate-Scene-Image.py --scene D:\path\scene.json
& C:\Python312\python.exe D:\Hadron-Video\runtime\Supervise-Video-Test.py --job D:\Hadron-Video\projects\my-scene-001\job.json
```

The first command creates a starting image and a video job in a new project directory. Its existing safety checker remains enabled. The second command supervises generation and decoding. A job can also reference an existing image directly: supply `id`, `image`, `prompt`, `seconds`, `steps`, `resolution`, `seed`, `teaCache` and `preservedGpuGB` in a job JSON file. Run jobs through the supervisor; the lower-level worker files are implementation details.

Accepted duration is 1–30 seconds, at 30 fps. Resolution is an approximate area target; output dimensions depend on the starting image's aspect ratio. Supported targets are 256, 320, 384, 448, 512 and 640. Smaller targets and fewer sampling steps trade detail for speed. Only short clips have been validated on the test laptop; a 30-second render has not been benchmarked and can take hours.

## Memory and progress

Text and video model weights use compact FP8 CPU storage with fp16/bf16 GPU computation. The final projection retains fp32 computation. This reduces memory requirements and can change results compared with full-precision weights. File data is read with safetensors' `pread` backend instead of retaining whole mapped weight files. Preparation models are released before the video model is loaded.

Generation saves small safetensors checkpoints before the large process exits. A fresh process then loads only the frame decoder. This avoids holding the large video model and decoding workspace at the same time. Completed sections are blended in bounded uint8 CPU storage and encoded frame by frame to H.264 MP4. The final clip is decoded again to verify frame count, frame rate and requested duration. Job `success` becomes true only after that verification.

Progress and logs are under `outputs/<id>` and `runtime/setup-logs`. Status updates use atomic replacement with bounded retries for Windows reader locks. One supervised image/video job may use the runtime at a time. The supervisor monitors available physical RAM and system commit headroom; it stops only its own worker tree if resources become too low. It does not stop other applications.

To request cancellation, create `outputs/<id>/cancel.requested`. The generator checks between model-loading updates and sampling steps; the decoder checks between sections. A single sampling step may take tens of seconds. Complete latent checkpoints survive failures. To retry decoding without regenerating, wait until the generator and all other local image/video jobs have ended, then run:

```powershell
& D:\Hadron-Video\runtime\framepack-venv\Scripts\python.exe D:\Hadron-Video\runtime\Decode-Video-Job.py --progress D:\Hadron-Video\outputs\my-scene-001\progress.json
```

Use a new scene/job identifier to regenerate. Earlier output directories are retained.

## Validation and integration status

- CUDA bf16 matrix multiplication and attention tests passed.
- Compact CPU weights with fp32 GPU output projection passed.
- Streaming H.264 encoding, overlap blending and duration capping passed.
- A Windows reader held the status file open for half a second; the writer retried and completed.
- A second process was refused while the GPU job lock was held; the lock was reusable after release.
- A complete 2.4-second, 72-frame, 512×320 local video was generated, decoded and visually inspected. It took approximately 13.5 minutes on the test laptop.
- Starting-image generation from text passed, at 512×512 in approximately 24 seconds.
- A complete description-to-starting-image-to-video test passed: 36 frames, 1.2 seconds, 320×320, H.264. It was decoded again and visually inspected. This includes the Windows progress-file retry correction.

The desktop chat/tool bridge, preview playback integration, a clean-PC setup test and installer integration remain separate work. This folder provides the tested engine prototype, not an enabled video feature in the current desktop installer.

## Upstream sources and licences

- [FramePack](https://github.com/lllyasviel/FramePack), pinned to `97fe5dbe06ac1f337ece08935b1076a35eefeeb9`. The upstream checkout is kept separately and unmodified. Its Apache-2.0 licence and additional per-file licences, including CC BY-SA 4.0 sampling code by Lvmin Zhang, remain applicable.
- [FramePack model](https://huggingface.co/lllyasviel/FramePackI2V_HY), [HunyuanVideo components](https://huggingface.co/hunyuanvideo-community/HunyuanVideo), and [image encoder](https://huggingface.co/lllyasviel/flux_redux_bfl). Model cards and their separate model licences remain applicable.
- [Stable Diffusion v1.5 model mirror](https://huggingface.co/stable-diffusion-v1-5/stable-diffusion-v1-5), with the CreativeML OpenRAIL-M licence and original attribution.

Download manifests record the exact revisions, file sizes and published hashes. Model cards and available licence files are retained with downloaded models. Python packages retain their own licences. No model weights or third-party Python binaries are redistributed in this source folder.
