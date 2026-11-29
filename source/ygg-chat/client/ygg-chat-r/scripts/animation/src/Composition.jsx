import React from 'react';
import {Composition,Html5Audio,staticFile} from 'remotion';
import {Scene2D} from './Scene.jsx';
import {Scene3D} from './Scene3D.jsx';
import {checkFrames, CHECK_SHEET} from '../lib/scene.mjs';
// modelBase is set by the trusted host page (preview/bridge). Exports serve bundled models from Remotion's public folder.
const urlFor = modelBase => file => modelBase ? modelBase + file : staticFile('models/' + file);
export function Animation({scene,narration,modelBase,width,height,atFrame}) { return <>{scene.dimension === '3d' ? <Scene3D scene={scene} modelUrl={urlFor(modelBase)} width={width} height={height} atFrame={atFrame}/> : <Scene2D scene={scene} atFrame={atFrame}/>}{narration&&<Html5Audio src={narration==='hadron-recorded-voice'?staticFile('voice.wav'):narration}/>}</>; }
export const example = {version: 1, title: 'Animation', dimension: '2d', width: 960, height: 540, fps: 30, seconds: 6, background: '#e7f2f5', nodes: [{id: 'dot', kind: 'circle', x: 200, y: 200, color: '#2768db'}]};
const stamp = seconds => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;
/** Four frozen moments in a 2×2 grid with time labels: the picture an agent receives to check its own animation. */
export function ContactSheet({scene, modelBase}) {
  const {cellWidth, cellHeight, label} = CHECK_SHEET(scene);
  return <div style={{display: 'grid', gridTemplateColumns: `${cellWidth}px ${cellWidth}px`, background: '#111418', fontFamily: 'Arial, sans-serif'}}>
    {checkFrames(scene).map((frame, i) => <div key={frame}>
      <div style={{position: 'relative', width: cellWidth, height: cellHeight, overflow: 'hidden', background: scene.background}}>
        <Animation scene={scene} modelBase={modelBase} width={cellWidth} height={cellHeight} atFrame={frame}/>
      </div>
      <div style={{height: label, lineHeight: label + 'px', color: '#e8edf2', fontSize: 17, paddingLeft: 10}}>{i + 1}. {stamp(frame / scene.fps)} of {stamp(scene.seconds)}</div>
    </div>)}
  </div>;
}
export function Root() { return <>
  <Composition id="HadronAnimation" component={Animation} width={960} height={540} fps={30} durationInFrames={180} defaultProps={{scene: example}} calculateMetadata={({props}) => ({width: props.scene.width, height: props.scene.height, fps: props.scene.fps, durationInFrames: props.scene.fps * props.scene.seconds})}/>
  <Composition id="HadronContactSheet" component={ContactSheet} width={1280} height={800} fps={30} durationInFrames={1} defaultProps={{scene: example}} calculateMetadata={({props}) => { const s = CHECK_SHEET(props.scene); return {width: s.width, height: s.height, fps: props.scene.fps, durationInFrames: 1}; }}/>
</>; }
