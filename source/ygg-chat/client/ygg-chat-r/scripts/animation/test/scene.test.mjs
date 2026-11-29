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
import {cameraAt, walkRig, actionState, pathHeading} from '../lib/scene.mjs';
import {parkStroll} from '../examples/scenes.mjs';
test('3D vocabulary: new shapes, lighting, gestures and moving camera validate', () => {
  assert.doesNotThrow(() => validateScene(parkStroll));
  const bad = [
    {...parkStroll, lighting: {preset: 'disco'}},
    {...parkStroll, camera: {...parkStroll.camera, follow: 'nobody'}},
    {...parkStroll, camera: {...parkStroll.camera, keys: [{at: 2, position: [1, 1, 1], target: [0, 0, 0]}, {at: 1, position: [1, 1, 1], target: [0, 0, 0]}]}},
    {...parkStroll, camera: {...parkStroll.camera, keys: [{at: 0, position: [1, 1, 1], target: [1, 1, 1]}, {at: 1, position: [2, 1, 1], target: [0, 0, 0]}]}},
    {...parkStroll, nodes: [{id: 'a', kind: 'box', actions: [{type: 'wave', start: 0, end: 1}]}]},
    {...parkStroll, nodes: [{id: 'a', kind: 'character', actions: [{type: 'moonwalk', start: 0, end: 1}]}]},
    {...parkStroll, nodes: [{id: 'a', kind: 'box', finish: 'chrome'}]},
    {...diagram, lighting: {preset: 'day'}},
    {...diagram, nodes: [{id: 'tree', kind: 'tree'}]}
  ];
  for (const scene of bad) assert.throws(() => validateScene(scene));
  assert.doesNotThrow(() => validateScene(spatial));
});
test('camera keys, orbit and follow are deterministic', () => {
  const scene = validateScene(parkStroll);
  assert.deepEqual(cameraAt(scene, 0).position, [9, 5, 11]);
  assert.deepEqual(cameraAt(scene, 4).position, [5, 2.6, 6]);
  const mid = cameraAt(scene, 6).position; assert.ok(mid[0] < 5 && mid[0] > -6);
  const orbit = {...spatial, camera: {position: [0, 2, 10], target: [0, 0, 0], orbit: {start: 0, end: 4, degrees: 90}}};
  const quarter = cameraAt(validateScene(orbit), 4).position;
  assert.ok(Math.abs(quarter[0] - 10) < 1e-9 && Math.abs(quarter[2]) < 1e-9 && quarter[1] === 2);
  const follow = {...parkStroll, camera: {position: [0, 2, 5], target: [0, 1, 0], follow: 'ana'}};
  assert.deepEqual(cameraAt(validateScene(follow), 0), {position: [0, 2, 11], target: [0, 1, 6], fov: 40});
});
test('walking and gestures move limbs only while active; characters face their path', () => {
  const ana = parkStroll.nodes.find(n => n.id === 'ana');
  assert.deepEqual(walkRig(ana, 6).thigh, [0, 0]);
  const stride = walkRig(ana, 1.2); assert.ok(Math.abs(stride.thigh[0]) > .1 && Math.sign(stride.thigh[0]) !== Math.sign(stride.thigh[1]));
  assert.ok(walkRig({...ana, walk: {...ana.walk, style: 'run'}}, 1.2).lean > stride.lean);
  assert.equal(actionState(ana, 4).wave, undefined); assert.ok(actionState(ana, 6.4).wave.env > .99);
  assert.ok(Math.abs(Math.abs(pathHeading(ana, 2, 8)) - 180) < 1, 'walking toward -Z faces 180 degrees');
  assert.ok(Math.abs(Math.abs(pathHeading(ana, 7, 8)) - 180) < 1, 'keeps the last direction after stopping');
});
test('object IDs may use capitals and underscores but stay simple and unique', () => {
  for (const id of ['dragonBody', 'peak_left', 'Tree2']) assert.doesNotThrow(() => validateScene({...spatial, nodes: [{id, kind: 'box'}]}));
  for (const id of ['2tree', 'has space', 'a/b', '', 'x'.repeat(49)]) assert.throws(() => validateScene({...spatial, nodes: [{id, kind: 'box'}]}));
  assert.throws(() => validateScene({...spatial, nodes: [{id: 'a', kind: 'box'}, {id: 'a', kind: 'sphere'}]}));
});
