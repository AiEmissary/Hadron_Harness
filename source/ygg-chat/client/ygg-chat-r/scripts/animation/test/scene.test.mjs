import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {validateScene, editScene, pose, sampleTrack} from '../lib/scene.mjs';
import {createStore} from '../lib/store.mjs';
import {diagram, firstEdit, secondEdit, spatial} from '../examples/scenes.mjs';

test('samples motion from video time with no wall-clock dependency', () => {
  const dot = diagram.nodes.find(node => node.id === 'moving-dot');
  assert.equal(pose(dot, 0).x, 170); assert.equal(pose(dot, 6).x, 790);
  assert.ok(pose(dot, 2).x > 170 && pose(dot, 2).x < 790);
  assert.equal(pose(dot, 2).x, pose(dot, 2).x);
  assert.equal(sampleTrack([{at: 0, value: 0}, {at: 2, value: 100}], 1), 50);
});
test('successive edits preserve the backdrop and original revision', () => {
  const original = structuredClone(diagram), faster = editScene(diagram, firstEdit), revised = editScene(faster, secondEdit);
  assert.deepEqual(diagram, original);
  assert.deepEqual(faster.nodes.filter(n => n.id !== 'moving-dot'), diagram.nodes.filter(n => n.id !== 'moving-dot'));
  assert.equal(pose(faster.nodes.find(n => n.id === 'moving-dot'), 2.5).x, 790);
  assert.ok(pose(diagram.nodes.find(n => n.id === 'moving-dot'), 2.5).x < 790);
  assert.equal(revised.nodes.find(n => n.id === 'label-2').label, 'Ready');
  assert.equal(revised.nodes.find(n => n.id === 'moving-dot').color, '#3575b9');
  assert.equal(editScene(revised, [{id: 'completion-badge', remove: true}]).nodes.length, diagram.nodes.length);
});
test('rejects code, external assets, extreme duration, duplicate objects and invalid tracks', () => {
  const invalid = [ {...diagram, code: 'process.env'}, {...diagram, seconds: 31}, {...diagram, background: 'url(https://example.com)'}, {...diagram, nodes: [...diagram.nodes, diagram.nodes[0]]}, {...diagram, nodes: [{id: 'remote', kind: 'image', src: 'file:///C:/private'}]}, {...diagram, nodes: [{id: 'bad', kind: 'circle', tracks: {x: [{at: 2, value: 10}, {at: 1, value: 20}]}}]} ];
  for (const scene of invalid) assert.throws(() => validateScene(scene));
  assert.doesNotThrow(() => validateScene({...diagram, seconds: 30}));
  assert.doesNotThrow(() => validateScene(spatial));
  assert.throws(() => editScene(diagram, [{id: 'moving-dot', set: {src: 'https://example.com'}}]));
});
test('immutable branches reload and cannot read another chat or project', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'hadron-animation-test-'));
  try {
    const scope = {projectId: 'project-one', chatId: 'chat-one'}, store = createStore(root);
    const original = await store.create(scope, diagram), edited = await store.edit(scope, original.id, firstEdit), sibling = await store.edit(scope, original.id, secondEdit);
    assert.equal(edited.parentId, original.id); assert.equal(sibling.parentId, original.id); assert.equal(edited.sceneId, original.sceneId);
    assert.deepEqual((await createStore(root).load(scope, original.id)).scene, diagram);
    assert.equal((await store.list(scope)).length, 3);
    await assert.rejects(store.load({...scope, chatId: 'chat-two'}, original.id));
    await assert.rejects(store.load({...scope, projectId: 'project-two'}, original.id));
    await assert.rejects(store.load(scope, '../private'));
    assert.equal((await store.load(scope, sibling.id)).scene.nodes.find(n => n.id === 'moving-dot').color, '#e58d66');
  } finally {await fs.rm(root, {recursive: true, force: true});}
});
