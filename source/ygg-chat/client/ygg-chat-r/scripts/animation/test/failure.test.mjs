import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
test('an unavailable revision produces a failed receipt, never a finished video', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'hadron-export-failure-'));
  try {
    const id = 'missing-revision-test', directory = path.join(root, 'outputs', 'animation', id);
    await fs.mkdir(directory, {recursive: true});
    await fs.writeFile(path.join(directory, 'request.json'), JSON.stringify({id, scope: {projectId: 'one', chatId: 'one'}, revisionId: 'unavailable'}));
    const worker = fileURLToPath(new URL('../render.mjs', import.meta.url));
    const result = spawnSync(process.execPath, [worker, id], {env: {...process.env, HADRON_ANIMATION_DATA: root}, windowsHide: true, encoding: 'utf8', timeout: 20000});
    assert.equal(result.status, 1, result.stderr);
    const receipt = JSON.parse(await fs.readFile(path.join(directory, 'status.json'), 'utf8'));
    assert.equal(receipt.state, 'failed'); assert.equal(receipt.stage, 'Export failed');
    await assert.rejects(fs.access(path.join(directory, 'video.mp4')));
  } finally {await fs.rm(root, {recursive: true, force: true});}
});
