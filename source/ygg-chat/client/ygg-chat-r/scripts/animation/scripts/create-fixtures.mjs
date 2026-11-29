import fs from 'node:fs/promises';
import path from 'node:path';
import {createStore} from '../lib/store.mjs';
import {scope, revisionsRoot, base, atomicJson} from '../lib/paths.mjs';
import {diagram, firstEdit, secondEdit, spatial} from '../examples/scenes.mjs';
const manifest = path.join(base, 'projects', 'animation', 'prototype-fixtures.json'), store = createStore(revisionsRoot);
try {await fs.access(manifest); console.log('Existing sample revisions retained:', manifest);}
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  const original = await store.create(scope, diagram), faster = await store.edit(scope, original.id, firstEdit), finished = await store.edit(scope, faster.id, secondEdit), three = await store.create(scope, spatial);
  await atomicJson(manifest, {scope, original: original.id, faster: faster.id, finished: finished.id, three: three.id});
  console.log('Created original, two edits and 3D scene:', manifest);
}
