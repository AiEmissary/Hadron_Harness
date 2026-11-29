"""Regression: a Windows reader must not abort an expensive render's progress update."""
from pathlib import Path
import json
import subprocess
import sys
import time
import uuid
from video_state import write_json

root = Path('D:/Hadron-Video/temp') / ('state-lock-check-' + uuid.uuid4().hex)
root.mkdir()
path, marker = root / 'progress.json', root / 'locked.txt'
write_json(path, {'value': 1})
code = "import sys,time; f=open(sys.argv[1],'rb'); open(sys.argv[2],'w').write('locked'); time.sleep(.5); f.close()"
child = subprocess.Popen([sys.executable, '-c', code, str(path), str(marker)],
                         creationflags=subprocess.CREATE_NO_WINDOW)
deadline = time.monotonic() + 5
while not marker.exists():
    if child.poll() is not None or time.monotonic() > deadline:
        raise RuntimeError('The test reader did not acquire the file')
    time.sleep(.01)
started = time.monotonic()
write_json(path, {'value': 2})
elapsed = time.monotonic() - started
child.wait(timeout=5)
assert json.loads(path.read_text())['value'] == 2 and elapsed >= .25
result = dict(windowsReaderLockHandled=True, elapsedSeconds=round(elapsed, 3), finalValue=2)
Path('D:/Hadron-Video/runtime/setup-logs/atomic-progress-check.json').write_text(json.dumps(result, indent=2))
print(json.dumps(result))
