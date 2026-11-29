"""Bounded CPU frame storage and streaming H.264 output for local video jobs."""
from fractions import Fraction
import av
import torch


def render_pixels(pixels):
    if pixels.dtype == torch.uint8:
        return pixels
    return pixels.float().clamp(-1, 1).mul(127.5).add(127.5).round().to(torch.uint8)


def append_pixels(history, current, overlap=0):
    if overlap <= 0:
        return torch.cat([history, current], dim=2)
    if min(history.shape[2], current.shape[2]) < overlap:
        raise ValueError('The video sections do not contain their requested overlap')
    weights = torch.linspace(1, 0, overlap, dtype=torch.float32).view(1, 1, -1, 1, 1)
    blended = (weights * history[:, :, -overlap:].float()
               + (1 - weights) * current[:, :, :overlap].float()).round().clamp(0, 255).to(torch.uint8)
    return torch.cat([history[:, :, :-overlap], blended, current[:, :, overlap:]], dim=2)


def write_video(pixels, filename, fps=30, crf=18, maximum_seconds=30):
    if pixels.ndim != 5 or pixels.shape[0] != 1 or pixels.shape[1] != 3:
        raise ValueError('Expected one RGB video')
    frame_count = min(pixels.shape[2], int(float(maximum_seconds) * float(fps) + 1e-6))
    if frame_count < 1:
        raise ValueError('The video is empty')
    with av.open(str(filename), 'w', options={'movflags': '+faststart'}) as container:
        stream = container.add_stream('libx264', rate=Fraction(fps))
        stream.width, stream.height = int(pixels.shape[4]), int(pixels.shape[3])
        stream.pix_fmt = 'yuv420p'
        stream.options = {'crf': str(int(crf)), 'preset': 'fast'}
        for index in range(frame_count):
            rgb = render_pixels(pixels[0, :, index]).permute(1, 2, 0).contiguous().cpu().numpy()
            frame = av.VideoFrame.from_ndarray(rgb, format='rgb24')
            for packet in stream.encode(frame):
                container.mux(packet)
        for packet in stream.encode():
            container.mux(packet)
