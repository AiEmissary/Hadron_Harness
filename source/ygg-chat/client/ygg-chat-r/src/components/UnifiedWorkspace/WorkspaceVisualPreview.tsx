import {useEffect,useMemo,useRef,useState} from 'react'
import {X,Download,Square,Mic,ScanEye} from 'lucide-react'
import {safeWorkspaceSvg,type WorkspaceVisual} from '../../features/collaboration/workspaceVisuals'
import type {AnimationLocator,AnimationView} from '../../../../../shared/hadronAnimation'
import {VoiceRecorder,type VoiceRecordState} from '../../features/collaboration/voiceRecorder'
import {validateAnimationScene,animationCheckText} from '../../../../../shared/hadronAnimation'
import type {HadronImage} from '../../../../../shared/hadronImages'

const AUTO_CHECK_KEY='hadron-animation-auto-check'
const readAutoCheck=()=>{try{return localStorage.getItem(AUTO_CHECK_KEY)!=='off'}catch{return true}}
export function WorkspaceVisualPreview({visuals,onClose,chatId,messageId,autoCheck,onCheck}:{visuals:WorkspaceVisual[];onClose():void;chatId?:string;messageId?:string;autoCheck?:boolean;onCheck?(text:string,image:HadronImage):Promise<boolean>}){
 const [checkState,setCheckState]=useState<{key:string;phase:'rendering'|'sent'|'failed';error?:string}|null>(null),[autoEnabled,setAutoEnabled]=useState(readAutoCheck),autoChecked=useRef(new Set<string>())
 const [index,setIndex]=useState(0),close=useRef<HTMLButtonElement>(null)
 const frame=useRef<HTMLIFrameElement>(null)
 const recorder=useRef<VoiceRecorder|null>(null),handshake=useRef<{session:string;resolve():void;reject(error:Error):void}|null>(null)
 const [voiceState,setVoiceState]=useState<VoiceRecordState>({phase:'idle'})
 const [savedAnimation,storeAnimation]=useState<{key:string;value:AnimationView}|null>(null),[animationError,setAnimationError]=useState(''),[saving,setSaving]=useState(false)
 const saveWhenReady=useRef(false),active=useRef('')
 useEffect(()=>setIndex(0),[visuals[0]?.source])
 const visual=visuals[index]??visuals[0]
 const identity=`${chatId}:${messageId}:${visual.source}`
 active.current=identity
 const animation=savedAnimation?.key===identity?savedAnimation.value:null
 const setAnimation=(value:AnimationView|null)=>storeAnimation(value?{key:identity,value}:null)
 useEffect(()=>{
  if(!animation?.url)return
  const origin=new URL(animation.url).origin
  const escape=(event:MessageEvent)=>{if(event.source!==frame.current?.contentWindow||event.origin!==origin)return;if(event.data?.type==='hadron-animation-close')onClose();if(event.data?.type==='hadron-voice-ready'&&event.data.session===handshake.current?.session)handshake.current.resolve()}
  window.addEventListener('message',escape);return()=>{window.removeEventListener('message',escape);handshake.current?.reject(Error('Animation preview changed'));handshake.current=null}
 },[animation?.url,onClose])
 useEffect(()=>{setVoiceState({phase:'idle'});return()=>{recorder.current?.dispose();recorder.current=null}},[identity])
 const prepared=useMemo(()=>{try{if(visual.error)throw Error(visual.error);const source=visual.kind==='svg'?safeWorkspaceSvg(visual.source):visual.source;return {source,url:visual.kind==='svg'?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source):source,error:''}}catch(error){return {source:'',url:'',error:(error as Error).message}}},[visual])
 const locator:AnimationLocator|undefined=chatId&&messageId?{chatId,messageId,index:visual.animationIndex??0}:undefined
 useEffect(()=>{
  setAnimation(null);setAnimationError('');saveWhenReady.current=false;setSaving(false)
  if(visual.kind!=='animation'||visual.error)return
  const api=window.electronAPI?.animation
  if(!api||!locator){setAnimationError('Animation playback needs the updated Hadron desktop app. Your scene is saved in this reply.');return}
  let disposed=false,timer:ReturnType<typeof setTimeout>|undefined,tries=0
  const open=async()=>{try{const value=await api.prepare(locator);if(!disposed)setAnimation(value)}catch(error){if(disposed)return;const text=(error as Error).message;if(text.includes('still being saved')&&tries++<12)timer=setTimeout(()=>void open(),300);else setAnimationError(text)}}
  void open();return()=>{disposed=true;if(timer)clearTimeout(timer)}
 },[visual.source,visual.kind,visual.error,chatId,messageId,visual.animationIndex])
 useEffect(()=>{
  if(!animation||!['queued','running','unknown'].includes(animation.state)||!locator)return
  let disposed=false,timer:ReturnType<typeof setTimeout>
  const poll=async()=>{try{const value=await window.electronAPI.animation.status(locator);if(!disposed)setAnimation(value)}catch(error){if(!disposed){setAnimationError((error as Error).message);saveWhenReady.current=false}}if(!disposed)timer=setTimeout(()=>void poll(),900)}
  timer=setTimeout(()=>void poll(),900);return()=>{disposed=true;clearTimeout(timer)}
 },[animation?.id,animation?.state,chatId,messageId,visual.animationIndex])
 useEffect(()=>{
  if(animation?.state!=='completed'||!saveWhenReady.current||!locator)return
  saveWhenReady.current=false;setSaving(true)
  let disposed=false
  void window.electronAPI.animation.save(locator).catch(error=>{if(!disposed)setAnimationError((error as Error).message)}).finally(()=>{if(!disposed)setSaving(false)})
  return()=>{disposed=true}
 },[animation?.state,animation?.id,chatId,messageId,visual.animationIndex])
 useEffect(()=>{const previous=document.activeElement as HTMLElement|null;close.current?.focus();return()=>{if(previous?.isConnected)previous.focus()}},[])
 const busy=!!animation&&['queued','running','unknown'].includes(animation.state)
 const voiceActive=voiceState.phase!=='idle'
 const recordVoice=()=>{
  if(voiceActive){recorder.current?.stop();return}
  if(!animation||!locator||busy)return
  const api=window.electronAPI?.animation
  if(!api?.voice){setVoiceState({phase:'idle',error:'Voice recording needs the updated Hadron desktop app.'});return}
  const key=identity,session=crypto.randomUUID(),origin=new URL(animation.url).origin,scene=validateAnimationScene(JSON.parse(visual.source))
  const control=(type:'reset'|'frame'|'stop',at?:number)=>{
   const send=()=>frame.current?.contentWindow?.postMessage({type:'hadron-voice-'+type,session,...(at!==undefined?{frame:at}:{})},origin)
   if(type!=='reset'){send();return}
   return new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>{handshake.current=null;reject(Error('The animation player did not respond. Reopen its preview and try again.'))},4000);handshake.current={session,resolve:()=>{clearTimeout(timer);handshake.current=null;resolve()},reject:error=>{clearTimeout(timer);handshake.current=null;reject(error)}};send()})
  }
  recorder.current?.dispose()
  recorder.current=new VoiceRecorder({seconds:scene.seconds,fps:scene.fps,control,state:value=>{if(active.current===key)setVoiceState(value)},save:async bytes=>{const value=await api.voice(locator,bytes);if(active.current===key)setAnimation(value)}})
  void recorder.current.start()
 }
 const check=checkState?.key===identity?checkState:null
 /** Render four moments locally and send them to the agent beneath this answer so it can fix visible mistakes. */
 const runCheck=async()=>{
  const api=window.electronAPI?.animation
  if(!locator||!onCheck||!api?.check||check?.phase==='rendering')return
  const key=identity;setCheckState({key,phase:'rendering'})
  try{
   const result=await api.check(locator)
   const sent=await onCheck(animationCheckText(result.seconds),{id:crypto.randomUUID(),name:'animation-check.jpg',dataUrl:result.dataUrl})
   setCheckState(sent?{key,phase:'sent'}:{key,phase:'failed',error:'The check could not be sent. The chat may be busy.'})
  }catch(error){setCheckState({key,phase:'failed',error:(error as Error).message})}
 }
 useEffect(()=>{
  if(!autoCheck||!autoEnabled||!animation||!onCheck||visual.kind!=='animation'||autoChecked.current.has(identity))return
  autoChecked.current.add(identity);void runCheck()
 },[autoCheck,autoEnabled,animation?.id,!!onCheck,identity])
 const toggleAuto=(value:boolean)=>{setAutoEnabled(value);try{localStorage.setItem(AUTO_CHECK_KEY,value?'on':'off')}catch{ /* Preference is optional. */ }}
 const keepVoice=async()=>{if(!locator)return;try{const key=identity,value=await window.electronAPI.animation.keepVoice(locator);if(active.current===key)setAnimation(value)}catch(error){setVoiceState({phase:'idle',error:(error as Error).message})}}
 const save=async()=>{
  if(visual.kind==='animation'){
   if(!locator||!animation)return
   const identity=active.current;setAnimationError('')
   try{
    if(busy){saveWhenReady.current=false;const value=await window.electronAPI.animation.cancel(locator);if(active.current===identity)setAnimation(value)}
    else if(animation.state==='completed'){setSaving(true);try{await window.electronAPI.animation.save(locator)}finally{if(active.current===identity)setSaving(false)}}
    else{saveWhenReady.current=true;const value=await window.electronAPI.animation.render(locator);if(active.current===identity)setAnimation(value)}
   }catch(error){if(active.current===identity){saveWhenReady.current=false;setAnimationError((error as Error).message)}}
   return
  }
  const blob=visual.kind==='svg'?new Blob([prepared.source],{type:'image/svg+xml'}):null,url=blob?URL.createObjectURL(blob):prepared.url;const link=document.createElement('a');link.href=url;link.download=visual.kind==='svg'?'hadron-design.svg':`hadron-image.${visual.source.startsWith('data:image/jpeg')?'jpg':visual.source.startsWith('data:image/webp')?'webp':'png'}`;link.click();if(blob)setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <div role='dialog' aria-label='Visual preview' aria-modal='false' className='hadron-v2-visual-preview' onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();onClose()}}}>
  <header><strong>Visual preview</strong><span>{visuals.length>1&&<select aria-label='Choose visual' value={index} disabled={voiceActive} onChange={event=>setIndex(Number(event.target.value))}>{visuals.map((item,index)=><option key={index} value={index}>{item.title}</option>)}</select>}{visual.kind==='animation'&&!prepared.error&&<>
   <label className='hadron-v2-auto-check' title='After a new animation arrives, show the agent four rendered moments so it can fix visible mistakes'><input type='checkbox' checked={autoEnabled} onChange={event=>toggleAuto(event.target.checked)}/> Auto-check</label>
   <button aria-label='Check animation with AI' disabled={!animation||!onCheck||voiceActive||check?.phase==='rendering'} title={onCheck?'Show the agent four rendered moments to check':'Available when the chat is idle with a connected agent'} onClick={()=>void runCheck()}><ScanEye size={17}/> {check?.phase==='rendering'?'Checking…':'Check with AI'}</button>
  </>}{visual.kind==='animation'&&!prepared.error&&<button aria-label={voiceState.phase==='recording'?'Stop voice recording':voiceActive?'Cancel voice recording':'Record voice'} disabled={!animation||busy||saving||voiceState.phase==='saving'} onClick={recordVoice}>{voiceActive?<Square size={17}/>:<Mic size={17}/>} {voiceState.phase==='recording'?'Stop recording':voiceState.phase==='saving'?'Saving voice…':voiceActive?'Cancel':animation?.voice?'Record again':'Record voice'}</button>}<button aria-label={busy?'Stop animation export':'Save visual'} disabled={!!prepared.error||saving||voiceActive||visual.kind==='animation'&&!animation} onClick={()=>void save()}>{busy?<Square size={18}/>:<Download size={18}/>} {busy?'Stop export':saving?'Saving…':'Save'}</button><button ref={close} aria-label='Close visual preview' onClick={onClose}><X size={20}/></button></span></header>
  {prepared.error?<p role='alert'>{prepared.error}</p>:visual.kind==='animation'?<>
   {animationError&&<p role='alert'>{animationError}</p>}
   {check?.phase==='rendering'&&<p role='status'>Rendering four moments so the agent can check its animation…</p>}
   {check?.phase==='sent'&&<p role='status'>Check sent: the agent is looking at the rendered frames and will fix anything visibly wrong.</p>}
   {check?.phase==='failed'&&<p role='alert'>Animation check: {check.error}</p>}
   {voiceState.error&&<p role='alert'>{voiceState.error}</p>}
   {voiceActive&&<p role='status' className={voiceState.phase==='recording'?'hadron-v2-voice-recording':''}>{voiceState.phase==='permission'?'Opening microphone…':voiceState.phase==='countdown'?`Starting in ${voiceState.count}…`:voiceState.phase==='recording'?`● Recording voice · ${(voiceState.seconds??0).toFixed(1)}s`:'Saving your voice recording…'}</p>}
   {!voiceActive&&animation?.voice&&<p role='status'>{animation.voice.needsReview?<>Animation timing changed. Play it to check your voice still fits. <button onClick={()=>void keepVoice()} disabled={busy}>Keep voice</button></>:'Voice saved · press Play to listen, or Record again to redo it.'}</p>}
   {!animation&&!animationError&&<p role='status'>Opening animation…</p>}
   {animation&&<><iframe ref={frame} title={visual.title} className='hadron-v2-animation' src={animation.url} sandbox='allow-scripts allow-same-origin' allow='autoplay; fullscreen' referrerPolicy='no-referrer'/><p role='status'>{busy?`${animation.stage??'Exporting'}${animation.progress!==undefined?' · '+Math.round(animation.progress*100)+'%':''}`:animation.state==='failed'||animation.state==='stopped'?'Not finished · '+(animation.error??'Export stopped. The scene is saved.'):animation.state==='completed'?'MP4 ready to save':'Edit this animation by typing your next request below.'}</p></>}
  </>:<div className='hadron-v2-visual-content'><img src={prepared.url} alt={visual.title}/></div>}
 </div>
}
