import React from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {Animation} from './Composition.jsx';
import {validateScene} from '../lib/scene.mjs';
const encoded=document.querySelector('meta[name="hadron-scene"]').content;
const scene=validateScene(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)))));
window.addEventListener('keydown',event=>{if(event.key==='Escape'&&window.parent!==window){event.preventDefault();window.parent.postMessage({type:'hadron-animation-close'},'*');}});
createRoot(document.getElementById('root')).render(<Player component={Animation} inputProps={{scene}} durationInFrames={scene.fps*scene.seconds} compositionWidth={scene.width} compositionHeight={scene.height} fps={scene.fps} controls loop autoPlay initiallyMuted style={{width:'100%',height:'100vh',background:scene.background}} errorFallback={({error})=><p role="alert">Animation could not be displayed: {error.message}</p>}/>);
