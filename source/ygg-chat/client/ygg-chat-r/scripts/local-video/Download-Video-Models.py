"""Download pinned public FramePack weights into D:, using the official Hub client."""
from pathlib import Path, PurePosixPath
import hashlib
import json
import os
import time
import argparse
from video_state import write_json

ROOT = Path('D:/Hadron-Video')
os.environ['HF_HOME'] = str(ROOT / 'models')
os.environ['HF_HUB_CACHE'] = str(ROOT / 'cache/huggingface')
os.environ['HF_HUB_DISABLE_TELEMETRY'] = '1'
os.environ['HF_HUB_DISABLE_XET'] = '1'
os.environ['HF_HUB_DOWNLOAD_TIMEOUT'] = '90'
os.environ['HF_HUB_ETAG_TIMEOUT'] = '30'
os.environ['TEMP'] = os.environ['TMP'] = str(ROOT / 'temp')
from huggingface_hub import snapshot_download

logs = ROOT / 'runtime/setup-logs'
parser = argparse.ArgumentParser()
parser.add_argument('--manifest', default='model-download-manifest.json')
parser.add_argument('--status', default='model-download-status.json')
arguments = parser.parse_args()
if Path(arguments.manifest).name != arguments.manifest or Path(arguments.status).name != arguments.status:
    raise ValueError('Only setup receipt filenames are accepted')
manifest = json.loads((logs / arguments.manifest).read_text(encoding='utf-8-sig'))
status_file = logs / arguments.status
status = dict(success=False, started=time.time(), stage='downloading model files',
              totalBytes=manifest['totalBytes'], models=[], verifiedBytes=0, verifiedFiles=0)


def save():
    write_json(status_file, status)


try:
    for model in manifest['models']:
        repo = model['repo']
        destination = ROOT / 'models' / repo.replace('/', '--')
        status['currentModel'] = repo
        status['stage'] = 'downloading model files'
        save()
        snapshot_download(repo_id=repo, revision=model['revision'], local_dir=destination,
                          allow_patterns=[x['rfilename'] for x in model['files']] + ['README*', 'LICENSE*', 'NOTICE*'],
                          token=False, max_workers=2)
        status['stage'] = 'verifying downloaded model files'
        save()
        for entry in model['files']:
            relative = PurePosixPath(entry['rfilename'])
            if relative.is_absolute() or '..' in relative.parts:
                raise RuntimeError('Unexpected model file path')
            path = destination.joinpath(*relative.parts)
            if path.stat().st_size != entry['size']:
                raise RuntimeError('Downloaded model file size does not match: ' + str(relative))
            expected_hash = entry.get('lfs', {}).get('sha256')
            if expected_hash:
                with path.open('rb') as stream:
                    digest = hashlib.file_digest(stream, 'sha256').hexdigest()
                if digest != expected_hash:
                    raise RuntimeError('Downloaded model checksum does not match: ' + str(relative))
            status['verifiedFiles'] += 1
            status['verifiedBytes'] += path.stat().st_size
            save()
        status['models'].append(dict(repo=repo, revision=model['revision'], path=str(destination), verified=True))
        save()
    status['stage'] = 'model files verified'
    status['success'] = True
except Exception as error:
    status['stage'] = 'failed'
    status['error'] = str(error)
finally:
    status['finished'] = time.time()
    save()
print(json.dumps(status))
raise SystemExit(0 if status['success'] else 1)
