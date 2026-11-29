export const diagram = {
  version: 1, title: 'An idea taking shape', dimension: '2d', width: 960, height: 540, fps: 30, seconds: 6, background: '#f4f1e9',
  nodes: [
    {id: 'eyebrow', kind: 'text', x: 65, y: 65, height: 16, label: 'HADRON  /  MOTION STUDY', color: '#687f86'},
    {id: 'heading', kind: 'text', x: 65, y: 119, height: 39, label: 'An idea taking shape.', color: '#203e45'},
    {id: 'caption', kind: 'text', x: 65, y: 157, height: 19, label: 'One scene. Precise changes. Every version saved.', color: '#687f86'},
    {id: 'line', kind: 'rect', x: 170, y: 297, width: 620, height: 5, color: '#cad7d5'},
    ...[170, 480, 790].flatMap((x, i) => [
      {id: `card-${i}`, kind: 'rect', x: x - 105, y: 235, width: 210, height: 133, color: '#ffffff'},
      {id: `step-${i}`, kind: 'text', x: x - 85, y: 269, height: 14, label: `0${i + 1}`, color: '#879b9c'},
      {id: `label-${i}`, kind: 'text', x: x - 85, y: 345, height: 21, label: ['Describe', 'Refine', 'Create'][i], color: '#203e45'}
    ]),
    {id: 'moving-dot', kind: 'circle', x: 170, y: 299, width: 40, color: '#e58d66', tracks: {x: [{at: 0, value: 170}, {at: .5, value: 170}, {at: 4.8, value: 790, ease: 'smooth'}, {at: 6, value: 790}]}},
    {id: 'footnote', kind: 'text', x: 65, y: 475, height: 16, label: 'LOCAL ANIMATION   •   6 SECONDS   •   30 FPS', color: '#687f86'}
  ]
};
export const firstEdit = [{id: 'moving-dot', set: {color: '#3575b9', tracks: {x: [{at: 0, value: 170}, {at: .3, value: 170}, {at: 2.5, value: 790, ease: 'smooth'}, {at: 6, value: 790}]}}}];
export const secondEdit = [
  {id: 'label-2', set: {label: 'Ready'}},
  {add: {id: 'completion-badge', kind: 'circle', x: 868, y: 211, width: 28, color: '#65a58c', tracks: {opacity: [{at: 0, value: 0}, {at: 2.5, value: 0}, {at: 2.9, value: 1}, {at: 6, value: 1}]}}}
];
export const spatial = {
  version: 1, title: 'Three.js — shapes in motion', dimension: '3d', width: 960, height: 540, fps: 30, seconds: 4, background: '#e8eff4', camera: {position: [6, 4, 8], target: [0, .7, 0]},
  nodes: [
    {id: 'platform', kind: 'box', x: 0, y: -.4, z: 0, width: 5, height: .2, color: '#cad8e3'},
    {id: 'cube', kind: 'box', x: -1.15, y: .4, z: 0, width: 1.2, height: 1.2, color: '#3575b9', tracks: {rotation: [{at: 0, value: 0}, {at: 4, value: 360}]}},
    {id: 'orb', kind: 'sphere', x: 1.2, y: .5, z: 0, width: 1.15, color: '#e58d66', tracks: {y: [{at: 0, value: .5}, {at: 1, value: 1.5, ease: 'smooth'}, {at: 2, value: .5, ease: 'smooth'}, {at: 3, value: 1.5, ease: 'smooth'}, {at: 4, value: .5, ease: 'smooth'}]}}
  ]
};
export const parkStroll = {
  version: 1, title: 'Evening stroll in the park', dimension: '3d', width: 960, height: 540, fps: 30, seconds: 8, background: '#f3c7a6',
  lighting: {preset: 'sunset', shadows: true, fog: true},
  camera: {position: [9, 5, 11], target: [0, 1, 0], fov: 40, keys: [
    {at: 0, position: [9, 5, 11], target: [0, 1, 0]},
    {at: 4, position: [5, 2.6, 6], target: [0, 1.2, 0], ease: 'smooth'},
    {at: 8, position: [-6, 3.2, 7], target: [0, 1.1, -1], ease: 'smooth'}
  ]},
  nodes: [
    {id: 'ground', kind: 'plane', width: 60, depth: 60, color: '#86a36a'},
    {id: 'path', kind: 'box', y: .01, width: 2, height: .02, depth: 22, color: '#d9c7a3'},
    {id: 'house', kind: 'house', x: -5, z: -6, width: 4, height: 2.6, rotation: 25, color: '#f3e5cc', accent: '#a9493a'},
    {id: 'tree-1', kind: 'tree', x: 3.5, z: -3, height: 3.6},
    {id: 'tree-2', kind: 'tree', x: -3, z: 3, height: 2.8, color: '#4f9a5a'},
    {id: 'bench', kind: 'box', x: 2.2, y: .25, z: 2, width: 1.6, height: .5, depth: .5, rotation: 90, color: '#8a5a3b'},
    {id: 'lamp-post', kind: 'cylinder', x: 1.4, y: 1.4, z: -1, width: .08, height: 2.8, color: '#30343c', finish: 'metal'},
    {id: 'lamp', kind: 'light', x: 1.4, y: 2.9, z: -1, color: '#ffd27a', intensity: 0, tracks: {intensity: [{at: 0, value: 0}, {at: 3, value: 0}, {at: 4, value: 4, ease: 'smooth'}, {at: 8, value: 4}]}},
    {id: 'ball', kind: 'sphere', x: -1.5, y: .2, z: 1.5, width: .4, color: '#e04f5f', finish: 'shiny'},
    {id: 'ana', kind: 'character', x: 0, z: 6, color: '#3575b9', accent: '#2f3a4f', skin: '#c98d62', facePath: true,
      walk: {start: 0, end: 5, cyclesPerSecond: 1.1},
      tracks: {z: [{at: 0, value: 6}, {at: 5, value: -.5, ease: 'smooth'}, {at: 8, value: -.5}]},
      actions: [{type: 'wave', start: 5.3, end: 7.5}]},
    {id: 'ben', kind: 'character', x: -2.6, z: -1.2, rotation: 60, color: '#e58d66', accent: '#4a4038',
      actions: [{type: 'nod', start: 5.6, end: 6.6}, {type: 'jump', start: 6.8, end: 7.6}]}
  ]
};
export const playground = {
  version: 1, title: 'Race around the playground', dimension: '3d', width: 960, height: 540, fps: 30, seconds: 6, background: '#bfe0f5',
  lighting: {preset: 'day'},
  camera: {position: [0, 2.5, 7], target: [0, 1, 0], fov: 45, follow: 'runner'},
  nodes: [
    {id: 'ground', kind: 'plane', width: 50, color: '#9cc47a'},
    {id: 'ring', kind: 'torus', x: 3, y: 1.2, z: -3, width: 1.6, rotationX: 90, color: '#f2b134', finish: 'shiny', tracks: {rotation: [{at: 0, value: 0}, {at: 6, value: 360}]}},
    {id: 'cone', kind: 'cone', x: -3, y: .6, z: -4, width: .8, height: 1.2, color: '#e5745c'},
    {id: 'drum', kind: 'cylinder', x: 5, y: .5, z: 2, width: 1, height: 1, color: '#3575b9', finish: 'metal'},
    {id: 'gem', kind: 'sphere', x: -5, y: 1, z: 1, width: .6, color: '#57d1c9', finish: 'glow'},
    {id: 'runner', kind: 'character', x: -6, z: 0, color: '#d94f4f', accent: '#2d2d3a', facePath: true, walk: {start: 0, end: 4, cyclesPerSecond: 2.2, style: 'run'},
      tracks: {x: [{at: 0, value: -6}, {at: 4, value: 6, ease: 'smooth'}, {at: 6, value: 6}]}, actions: [{type: 'clap', start: 4.3, end: 6}]}
  ]
};
export const dragonValley = {
  version: 1, title: 'Dragon over the valley', dimension: '3d', width: 960, height: 540, fps: 30, seconds: 8, background: '#f0b48e',
  lighting: {preset: 'sunset', shadows: true, fog: true},
  camera: {position: [0, 4, 18], target: [0, 3, 0], fov: 45, keys: [
    {at: 0, position: [2, 3, 20], target: [0, 3, 0]},
    {at: 8, position: [-6, 2.5, 14], target: [0, 3.5, -2], ease: 'smooth'}
  ]},
  nodes: [
    {id: 'ground', kind: 'plane', width: 120, color: '#7d9a5c'},
    {id: 'range', kind: 'model', model: 'mountains', z: -55},
    {id: 'castle', kind: 'model', model: 'castle', x: -12, z: -14, rotation: 35},
    {id: 'pine-1', kind: 'model', model: 'pine-tree', x: 9, z: -6}, {id: 'pine-2', kind: 'model', model: 'pine-tree', x: 12, z: -2, scale: .8},
    {id: 'oak', kind: 'model', model: 'oak-tree', x: -8, z: 3},
    {id: 'rock', kind: 'model', model: 'big-rock', x: 6, z: 1, scale: .6},
    {id: 'logs', kind: 'model', model: 'bonfire', x: 3, z: 6},
    {id: 'flames', kind: 'effect', effect: 'fire', x: 3, y: .2, z: 6, width: .5},
    {id: 'smoke', kind: 'effect', effect: 'smoke', x: 3, y: 1.2, z: 6, width: .4},
    {id: 'king', kind: 'model', model: 'king', x: 0, z: 7, rotation: 20, actions: [{type: 'wave', start: .5, end: 3}]},
    {id: 'lady', kind: 'model', model: 'casual-woman', x: 5.5, z: 7.5, rotation: -40, actions: [{type: 'clap', start: 5, end: 7.5}]},
    {id: 'horse', kind: 'model', model: 'horse', path: {points: [[-14, 12], [-6, 9], [2, 10.5], [10, 9]], start: 0, end: 5}, actions: [{type: 'gallop', start: 0, end: 5}]},
    {id: 'dog', kind: 'model', model: 'dog', circle: {center: [-3, 0, 3], radius: 2.2, start: 0, end: 8, turns: 1.5}, action: 'walk'},
    {id: 'dragon', kind: 'model', model: 'dragon', action: 'fly', circle: {center: [0, 6, -4], radius: 7, start: 0, end: 8, turns: .9, startAngle: -30}, actions: [{type: 'attack', start: 4.5, end: 6.5}]},
    {id: 'breath', kind: 'effect', effect: 'fire', attachTo: 'dragon', anchor: 'mouth', direction: [0, -.25, 1], speed: 6, count: 320, start: 4.6, end: 6.3, width: .3}
  ]
};
