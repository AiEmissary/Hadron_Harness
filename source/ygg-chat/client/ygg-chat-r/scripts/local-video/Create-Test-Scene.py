"""Create a local, synthetic input image for the first video smoke test."""
from pathlib import Path
import json
import math
import struct
import zlib

root = Path('D:/Hadron-Video/projects/local-video-test')
root.mkdir(parents=True, exist_ok=True)
width, height = 640, 384
raw = bytearray()
for y in range(height):
    raw.append(0)
    for x in range(width):
        if y < 240:
            color = [int(190 + y*.07), int(210+y*.05), 224]
        else:
            grain = math.sin(x*.1 + y*.03)*2
            color = [int(160+grain), int(126+grain), int(92+grain)]
            shadow = math.exp(-((x-270)/105)**2 - ((y-293)/19)**2)*.5
            color = [int(c*(1-shadow)) for c in color]
        dx, dy = (x-250)/72, (y-221)/72
        radius = dx*dx+dy*dy
        if radius < 1:
            dz = math.sqrt(1-radius)
            lighting = max(.18, -.5*dx-.6*dy+.62*dz)
            highlight = math.exp(-((dx+.31)**2+(dy+.4)**2)/.018)*100
            color = [int(min(255, 205*lighting+highlight)), int(24*lighting+highlight), int(20*lighting+highlight)]
        raw.extend(max(0, min(255, c)) for c in color)


def chunk(kind, data):
    return struct.pack('!I', len(data))+kind+data+struct.pack('!I', zlib.crc32(kind+data)&0xffffffff)

image = root / 'red-ball-input.png'
image.write_bytes(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('!2I5B', width, height, 8, 2, 0, 0, 0))
                  + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b''))
job = dict(id='first-local-video-test', image=str(image),
           prompt='The red ball rolls slowly from left to right across the wooden tabletop. The camera stays still.',
           seconds=2.4, steps=10, resolution=384, seed=42, teaCache=True, preservedGpuGB=3.0)
(root / 'job.json').write_text(json.dumps(job, indent=2), encoding='utf-8')
print(str(root / 'job.json'))
