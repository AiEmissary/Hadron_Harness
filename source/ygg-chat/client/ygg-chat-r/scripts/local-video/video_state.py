"""Atomic JSON state updates that tolerate short Windows reader/antivirus locks."""
import json
import os
from pathlib import Path
import time


def write_json(path, value):
    path = Path(path)
    temporary = path.with_name('.' + path.name + '.' + str(os.getpid()) + '.tmp')
    temporary.write_text(json.dumps(value, indent=2), encoding='utf-8')
    for attempt in range(101):
        try:
            os.replace(temporary, path)
            return
        except PermissionError as error:
            if getattr(error, 'winerror', None) not in (5, 32, 33) or attempt == 100:
                raise
            time.sleep(.02)
