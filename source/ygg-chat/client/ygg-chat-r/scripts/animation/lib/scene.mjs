// Data only: model-authored JavaScript, URLs, paths and imports are never evaluated.
export const MAX_SCENE_BYTES = 100_000;
const colors = /^(#[0-9a-f]{3}|#[0-9a-f]{6}|transparent)$/i;
const kinds = new Set(['character', 'shop', 'rect', 'circle', 'text', 'box', 'sphere']);
const properties = new Set(['x', 'y', 'z', 'rotation', 'scale', 'opacity']);
function check(ok, message) { if (!ok) throw Error(message); }
function object(value, keys, label) {
  check(value && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`);
  check(Object.keys(value).every(key => keys.includes(key)), `${label} contains unsupported fields`);
}
function number(value, min, max, label) { check(Number.isFinite(value) && value >= min && value <= max, `${label} must be between ${min} and ${max}`); }
function string(value, max, label) { check(typeof value === 'string' && value.trim().length > 0 && value.length <= max, `${label} is missing or too long`); }
export function validateScene(input) {
  check(JSON.stringify(input).length <= MAX_SCENE_BYTES, 'Scene is too large');
  object(input, ['version', 'title', 'dimension', 'width', 'height', 'fps', 'seconds', 'background', 'camera', 'nodes'], 'Scene');
  check(input.version === 1, 'Unsupported scene version');
  string(input.title, 160, 'Title');
  check(['2d', '3d'].includes(input.dimension), 'Choose 2d or 3d');
  for (const key of ['width', 'height']) { number(input[key], 240, 1920, key); check(input[key] % 2 === 0, `${key} must be even`); }
  check([24, 25, 30, 60].includes(input.fps), 'Unsupported frame rate');
  number(input.seconds, 1, 30, 'Duration');
  check(Number.isInteger(input.fps * input.seconds), 'Duration must contain whole frames');
  check(colors.test(input.background), 'Use a hex background colour');
  if (input.camera) {
    object(input.camera, ['position', 'target'], 'Camera');
    for (const field of ['position', 'target']) { check(Array.isArray(input.camera[field]) && input.camera[field].length === 3, 'Camera needs three coordinates'); input.camera[field].forEach(n => number(n, -100, 100, 'Camera coordinate')); }
    check(input.camera.position.some((n, i) => n !== input.camera.target[i]), 'Camera must be outside its target');
  }
  check(Array.isArray(input.nodes) && input.nodes.length > 0 && input.nodes.length <= 100, 'Use between 1 and 100 objects');
  const ids = new Set();
  for (const node of input.nodes) {
    object(node, ['id', 'kind', 'x', 'y', 'z', 'width', 'height', 'rotation', 'scale', 'opacity', 'color', 'accent', 'label', 'walk', 'tracks'], 'Object');
    check(typeof node.id === 'string' && /^[a-z][a-z0-9-]{0,47}$/.test(node.id) && !ids.has(node.id), 'Object IDs must be unique simple names'); ids.add(node.id);
    check(kinds.has(node.kind), 'Unsupported object kind');
    check(input.dimension === '3d' ? ['box', 'sphere', 'character'].includes(node.kind) : !['box', 'sphere'].includes(node.kind), 'Object does not match scene dimension');
    for (const key of ['x', 'y', 'z', 'rotation']) if (node[key] !== undefined) number(node[key], -10000, 10000, key);
    for (const key of ['width', 'height', 'scale']) if (node[key] !== undefined) number(node[key], 0.01, 4000, key);
    if (node.opacity !== undefined) number(node.opacity, 0, 1, 'Opacity');
    for (const key of ['color', 'accent']) if (node[key] !== undefined) check(colors.test(node[key]), 'Use hex object colours');
    if (node.label !== undefined) string(node.label, 200, 'Label');
    if (node.walk) { object(node.walk, ['start', 'end', 'cyclesPerSecond'], 'Walk'); number(node.walk.start, 0, input.seconds, 'Walk start'); number(node.walk.end, node.walk.start, input.seconds, 'Walk end'); number(node.walk.cyclesPerSecond, 0.1, 4, 'Walk speed'); }
    if (node.tracks) {
      object(node.tracks, [...properties], 'Animation tracks');
      for (const [key, keys] of Object.entries(node.tracks)) {
        check(Array.isArray(keys) && keys.length >= 2 && keys.length <= 60, 'A track needs 2 to 60 keyframes');
        let previous = -1;
        for (const frame of keys) {
          object(frame, ['at', 'value', 'ease'], 'Keyframe'); number(frame.at, 0, input.seconds, 'Keyframe time');
          check(frame.at > previous, 'Keyframes must have increasing times'); previous = frame.at;
          number(frame.value, key === 'opacity' ? 0 : key === 'scale' ? 0.01 : -10000, key === 'opacity' ? 1 : key === 'scale' ? 4000 : 10000, 'Keyframe value');
          check(frame.ease === undefined || ['linear', 'smooth'].includes(frame.ease), 'Unsupported easing');
        }
      }
    }
  }
  return structuredClone(input);
}
export function sampleTrack(keys, time) {
  if (time <= keys[0].at) return keys[0].value;
  for (let i = 1; i < keys.length; i++) {
    if (time <= keys[i].at) { const a = keys[i - 1], b = keys[i]; let t = (time - a.at) / (b.at - a.at); if (b.ease === 'smooth') t = t * t * (3 - 2 * t); return a.value + (b.value - a.value) * t; }
  }
  return keys.at(-1).value;
}
export function pose(node, time) {
  const value = {x: 0, y: 0, z: 0, rotation: 0, scale: 1, opacity: 1, ...node};
  for (const [key, track] of Object.entries(node.tracks ?? {})) value[key] = sampleTrack(track, time);
  return value;
}
export function walkPhase(node, time) {
  if (!node.walk || time <= node.walk.start || time >= node.walk.end) return {swing: 0, bob: 0};
  const elapsed = time - node.walk.start, left = node.walk.end - time;
  const fade = Math.min(1, elapsed * 5, left * 5), angle = elapsed * Math.PI * 2 * node.walk.cyclesPerSecond;
  return {swing: Math.sin(angle) * fade, bob: Math.abs(Math.sin(angle)) * 2 * fade};
}
/** A small field update cannot rewrite the backdrop or unrelated characters. */
export function editScene(scene, changes) {
  const next = structuredClone(scene);
  check(Array.isArray(changes) && changes.length > 0 && changes.length <= 40, 'Supply 1 to 40 edits');
  for (const change of changes) {
    object(change, ['id', 'set', 'remove', 'add'], 'Edit');
    if (change.add) { check(Object.keys(change).length === 1, 'Add must stand alone'); next.nodes.push(change.add); continue; }
    const index = next.nodes.findIndex(node => node.id === change.id);
    check(index >= 0, 'Object to edit was not found');
    if (change.remove === true) { check(!change.set, 'Remove cannot also set fields'); next.nodes.splice(index, 1); }
    else { object(change.set, ['x', 'y', 'z', 'width', 'height', 'rotation', 'scale', 'opacity', 'color', 'accent', 'label', 'walk', 'tracks'], 'Changed fields'); Object.assign(next.nodes[index], change.set); }
  }
  return validateScene(next);
}
