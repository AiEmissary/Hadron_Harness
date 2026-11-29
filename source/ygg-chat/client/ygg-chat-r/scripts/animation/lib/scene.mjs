// Data only: model-authored JavaScript, URLs, paths and imports are never evaluated.
export const MAX_SCENE_BYTES = 100_000;
const colors = /^(#[0-9a-f]{3}|#[0-9a-f]{6}|transparent)$/i;
const kinds = new Set(['character', 'shop', 'rect', 'circle', 'text', 'box', 'sphere', 'cylinder', 'cone', 'torus', 'plane', 'tree', 'house', 'light']);
export const KINDS_3D = new Set(['box', 'sphere', 'cylinder', 'cone', 'torus', 'plane', 'tree', 'house', 'light', 'character']);
const properties = new Set(['x', 'y', 'z', 'rotation', 'rotationX', 'rotationZ', 'scale', 'opacity', 'intensity']);
const NODE_FIELDS = ['x', 'y', 'z', 'width', 'height', 'depth', 'rotation', 'rotationX', 'rotationZ', 'scale', 'opacity', 'color', 'accent', 'skin', 'finish', 'intensity', 'label', 'walk', 'actions', 'facePath', 'tracks'];
export const ACTIONS = ['wave', 'jump', 'nod', 'clap'];
export const LIGHTING = ['day', 'sunset', 'night', 'studio'];
const FINISHES = ['matte', 'shiny', 'metal', 'glow'];
function check(ok, message) { if (!ok) throw Error(message); }
function object(value, keys, label) {
  check(value && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`);
  check(Object.keys(value).every(key => keys.includes(key)), `${label} contains unsupported fields`);
}
function number(value, min, max, label) { check(Number.isFinite(value) && value >= min && value <= max, `${label} must be between ${min} and ${max}`); }
function string(value, max, label) { check(typeof value === 'string' && value.trim().length > 0 && value.length <= max, `${label} is missing or too long`); }
export function validateScene(input) {
  check(JSON.stringify(input).length <= MAX_SCENE_BYTES, 'Scene is too large');
  object(input, ['version', 'title', 'dimension', 'width', 'height', 'fps', 'seconds', 'background', 'camera', 'lighting', 'nodes'], 'Scene');
  check(input.version === 1, 'Unsupported scene version');
  string(input.title, 160, 'Title');
  check(['2d', '3d'].includes(input.dimension), 'Choose 2d or 3d');
  for (const key of ['width', 'height']) { number(input[key], 240, 1920, key); check(input[key] % 2 === 0, `${key} must be even`); }
  check([24, 25, 30, 60].includes(input.fps), 'Unsupported frame rate');
  number(input.seconds, 1, 30, 'Duration');
  check(Number.isInteger(input.fps * input.seconds), 'Duration must contain whole frames');
  check(colors.test(input.background), 'Use a hex background colour');
  const point = (value, label) => { check(Array.isArray(value) && value.length === 3, `${label} needs three coordinates`); value.forEach(n => number(n, -100, 100, `${label} coordinate`)); };
  const apart = (a, b) => check(a.some((n, i) => n !== b[i]), 'Camera must be outside its target');
  if (input.camera) {
    check(input.dimension === '3d', 'Only 3d scenes have a camera');
    object(input.camera, ['position', 'target', 'fov', 'keys', 'orbit', 'follow'], 'Camera');
    point(input.camera.position, 'Camera position'); point(input.camera.target, 'Camera target'); apart(input.camera.position, input.camera.target);
    if (input.camera.fov !== undefined) number(input.camera.fov, 15, 90, 'Camera fov');
    if (input.camera.keys !== undefined) {
      check(Array.isArray(input.camera.keys) && input.camera.keys.length >= 2 && input.camera.keys.length <= 30, 'Camera keys need 2 to 30 entries');
      let previous = -1;
      for (const key of input.camera.keys) {
        object(key, ['at', 'position', 'target', 'fov', 'ease'], 'Camera key'); number(key.at, 0, input.seconds, 'Camera key time');
        check(key.at > previous, 'Camera keys must have increasing times'); previous = key.at;
        point(key.position, 'Camera key position'); point(key.target, 'Camera key target'); apart(key.position, key.target);
        if (key.fov !== undefined) number(key.fov, 15, 90, 'Camera fov');
        check(key.ease === undefined || ['linear', 'smooth'].includes(key.ease), 'Unsupported easing');
      }
    }
    if (input.camera.orbit !== undefined) { object(input.camera.orbit, ['start', 'end', 'degrees'], 'Camera orbit'); number(input.camera.orbit.start, 0, input.seconds, 'Orbit start'); number(input.camera.orbit.end, input.camera.orbit.start + 0.1, input.seconds, 'Orbit end'); number(input.camera.orbit.degrees, -1080, 1080, 'Orbit degrees'); }
  }
  if (input.lighting !== undefined) {
    check(input.dimension === '3d', 'Only 3d scenes have lighting');
    object(input.lighting, ['preset', 'shadows', 'fog'], 'Lighting');
    check(LIGHTING.includes(input.lighting.preset), `Lighting preset must be ${LIGHTING.join(', ')}`);
    for (const key of ['shadows', 'fog']) check(input.lighting[key] === undefined || typeof input.lighting[key] === 'boolean', `Lighting ${key} must be true or false`);
  }
  check(Array.isArray(input.nodes) && input.nodes.length > 0 && input.nodes.length <= 100, 'Use between 1 and 100 objects');
  const ids = new Set();
  for (const node of input.nodes) {
    object(node, ['id', 'kind', ...NODE_FIELDS], 'Object');
    check(typeof node.id === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,47}$/.test(node.id) && !ids.has(node.id), 'Object IDs must be unique names of letters, digits, - or _ (up to 48)'); ids.add(node.id);
    check(kinds.has(node.kind), 'Unsupported object kind');
    check(input.dimension === '3d' ? KINDS_3D.has(node.kind) : !KINDS_3D.has(node.kind) || node.kind === 'character', 'Object does not match scene dimension');
    for (const key of ['x', 'y', 'z', 'rotation', 'rotationX', 'rotationZ']) if (node[key] !== undefined) number(node[key], -10000, 10000, key);
    for (const key of ['width', 'height', 'depth', 'scale']) if (node[key] !== undefined) number(node[key], 0.01, 4000, key);
    if (node.intensity !== undefined) number(node.intensity, 0, 20, 'Intensity');
    if (node.skin !== undefined) check(colors.test(node.skin), 'Use a hex skin colour');
    if (node.finish !== undefined) check(FINISHES.includes(node.finish), `Finish must be ${FINISHES.join(', ')}`);
    if (node.facePath !== undefined) check(typeof node.facePath === 'boolean' && input.dimension === '3d', 'facePath is a 3d true/false option');
    if (node.actions !== undefined) {
      check(node.kind === 'character' && input.dimension === '3d', 'Actions are for 3d characters');
      check(Array.isArray(node.actions) && node.actions.length >= 1 && node.actions.length <= 20, 'Use 1 to 20 actions');
      for (const action of node.actions) { object(action, ['type', 'start', 'end'], 'Action'); check(ACTIONS.includes(action.type), `Action type must be ${ACTIONS.join(', ')}`); number(action.start, 0, input.seconds, 'Action start'); number(action.end, action.start + 0.1, input.seconds, 'Action end'); }
    }
    if (node.opacity !== undefined) number(node.opacity, 0, 1, 'Opacity');
    for (const key of ['color', 'accent']) if (node[key] !== undefined) check(colors.test(node[key]), 'Use hex object colours');
    if (node.label !== undefined) string(node.label, 200, 'Label');
    if (node.walk) { object(node.walk, ['start', 'end', 'cyclesPerSecond', 'style'], 'Walk'); number(node.walk.start, 0, input.seconds, 'Walk start'); number(node.walk.end, node.walk.start, input.seconds, 'Walk end'); number(node.walk.cyclesPerSecond, 0.1, 4, 'Walk speed'); check(node.walk.style === undefined || ['walk', 'run'].includes(node.walk.style), 'Walk style must be walk or run'); }
    if (node.tracks) {
      object(node.tracks, [...properties], 'Animation tracks');
      for (const [key, keys] of Object.entries(node.tracks)) {
        check(Array.isArray(keys) && keys.length >= 2 && keys.length <= 60, 'A track needs 2 to 60 keyframes');
        let previous = -1;
        for (const frame of keys) {
          object(frame, ['at', 'value', 'ease'], 'Keyframe'); number(frame.at, 0, input.seconds, 'Keyframe time');
          check(frame.at > previous, 'Keyframes must have increasing times'); previous = frame.at;
          number(frame.value, key === 'opacity' || key === 'intensity' ? 0 : key === 'scale' ? 0.01 : -10000, key === 'opacity' ? 1 : key === 'intensity' ? 20 : key === 'scale' ? 4000 : 10000, 'Keyframe value');
          check(frame.ease === undefined || ['linear', 'smooth'].includes(frame.ease), 'Unsupported easing');
        }
      }
    }
  }
  if (input.camera?.follow !== undefined) check(typeof input.camera.follow === 'string' && ids.has(input.camera.follow), 'Camera follow must name an object ID');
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
  const value = {x: 0, y: 0, z: 0, rotation: 0, rotationX: 0, rotationZ: 0, scale: 1, opacity: 1, ...node};
  for (const [key, track] of Object.entries(node.tracks ?? {})) value[key] = sampleTrack(track, time);
  return value;
}
export function walkPhase(node, time) {
  if (!node.walk || time <= node.walk.start || time >= node.walk.end) return {swing: 0, bob: 0};
  const elapsed = time - node.walk.start, left = node.walk.end - time;
  const fade = Math.min(1, elapsed * 5, left * 5), angle = elapsed * Math.PI * 2 * node.walk.cyclesPerSecond;
  return {swing: Math.sin(angle) * fade, bob: Math.abs(Math.sin(angle)) * 2 * fade};
}
const clamp01 = n => Math.min(1, Math.max(0, n));
const smooth = t => t * t * (3 - 2 * t);
/** 3D walk/run rig angles in radians for [left, right]; all zero when standing still. */
export function walkRig(node, time) {
  const rest = {bob: 0, thigh: [0, 0], knee: [0, 0], shoulder: [0, 0], elbow: [0, 0], sway: 0, lean: 0};
  if (!node.walk || time <= node.walk.start || time >= node.walk.end) return rest;
  const run = node.walk.style === 'run', elapsed = time - node.walk.start;
  const fade = Math.min(1, elapsed * 4, (node.walk.end - time) * 4), a = elapsed * Math.PI * 2 * node.walk.cyclesPerSecond;
  // Negative thigh angle swings the leg forward; knees bend while the leg travels forward.
  const legs = [a, a + Math.PI].map(phase => ({thigh: -Math.sin(phase) * (run ? .75 : .45) * fade, knee: (Math.max(0, Math.cos(phase)) * (run ? 1.5 : .8) + (run ? .25 : .05)) * fade}));
  return {
    bob: ((Math.cos(2 * a) + 1) / 2) * (run ? .09 : .045) * fade,
    thigh: legs.map(l => l.thigh), knee: legs.map(l => l.knee),
    shoulder: [Math.sin(a) * (run ? .9 : .5) * fade, -Math.sin(a) * (run ? .9 : .5) * fade],
    elbow: [-(run ? 1.4 : .3) * fade, -(run ? 1.4 : .3) * fade],
    sway: Math.sin(a) * .035 * fade, lean: (run ? .22 : .04) * fade
  };
}
/** Active gestures: a 0..1 envelope plus progress through each one. */
export function actionState(node, time) {
  const state = {};
  for (const action of node.actions ?? []) {
    if (time < action.start || time > action.end) continue;
    const span = action.end - action.start, ramp = Math.min(.25, span / 3);
    state[action.type] = {env: smooth(clamp01(Math.min((time - action.start) / ramp, (action.end - time) / ramp))), progress: (time - action.start) / span, elapsed: time - action.start};
  }
  return state;
}
/** Heading in degrees about Y (0 faces +Z) from x/z movement, holding the last direction once stopped. */
export function pathHeading(node, time, seconds) {
  const at = t => pose(node, Math.min(seconds, Math.max(0, t)));
  const direction = t => { const a = at(t - .15), b = at(t + .15), dx = b.x - a.x, dz = b.z - a.z; return Math.hypot(dx, dz) > 1e-3 ? Math.atan2(dx, dz) * 180 / Math.PI : null; };
  for (let t = time; t >= -.15; t -= 1 / 30) { const heading = direction(t); if (heading !== null) return heading; }
  for (let t = time; t <= seconds; t += 1 / 30) { const heading = direction(t); if (heading !== null) return heading; }
  return node.rotation ?? 0;
}
/** Camera at a time: keyframes first, then orbit about the target, then the follow offset. */
export function cameraAt(scene, time) {
  const camera = scene.camera ?? {position: [6, 4, 8], target: [0, 1, 0]};
  let position = [...camera.position], target = [...camera.target], fov = camera.fov ?? 40;
  if (camera.keys) {
    const keys = camera.keys, lerp = (field, i) => sampleTrack(keys.map(k => ({at: k.at, value: k[field][i], ease: k.ease})), time);
    position = [0, 1, 2].map(i => lerp('position', i)); target = [0, 1, 2].map(i => lerp('target', i));
    fov = sampleTrack(keys.map(k => ({at: k.at, value: k.fov ?? camera.fov ?? 40, ease: k.ease})), time);
  }
  if (camera.orbit) {
    const {start, end, degrees} = camera.orbit, angle = degrees * Math.PI / 180 * clamp01((time - start) / (end - start));
    const dx = position[0] - target[0], dz = position[2] - target[2];
    position = [target[0] + dx * Math.cos(angle) + dz * Math.sin(angle), position[1], target[2] - dx * Math.sin(angle) + dz * Math.cos(angle)];
  }
  if (camera.follow) {
    const node = scene.nodes.find(n => n.id === camera.follow);
    if (node) { const p = pose(node, time), offset = [p.x, p.y, p.z]; position = position.map((n, i) => n + offset[i]); target = target.map((n, i) => n + offset[i]); }
  }
  return {position, target, fov};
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
    else { object(change.set, NODE_FIELDS, 'Changed fields'); Object.assign(next.nodes[index], change.set); }
  }
  return validateScene(next);
}
