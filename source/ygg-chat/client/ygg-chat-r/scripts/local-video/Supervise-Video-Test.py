"""Run local generation and decoding sequentially, with desktop memory guards."""
from pathlib import Path
import argparse
import ctypes
import json
import os
import re
import subprocess
import time
from video_state import write_json
from video_lock import GpuLock

root = Path('D:/Hadron-Video')
logs = root / 'runtime/setup-logs'
parser = argparse.ArgumentParser()
parser.add_argument('--job', default=str(root / 'projects/local-video-test/job.json'))
arguments = parser.parse_args()
job = Path(arguments.job).resolve(strict=True)
config = json.loads(job.read_text())
if not re.fullmatch(r'[A-Za-z0-9_-]{1,80}', config['id']):
    raise ValueError('Invalid job identifier')
receipt = logs / (config['id'] + '-supervision.json')
progress = root / 'outputs' / config['id'] / 'progress.json'
(logs / 'latest-render-receipt.txt').write_text(str(receipt))
(logs / 'latest-render-progress.txt').write_text(str(progress))
state = dict(success=False, stage='starting video test', started=time.time())
python = root / 'runtime/framepack-venv/Scripts/python.exe'
budget = max(90*60, float(config.get('seconds', 2.4))*int(config.get('steps', 10))*90)


class MemoryStatus(ctypes.Structure):
    _fields_ = [('dwLength', ctypes.c_ulong), ('dwMemoryLoad', ctypes.c_ulong),
                ('ullTotalPhys', ctypes.c_ulonglong), ('ullAvailPhys', ctypes.c_ulonglong),
                ('ullTotalPageFile', ctypes.c_ulonglong), ('ullAvailPageFile', ctypes.c_ulonglong),
                ('ullTotalVirtual', ctypes.c_ulonglong), ('ullAvailVirtual', ctypes.c_ulonglong),
                ('ullAvailExtendedVirtual', ctypes.c_ulonglong)]


def save():
    write_json(receipt, state)


def read_progress():
    try:
        return json.loads(progress.read_text())
    except (OSError, ValueError):
        return {}


def run_phase(script, phase_arguments, phase):
    state['activePhase'] = phase
    with (logs / (config['id']+'-'+phase+'.log')).open('w', encoding='utf-8') as out, \
         (logs / (config['id']+'-'+phase+'-error.log')).open('w', encoding='utf-8') as err:
        process = subprocess.Popen([str(python), '-u', str(root/'runtime'/script), *phase_arguments],
                                   stdout=out, stderr=err, cwd=str(root/'runtime'),
                                   creationflags=subprocess.CREATE_NO_WINDOW)
        state['workerPid'] = process.pid
        save()
        low_memory_checks = 0
        while process.poll() is None:
            memory = MemoryStatus()
            memory.dwLength = ctypes.sizeof(MemoryStatus)
            if not ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(memory)):
                raise ctypes.WinError()
            state['availablePhysicalGB'] = round(memory.ullAvailPhys/2**30, 2)
            state['availableCommitGB'] = round(memory.ullAvailPageFile/2**30, 2)
            low = memory.ullAvailPageFile < 2*2**30 or memory.ullAvailPhys < 512*2**20
            low_memory_checks = low_memory_checks+1 if low else 0
            if low_memory_checks >= 2 or time.time()-state['started'] > budget:
                state['stage'] = 'stopped to protect desktop memory' if low_memory_checks >= 2 else 'test time budget reached'
                subprocess.run([str(Path(os.environ['SystemRoot'])/'System32/taskkill.exe'),
                                '/PID', str(process.pid), '/T', '/F'], stdout=out, stderr=err,
                               creationflags=subprocess.CREATE_NO_WINDOW)
                process.wait(timeout=30)
                break
            current = read_progress()
            state['stage'] = current.get('stage', 'starting '+phase)
            save()
            time.sleep(3)
        state[phase+'ExitCode'] = process.wait()
        state['workerExitCode'] = process.returncode
        save()
        return process.returncode


save()
gpu_lock = GpuLock(root)
try:
    gpu_lock.acquire()
except RuntimeError as error:
    state.update(stage='busy', error=str(error), finished=time.time())
    save()
    print(json.dumps(state))
    raise SystemExit(1)
code = run_phase('Run-Video-Job.py', ['--job', str(job)], 'generate')
if code == 0 and read_progress().get('generationComplete'):
    code = run_phase('Decode-Video-Job.py', ['--progress', str(progress)], 'decode')
current = read_progress()
state['result'] = current
state['success'] = code == 0 and current.get('success') is True
if state['success']:
    state['stage'] = 'complete'
elif state['stage'] not in ('stopped to protect desktop memory', 'test time budget reached'):
    state['stage'] = 'cancelled' if current.get('stage') == 'cancelled' else 'failed'
if not state['success'] and current and not current.get('finished'):
    current['lastStage'] = current['stage']
    current['stage'] = 'failed'
    current['error'] = state['stage'] if state['stage'] != 'failed' else 'Video worker exited unexpectedly: '+str(code)
    current['finished'] = time.time()
    write_json(progress, current)
state['finished'] = time.time()
save()
print(json.dumps(state))
gpu_lock.release()
raise SystemExit(0 if state['success'] else 1)
