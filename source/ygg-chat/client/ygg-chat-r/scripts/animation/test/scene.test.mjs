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
import {MODELS, pathPoint, circlePoint, worldPose, modelClips} from '../lib/scene.mjs';
import {readModel, modelForFile, stageModels} from '../lib/model-files.mjs';
import {dragonValley} from '../examples/scenes.mjs';
const base3d = nodes => ({...spatial, seconds: 10, camera: undefined, nodes});
test('models: only catalogue names and their own actions are accepted', () => {
  assert.doesNotThrow(() => validateScene(dragonValley));
  assert.doesNotThrow(() => validateScene(base3d([{id: 'h', kind: 'model', model: 'horse', action: 'gallop'}])));
  for (const node of [
    {id: 'h', kind: 'model', model: 'unicorn'}, {id: 'h', kind: 'model', model: 'horse', action: 'fly'},
    {id: 'h', kind: 'model', model: 'horse', actions: [{type: 'wave', start: 0, end: 1}]},
    {id: 'h', kind: 'model', model: '../../secret'}, {id: 'h', kind: 'model', model: 'horse', file: 'x.glb'},
    {id: 'b', kind: 'box', model: 'horse'}, {id: 'e', kind: 'effect', effect: 'lava'}, {id: 'b', kind: 'box', speed: 2}
  ]) assert.throws(() => validateScene(base3d([node])), JSON.stringify(node));
  assert.throws(() => validateScene({...diagram, nodes: [{id: 'h', kind: 'model', model: 'horse'}]}));
  for (const entry of Object.values(MODELS)) { assert.match(entry.file, /^[a-z0-9-]+\.glb$/); assert.equal(entry.licence, 'CC0 1.0'); assert.match(entry.sha256, /^[0-9a-f]{64}$/); }
});
test('paths and circles move at steady speed and face their travel', () => {
  const path = {points: [[0, 0], [10, 0]], start: 0, end: 10};
  assert.deepEqual(pathPoint(path, 0), [0, null, 0]);
  assert.ok(Math.abs(pathPoint(path, 5)[0] - 5) < .05 && Math.abs(pathPoint(path, 10)[0] - 10) < 1e-9);
  const ring = {center: [0, 2, 0], radius: 3, start: 0, end: 4, turns: 1};
  assert.deepEqual(circlePoint(ring, 0), [3, 2, 0]); const q = circlePoint(ring, 1); assert.ok(Math.abs(q[0]) < 1e-9 && Math.abs(q[2] + 3) < 1e-9);
  const scene = validateScene(base3d([{id: 'h', kind: 'model', model: 'horse', path}, {id: 'r', kind: 'model', model: 'dog', y: 1, circle: {...ring, center: [0, 5, 0]}}]));
  assert.ok(Math.abs(worldPose(scene, scene.nodes[0], 5).heading - 90) < 1, 'moving +X faces 90 degrees');
  assert.equal(worldPose(scene, scene.nodes[1], 1).y, 5);
  assert.throws(() => validateScene(base3d([{id: 'h', kind: 'model', model: 'horse', path: {points: [[0, 0]], start: 0, end: 1}}])));
  assert.throws(() => validateScene(base3d([{id: 'h', kind: 'model', model: 'horse', path, circle: ring}])));
});
test('attachments follow the parent and anchors must exist', () => {
  const scene = validateScene(dragonValley), breath = scene.nodes.find(n => n.id === 'breath'), dragon = scene.nodes.find(n => n.id === 'dragon');
  const a = worldPose(scene, breath, 5), d = worldPose(scene, dragon, 5);
  assert.ok(Math.hypot(a.x - d.x, a.z - d.z) > 1 && Math.hypot(a.x - d.x, a.z - d.z) < 2 && a.y > d.y);
  assert.throws(() => validateScene({...dragonValley, nodes: [...dragonValley.nodes.filter(n => n.id !== 'breath'), {...breath, anchor: 'tail'}]}));
  assert.throws(() => validateScene({...dragonValley, nodes: [...dragonValley.nodes.filter(n => n.id !== 'breath'), {...breath, attachTo: 'nobody'}]}));
});
test('model actions cross-fade and fall back to the looping action', () => {
  const king = {kind: 'model', model: 'king', actions: [{type: 'walk', start: 1, end: 3}, {type: 'wave', start: 3, end: 5, speed: 2}]};
  assert.deepEqual(modelClips(king, .5), [{action: 'idle', time: .5, weight: 1}]);
  const blend = modelClips(king, 1.1); assert.deepEqual(blend.map(c => c.action), ['idle', 'walk']); assert.ok(Math.abs(blend[0].weight + blend[1].weight - 1) < 1e-9);
  assert.deepEqual(modelClips(king, 2), [{action: 'walk', time: 1, weight: 1}]);
  assert.equal(modelClips(king, 4).at(-1).time, 2);
  assert.deepEqual(modelClips(king, 6).map(c => c.action), ['idle']);
  assert.deepEqual(modelClips({kind: 'model', model: 'castle'}, 1), []);
});
test('model files are served only by catalogue name and only when the hash matches', async () => {
  assert.equal(modelForFile('dragon.glb'), 'dragon'); assert.equal(modelForFile('../dragon.glb'), null); assert.equal(modelForFile('secret.glb'), null);
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'hadron-models-test-'));
  try {
    await assert.rejects(readModel(root, 'dragon'), /not installed/);
    await fs.mkdir(path.join(root, 'models')); await fs.writeFile(path.join(root, 'models', 'dragon.glb'), 'tampered');
    await assert.rejects(readModel(root, 'dragon'), /does not match/);
    await assert.rejects(stageModels(root, dragonValley, path.join(root, 'public')));
  } finally { await fs.rm(root, {recursive: true, force: true}); }
});
import {checkFrames, CHECK_SHEET} from '../lib/scene.mjs';
test('look and textures validate; check frames span the clip in a JPEG-friendly sheet', () => {
  const lit = {...dragonValley, look: {sky: true, clouds: 5, bloom: .6, ao: true, focus: 'king', blur: .5, style: 'toon'}, nodes: dragonValley.nodes.map(n => n.id === 'ground' ? {...n, texture: 'grass'} : n)};
  assert.doesNotThrow(() => validateScene(lit));
  for (const look of [{sky: 'yes'}, {clouds: 20}, {bloom: 5}, {focus: 'nobody'}, {style: 'anime'}, {fog: true}]) assert.throws(() => validateScene({...dragonValley, look}), JSON.stringify(look));
  assert.throws(() => validateScene({...diagram, look: {sky: true}}));
  assert.throws(() => validateScene({...dragonValley, nodes: [...dragonValley.nodes, {id: 'odd', kind: 'model', model: 'horse', texture: 'grass'}]}));
  assert.throws(() => validateScene({...dragonValley, nodes: [...dragonValley.nodes, {id: 'odd', kind: 'plane', texture: 'lava'}]}));
  assert.deepEqual(checkFrames(dragonValley), [29, 91, 148, 210]);
  const sheet = CHECK_SHEET(dragonValley); assert.equal(sheet.width, 1280); assert.ok(sheet.height <= 2048 && sheet.height % 2 === 0);
  assert.deepEqual(checkFrames({...spatial, seconds: 1, fps: 24}).length, 4);
});
import {SKILLS, skillsDocument} from '../skills/skills.mjs';
test('every animation skill example validates and the cookbook stays compact and complete', () => {
  assert.ok(SKILLS.length >= 10);
  for (const skill of SKILLS) { assert.doesNotThrow(() => validateScene(skill.scene), skill.id); assert.ok(skill.tips.length >= 4 && skill.use && skill.title); }
  const doc = skillsDocument(), blocks = [...doc.matchAll(/```json\n([\s\S]*?)\n```/g)].map(m => JSON.parse(m[1]));
  assert.equal(blocks.length, SKILLS.length); blocks.forEach(scene => validateScene(scene));
  assert.ok(doc.length < 60000, 'cookbook size'); assert.match(doc, /## Index/);
  for (const skill of SKILLS) assert.ok(doc.includes(`(${skill.id})`));
});
