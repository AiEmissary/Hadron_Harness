import React from 'react';
import {Composition,Html5Audio,staticFile} from 'remotion';
import {Scene2D} from './Scene.jsx';
import {Scene3D} from './Scene3D.jsx';
// modelBase is set by the trusted host page (preview/bridge). Exports serve bundled models from Remotion's public folder.
export function Animation({scene,narration,modelBase}) { const modelUrl = file => modelBase ? modelBase + file : staticFile('models/' + file); return <>{scene.dimension === '3d' ? <Scene3D scene={scene} modelUrl={modelUrl}/> : <Scene2D scene={scene}/>}{narration&&<Html5Audio src={narration==='hadron-recorded-voice'?staticFile('voice.wav'):narration}/>}</>; }
export const example = {version: 1, title: 'Animation', dimension: '2d', width: 960, height: 540, fps: 30, seconds: 6, background: '#e7f2f5', nodes: [{id: 'dot', kind: 'circle', x: 200, y: 200, color: '#2768db'}]};
export function Root() { return <Composition id="HadronAnimation" component={Animation} width={960} height={540} fps={30} durationInFrames={180} defaultProps={{scene: example}} calculateMetadata={({props}) => ({width: props.scene.width, height: props.scene.height, fps: props.scene.fps, durationInFrames: props.scene.fps * props.scene.seconds})}/>; }
