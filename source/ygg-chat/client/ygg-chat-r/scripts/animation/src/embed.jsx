import React,{useRef,useState,useEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {Player} from '@remotion/player';
import {Animation} from './Composition.jsx';
import {validateScene} from '../lib/scene.mjs';
const encoded=document.querySelector('meta[name="hadron-scene"]').content;
const data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))));
const scene=validateScene(data.scene??data),voice=data.voice??null;
window.addEventListener('keydown',event=>{if(event.key==='Escape'&&window.parent!==window){event.preventDefault();window.parent.postMessage({type:'hadron-animation-close'},'*');}});
function Preview(){
 const player=useRef(null),session=useRef(null),[recording,setRecording]=useState(false);
 useEffect(()=>{const control=event=>{
  if(event.source!==window.parent||!event.data||typeof event.data.session!=='string')return;
  const {type,session:requested,frame}=event.data;
  if(type==='hadron-voice-reset'){session.current=requested;player.current?.pause();player.current?.mute();player.current?.seekTo(0);setRecording(true);window.parent.postMessage({type:'hadron-voice-ready',session:requested},event.origin==='null'?'*':event.origin);}
  if(session.current!==requested)return;
  if(type==='hadron-voice-frame'&&Number.isInteger(frame)&&frame>=0&&frame<scene.fps*scene.seconds)player.current?.seekTo(frame);
  if(type==='hadron-voice-stop'){player.current?.pause();player.current?.seekTo(0);if(voice)player.current?.unmute();setRecording(false);session.current=null;}
 };window.addEventListener('message',control);return()=>window.removeEventListener('message',control);},[]);
 return <Player ref={player} component={Animation} inputProps={{scene,modelBase:'/models/',...(voice?{narration:voice}:{})}} durationInFrames={scene.fps*scene.seconds} compositionWidth={scene.width} compositionHeight={scene.height} fps={scene.fps} controls={!recording} loop={!recording} autoPlay={!voice} initiallyMuted={!voice} style={{width:'100%',height:'100vh',background:scene.background}} errorFallback={({error})=><p role="alert">Animation could not be displayed: {error.message}</p>}/>;
}
createRoot(document.getElementById('root')).render(<Preview/>);
