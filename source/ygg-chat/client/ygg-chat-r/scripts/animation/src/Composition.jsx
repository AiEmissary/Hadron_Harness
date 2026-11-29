import React from 'react';
import {Composition} from 'remotion';
import {Scene2D} from './Scene.jsx';
import {Scene3D} from './Scene3D.jsx';
export function Animation({scene}) { return scene.dimension === '3d' ? <Scene3D scene={scene}/> : <Scene2D scene={scene}/>; }
export const example = {version: 1, title: 'Animation', dimension: '2d', width: 960, height: 540, fps: 30, seconds: 6, background: '#e7f2f5', nodes: [{id: 'dot', kind: 'circle', x: 200, y: 200, color: '#2768db'}]};
export function Root() { return <Composition id="HadronAnimation" component={Animation} width={960} height={540} fps={30} durationInFrames={180} defaultProps={{scene: example}} calculateMetadata={({props}) => ({width: props.scene.width, height: props.scene.height, fps: props.scene.fps, durationInFrames: props.scene.fps * props.scene.seconds})}/>; }
