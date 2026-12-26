import type {WorkspaceSession} from './workspaceSession'
import {completionAlertText,type CompletionAlert,type CompletionAlertMode} from '../../../../../shared/hadronCompletion'
import {isHadronIncompleteRecord,hadronOutcomeNeedsUser} from '../../../../../shared/hadronWorkOutcome'
import {hadronAcknowledgement,hadronStopReason} from '../../../../../shared/hadronStopReason'
const key='hadron:completion-alerts'
export function completionAlertMode():CompletionAlertMode{
 try{const value=localStorage.getItem(key);return value==='off'||value==='voice'?value:'ping'}catch{return'ping'}
}
export function saveCompletionAlertMode(value:CompletionAlertMode){localStorage.setItem(key,value);if(value==='voice')prepareHadronVoice()}
/** Ask the desktop host to make any missing Andromeda2-voice clips in the background. */
export function prepareHadronVoice(){try{void window.electronAPI?.hadronVoice?.prepare().catch(()=>{})}catch{/* Voice preparation is optional. */}}
function systemVoice(text:string){
 if(typeof speechSynthesis==='undefined'||typeof SpeechSynthesisUtterance==='undefined')return
 const utterance=new SpeechSynthesisUtterance(text)
 utterance.onerror=()=>{} // Voice mode stays silent if speech fails; never add a ping.
 speechSynthesis.speak(utterance)
}
async function playClip(bytes:Uint8Array){
 const url=URL.createObjectURL(new Blob([bytes as BlobPart],{type:'audio/wav'}))
 try{
  const audio=new Audio(url)
  await new Promise<void>((resolve,reject)=>{audio.onended=()=>resolve();audio.onerror=()=>reject(Error('Clip could not play'));audio.play().catch(reject)})
 }finally{URL.revokeObjectURL(url)}
}
let speaking:Promise<void>=Promise.resolve()
/** Speak one of Hadron's fixed sentences in Andromeda2's voice, or the Windows voice until that clip is ready. One at a time, in order. */
export function speakHadron(text:string):Promise<void>{
 speaking=speaking.then(async()=>{
  let clip:Uint8Array|null=null
  try{clip=await window.electronAPI?.hadronVoice?.clip(text)??null}catch{clip=null}
  if(clip){try{await playClip(clip);return}catch{/* Fall back to the Windows voice below. */}}
  systemVoice(text)
 }).catch(()=>{})
 return speaking
}
export async function notifyWorkspaceCompletion(input:CompletionAlert){
 const mode=completionAlertMode();if(mode==='off')return
 try{
  const accepted=await window.electronAPI.completionAlerts.notify(input,mode)
  if(accepted&&mode==='voice')await speakHadron(completionAlertText(input).speech)
 }catch{/* Alerts must never alter the completed task or interrupt typing. */}
}
/** Immediate spoken acknowledgement when a request is accepted (voice mode only; the chat shows it in every mode). */
export function acknowledgeWorkspaceRequest(agent:'a'|'b'|'both'){
 if(completionAlertMode()==='voice')void speakHadron(hadronAcknowledgement(agent))
}
/** Watch the durable session, including jobs in other chats/projects. Loaded
 * historical results and individual shared stages must not announce completion. */
export function watchWorkspaceCompletions(session:WorkspaceSession,notify:(input:CompletionAlert)=>unknown=notifyWorkspaceCompletion,acknowledge:(agent:'a'|'b'|'both')=>unknown=acknowledgeWorkspaceRequest){
 const armed=new Map<string,string>(),announced=new Set<string>()
 return session.subscribe(()=>{
  for(const chat of Object.values(session.getSnapshot().state.chats)){
   if((chat.jobState==='running'||chat.jobState==='stopping')&&chat.jobId&&session.startedHere(chat.id,chat.jobId)){
    if(armed.get(chat.id)!==chat.jobId)try{void Promise.resolve(acknowledge(chat.workType==='individual'?chat.agent:'both')).catch(()=>{})}catch{/* Acknowledgement only. */}
    armed.set(chat.id,chat.jobId)
   }
   if(chat.jobState!=='idle')continue
   const id=armed.get(chat.id);if(!id)continue;armed.delete(chat.id)
   const message=chat.messages.findLast(item=>item.role==='assistant')
   if(!message||!['completed','failed','stopped'].includes(message.state))continue
   const error=session.getSnapshot().errors?.[chat.id]??null
   const outcome=message.state==='stopped'?'stopped':message.state==='failed'&&hadronOutcomeNeedsUser(error)?'needs_input':message.state==='failed'||isHadronIncompleteRecord(message.text)?'failed':'completed'
   const reason=outcome==='completed'?undefined:hadronStopReason({role:'assistant',state:message.state,text:message.text,error})
   const detail=outcome==='completed'?'':(error||(message.state==='failed'?message.text:'')).trim().slice(0,600)
   const identity=chat.id+':'+id;if(announced.has(identity))continue;announced.add(identity)
   if(announced.size>200)announced.delete(announced.values().next().value!)
   try{void Promise.resolve(notify({id,projectId:chat.projectId,chatId:chat.id,agent:chat.workType==='individual'?chat.agent:'both',outcome,...(reason?{reason}:{}),...(detail?{detail}:{})})).catch(()=>{})}catch{/* Notification-only failure. */}
  }
 })
}
