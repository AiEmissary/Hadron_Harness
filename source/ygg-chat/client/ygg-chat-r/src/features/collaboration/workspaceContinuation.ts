import {CONTINUATION_RETRY_MS,type ContinuationPolicy,type WorkspaceContinuation} from '../../../../../shared/workspaceContinuation'
import {workspaceMessagePath,type WorkspaceChat,type UnifiedWorkspaceState,type UnifiedWorkspaceAction} from './unifiedWorkspace'
import type {ProviderAllowance} from '../../../server/hadronTools/providerAllowance'

export interface ContinuationServices {
 checkpoint(chatId:string):Promise<unknown>;
 prepare(chatId:string,folderRequired:boolean):Promise<void>;
 allowance(provider:string):Promise<ProviderAllowance|null>;
}
/** Hash the authorised branch/configuration, excluding browsing position and unsent drafts. */
export async function continuationScope(chat:WorkspaceChat,anchorId:string){
 const source=JSON.stringify([chat.projectId,chat.id,chat.nativeWorkspaceId,chat.workType,chat.agent,(['a','b'] as const).map(slot=>[slot,chat.models[slot]?.provider,chat.models[slot]?.modelName]),chat.permission,chat.maxTurns,chat.instructions,
 chat.folder?.paths??(chat.folder?[chat.folder.label]:[]),chat.folderDetached===true,
 (chat.attachments??[]).filter(file=>file.searchable).map(file=>[file.id,file.name,file.text]),workspaceMessagePath({...chat,selectedId:anchorId}).map(message=>[message.id,message.parentId,message.role,message.agent,message.provider,message.modelName,message.text,message.context,message.note,message.edited===true,message.failure,message.images?.map(image=>[image.id,image.name,image.dataUrl])]),
 ...(chat.workType==='continuous'&&chat.debateLevel&&chat.debateLevel!==1?[chat.debateLevel]:[])])
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(source)))].map(n=>n.toString(16).padStart(2,'0')).join('')
}
export class WorkspaceContinuations {
 private disposed=false
 private checking=false
 private arming=new Map<string,string>()
 private timer?:ReturnType<typeof setTimeout>
 private unsubscribe:()=>void
 constructor(private deps:ContinuationServices&{
  state():UnifiedWorkspaceState;dispatch(action:UnifiedWorkspaceAction):void;subscribe(listener:()=>void):()=>void;
  resume(input:{chatId:string;parentId:string;id:string;compact:boolean;maxTurns:number}):Promise<void>;
  id():string;now?():number;
 }){this.unsubscribe=deps.subscribe(()=>this.wake());this.wake()}
 private now(){return this.deps.now?.()??Date.now()}
 private wake(){if(this.disposed||this.checking)return;if(this.timer)clearTimeout(this.timer);this.timer=setTimeout(()=>void this.check(),0)}
 private chat(id:string){return this.deps.state().chats[id]}
 private patch(id:string,plan:WorkspaceContinuation,next:WorkspaceContinuation|undefined){if(!this.disposed&&this.chat(id)?.continuation?.id===plan.id)this.deps.dispatch({type:'continuation',chatId:id,plan:next})}
 private attention(id:string,plan:WorkspaceContinuation,message:string){this.patch(id,plan,{...plan,status:'attention',message:message.slice(0,600)})}
 private completedTurns(chat:WorkspaceChat){return chat.workType==='continuous'?chat.messages.filter(m=>m.role==='assistant'&&m.state==='completed'&&m.origin?.kind==='continuous'&&m.origin.id===chat.nativeJob?.id).length:0}
 private async nextReset(chat:WorkspaceChat){
  const agents=chat.workType==='individual'?[chat.agent]:['a','b'] as const
  const providers=[...new Set(agents.map(agent=>chat.models[agent]?.provider).filter(Boolean))]
  const reports=await Promise.all(providers.map(provider=>this.deps.allowance(provider!).catch(()=>null)))
  const resets=reports.flatMap(report=>report?.windows.filter(window=>window.remainingPercent<=0&&window.resetsAt).map(window=>Date.parse(window.resetsAt!))??[]).filter(time=>Number.isFinite(time)&&time>this.now())
  return resets.length?Math.max(...resets)+15000:this.now()+CONTINUATION_RETRY_MS
 }
 async arm(chatId:string,policy:ContinuationPolicy){
  const chat=this.chat(chatId),anchor=chat?.messages.at(-1)
  if(!chat||chat.jobState!=='idle'||anchor?.role!=='assistant'||anchor.state!=='failed')throw Error('Choose a chat whose last task did not finish before setting a continuation.')
  if(chat.continuation?.status==='dispatching')throw Error('This continuation is already being prepared. Check its saved status first.')
  const agents=chat.workType==='individual'?[chat.agent]:['a','b'] as const
  if(agents.some(agent=>!chat.models[agent]?.provider||!chat.models[agent]?.modelName))throw Error('Choose the providers and models first.')
  const remaining=chat.workType==='continuous'?chat.maxTurns-this.completedTurns(chat):chat.maxTurns
  if(remaining<=0)throw Error('The conversation turn limit was reached. Set a new limit before continuing.')
  if(this.arming.has(chatId))throw Error('This continuation is already being saved.')
  const token=this.deps.id();this.arming.set(chatId,token)
  try{
  const scopeHash=await continuationScope(chat,anchor.id),nextAt=policy==='context'?this.now():policy==='reset'?await this.nextReset(chat):this.now()+CONTINUATION_RETRY_MS
  const current=this.chat(chatId)
  if(this.disposed||this.arming.get(chatId)!==token||!current||current.jobState!=='idle'||current.messages.at(-1)?.id!==anchor.id||await continuationScope(current,anchor.id)!==scopeHash)throw Error('This task changed while setting the continuation. Choose it again.')
  const plan:WorkspaceContinuation={id:this.deps.id(),anchorId:anchor.id,policy,status:'waiting',nextAt,scopeHash,attempts:0,remainingTurns:remaining,folderRequired:!!chat.folder}
  this.deps.dispatch({type:'continuation',chatId,plan})
  try{await this.deps.checkpoint(chatId)}catch(error){this.attention(chatId,plan,'The continuation could not be saved. It will not run automatically.');throw error}
  }finally{if(this.arming.get(chatId)===token)this.arming.delete(chatId);this.wake()}
 }
 async cancel(chatId:string){this.arming.delete(chatId);const chat=this.chat(chatId);if(chat?.continuation){this.deps.dispatch({type:'continuation',chatId,plan:undefined});await this.deps.checkpoint(chatId)}}
 /** Status recovery is separate from dispatch: an uncertain launch never becomes a timed replay. */
 async check(){
  if(this.disposed||this.checking)return
  this.checking=true
  try{
   for(const snapshot of Object.values(this.deps.state().chats)){
    let chat=this.chat(snapshot.id),plan=chat?.continuation
    if(!chat||!plan||this.arming.has(chat.id)||plan.status==='attention'||chat.jobState!=='idle')continue
    if(plan.status==='dispatching'){
     if(chat.jobId!==plan.attemptId){this.attention(chat.id,plan,'An automatic continuation was interrupted before its launch could be confirmed. Check the saved task before trying again.');continue}
     const last=chat.messages.at(-1)
     if(last?.state==='completed'||last?.state==='stopped'){this.patch(chat.id,plan,undefined);continue}
     if(last?.state!=='failed'||!['usage','billing'].includes(last.failure??'')||plan.policy==='context'){
      this.attention(chat.id,plan,'The continuation did not finish for a reason that waiting cannot resolve. Review its saved answer before continuing.');continue
     }
     const remaining=plan.remainingTurns-this.completedTurns(chat)
     if(remaining<=0){this.attention(chat.id,plan,'The continuous conversation reached its turn limit. Set a new limit before continuing.');continue}
     const nextAt=plan.policy==='reset'?await this.nextReset(chat):this.now()+CONTINUATION_RETRY_MS
     this.patch(chat.id,plan,{...plan,status:'waiting',anchorId:last.id,scopeHash:await continuationScope(chat,last.id),nextAt,remainingTurns:remaining,message:undefined})
     continue
    }
    if(plan.nextAt>this.now())continue
    const agents=chat.workType==='individual'?[chat.agent]:['a','b'] as const
    if(Object.values(this.deps.state().chats).some(other=>other.id!==chat!.id&&other.jobState!=='idle'&&(other.workType!=='individual'||agents.includes(other.agent))))continue
    try{
     await this.deps.prepare(chat.id,plan.folderRequired)
     chat=this.chat(chat.id)!
     if(this.disposed||chat.continuation?.id!==plan.id)continue
     if(await continuationScope(chat,plan.anchorId)!==plan.scopeHash){this.attention(chat.id,plan,'The conversation, agents, mode or folders changed. Choose Continue when again to approve the updated task.');continue}
     if(plan.attempts>=10000){this.attention(chat.id,plan,'Choose Continue when again to renew this long-running wait.');continue}
     const attemptId=this.deps.id(),claim={...plan,status:'dispatching' as const,attemptId,attempts:plan.attempts+1}
     this.patch(chat.id,plan,claim)
     await this.deps.checkpoint(chat.id)
     const latest=this.chat(chat.id),pending=latest?.continuation
     if(this.disposed||!latest||pending?.id!==plan.id||pending.status!=='dispatching'||pending.attemptId!==attemptId)continue
     if(await continuationScope(latest,plan.anchorId)!==plan.scopeHash){this.attention(chat.id,plan,'This task changed before launch. Choose Continue when again to approve it.');continue}
     await this.deps.resume({chatId:chat.id,parentId:plan.anchorId,id:attemptId,compact:plan.policy==='context',maxTurns:plan.remainingTurns})
    }catch(error){this.attention(chat.id,plan,error instanceof Error?error.message:'The saved task could not be continued.')}
   }
  }catch(error){
   if(!this.disposed)for(const chat of Object.values(this.deps.state().chats))if(chat.continuation&&chat.jobState==='idle')this.attention(chat.id,chat.continuation,error instanceof Error?error.message:'The continuation could not be checked. No additional task was started.')
  }finally{
   this.checking=false
   if(!this.disposed){if(this.timer)clearTimeout(this.timer);this.timer=setTimeout(()=>void this.check(),15000)}
  }
 }
 dispose(){this.disposed=true;this.unsubscribe();if(this.timer)clearTimeout(this.timer)}
}
