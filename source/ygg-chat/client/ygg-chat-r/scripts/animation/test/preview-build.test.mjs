import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {writePreviewBuild, assertPreviewBuild} from '../lib/preview-build.mjs';

test('a catalogue-only update cannot be sent to an older compiled preview', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'hadron-preview-build-'));
  try {
    await fs.mkdir(path.join(root, 'src')); await fs.mkdir(path.join(root, 'lib'));
    await fs.mkdir(path.join(root, 'dist','assets'),{recursive:true});
    for (const name of ['dist/index.html','dist/embed.html','dist/assets/embed.js']) await fs.writeFile(path.join(root,name),'built preview');
    for (const name of ['package.json','package-lock.json','vite.config.mjs','index.html','embed.html','src/embed.jsx','lib/models.mjs']) await fs.writeFile(path.join(root, name), '{}');
    await assert.rejects(assertPreviewBuild(root), /preview needs updating/);
    await writePreviewBuild(root); await assertPreviewBuild(root);
    await fs.writeFile(path.join(root,'dist/assets/embed.js'),'an older bundle');
    await assert.rejects(assertPreviewBuild(root), /preview needs updating/);
    await writePreviewBuild(root); await assertPreviewBuild(root);
    await fs.writeFile(path.join(root, 'lib/models.mjs'), 'export const lamp = {anchors:{lamp:[0,3.72,.5]}};');
    await assert.rejects(assertPreviewBuild(root), /saved scene is unchanged/);
    await writePreviewBuild(root); await assertPreviewBuild(root);
    await fs.writeFile(path.join(root, 'src/new-shape.jsx'), 'new renderer');
    await assert.rejects(assertPreviewBuild(root), /preview needs updating/);
    await writePreviewBuild(root); await assertPreviewBuild(root);
  } finally { await fs.rm(root, {recursive:true,force:true}); }
});
