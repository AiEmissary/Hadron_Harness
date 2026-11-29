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
