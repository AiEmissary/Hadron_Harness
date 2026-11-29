"""Only one supervised local image/video job may use this GPU runtime at a time."""
from pathlib import Path
import msvcrt


class GpuLock:
    def __init__(self, root):
        self.path = Path(root) / 'runtime/gpu-job.lock'
        self.stream = None

    def acquire(self):
        stream = self.path.open('a+b')
        if self.path.stat().st_size == 0:
            stream.write(b'0')
            stream.flush()
        stream.seek(0)
        try:
            msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError:
            stream.close()
            raise RuntimeError('Another local image or video job is using the GPU. Wait for it to finish.')
        self.stream = stream

    def release(self):
        if self.stream is not None:
            self.stream.seek(0)
            msvcrt.locking(self.stream.fileno(), msvcrt.LK_UNLCK, 1)
            self.stream.close()
            self.stream = None
