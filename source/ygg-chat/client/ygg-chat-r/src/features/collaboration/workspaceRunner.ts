import {workspaceMessagePath,type UnifiedWorkspaceAction,type UnifiedWorkspaceState,type WorkspaceChat,type WorkspaceMessage} from './unifiedWorkspace'
import {composeSharedContext,withSharedInstructions} from './attachmentContext'
import {WORKSPACE_VISUAL_INSTRUCTION} from './workspaceVisuals'
import {animationBlocks,WORKSPACE_ANIMATION_INSTRUCTION,ANIMATION_DOCUMENT_NAME,ANIMATION_SKILLS_DOCUMENT_NAME,ANIMATION_CHECK_PREFIX,animationSkillsText} from '../../../../../shared/hadronAnimation'
import {isHostedChatProvider} from '../../../../../shared/hadronProviders'
import {HADRON_DOCUMENT_MAX_COUNT} from '../../../../../shared/hadronDocuments'
import {parseHadronImages,type HadronImage} from '../../../../../shared/hadronImages'
import {continuationFailure} from '../../../../../shared/workspaceContinuation'

const animationFollowUp=/^(?:please\s+)?(?:continue|finish|resume|carry on|try again|go ahead|keep going)\b/i

/** Names of large documents listed in a saved shared context (see composeSharedContext). */
export function largeDocumentNames(context:string):string[]{
 try{const files=JSON.parse(context)?.files;return Array.isArray(files)?files.filter((file:any)=>typeof file?.name==='string'&&typeof file.kind==='string'&&file.kind.startsWith('Large document')).map((file:any)=>file.name):[]}
 catch{return []}
}
export interface WorkspaceRunRequest {
 id:string;chatId:string;projectId:string;nativeWorkspaceId?:string;workType:WorkspaceChat['workType'];permission:WorkspaceChat['permission'];agent:WorkspaceChat['agent'];
 models:WorkspaceChat['models'];maxTurns:number;debateLevel?:WorkspaceChat['debateLevel'];folder:WorkspaceChat['folder'];
 question:WorkspaceMessage;answerId:string;path:WorkspaceMessage[];
 images?:HadronImage[];
 /** Large attached documents for the agents' document tools. */
 documents?:import('../../../../../shared/hadronDocuments').HadronDocument[];
 /** Rebuild a bounded handover rather than continuing a failed provider-native context. */
 continuation?:{compact:boolean};
}
export interface WorkspaceRunEvent {
 text:string;state:'running'|'completed'|'failed'|'stopped'|'unknown';error?:string;origin?:WorkspaceMessage['origin'];
 nativeJob?:WorkspaceChat['nativeJob'];activity?:WorkspaceMessage['activity'];
 replies?:Array<Pick<WorkspaceMessage,'id'|'text'|'state'|'agent'|'origin'|'provider'|'modelName'|'activity'>>;
}
export interface WorkspaceRunHandle {start():Promise<void>;stop():Promise<void>;recover():Promise<void>;dispose():void}
export interface WorkspaceRunTransport {
 /** Constructor is local only. start() is the sole provider dispatch point. */
 create(request:WorkspaceRunRequest,changed:(event:WorkspaceRunEvent)=>void):WorkspaceRunHandle;
}

/** Keeps jobs attached to their chat while the user switches agents, branches or views. */
export class WorkspaceRunner {
 private runs=new Map<string,{request:WorkspaceRunRequest;handle:WorkspaceRunHandle;ended:boolean}>()
 private disposed=false
 constructor(private readonly deps:{
  getState():UnifiedWorkspaceState;dispatch(action:UnifiedWorkspaceAction):void;
  transport:WorkspaceRunTransport;id():string;error(chatId:string,error:string|null):void;
 }){}
 /** followUp: a Hadron-authored message beneath a saved answer (e.g. an animation self-check). It never touches the draft or attachments. */
 async send(branch?:{chatId:string;messageId:string;text:string},followUp?:{chatId:string;parentId:string;text:string;images:HadronImage[]},resume?:{chatId:string;parentId:string;id:string;compact:boolean;maxTurns:number}):Promise<void>{
  if(this.disposed)throw Error('Workspace is closed')
  const state=this.deps.getState(),chat=state.chats[branch?.chatId??followUp?.chatId??resume?.chatId??state.activeChatId]
  const draftPictures=!branch&&!followUp&&!resume?chat?.attachments?.flatMap(file=>file.image?[file.image]:[])??[]:[]
  const draft=chat?.draft.trim()?chat.draft:draftPictures.length?'Please describe the attached picture'+(draftPictures.length===1?'.':'s.'):chat?.draft
  const text=branch?.text??followUp?.text??(resume?'Continue the unfinished task from the saved work above. Check existing files and operation receipts first; preserve completed work and continue only what remains. Do not repeat completed operations just to recreate their output. '+(resume.compact?'Use this fresh, shorter handover because the earlier request reached its context limit.':'The user authorised this continuation after waiting for provider credits or limits.') :draft)
  if(resume&&!chat?.messages.some(message=>message.id===resume.parentId&&message.role==='assistant'&&message.state==='failed'))throw Error('The unfinished answer is no longer available')
  if(followUp&&!chat?.messages.some(message=>message.id===followUp.parentId&&message.role==='assistant'&&message.state==='completed'))throw Error('The answer to check is no longer available')
  if(!chat||!text?.trim())throw Error('Write a message first')
  const source=branch?chat.messages.find(message=>message.id===branch.messageId):undefined
  if(branch&&!source)throw Error('The branch source is no longer available')
  if(chat.jobState!=='idle'||this.runs.get(chat.id)&&!this.runs.get(chat.id)!.ended)throw Error('This chat still has work in progress')
  const agents=chat.workType==='individual'?[chat.agent]:['a','b'] as const
  if(agents.some(agent=>!chat.models[agent]?.provider||!chat.models[agent]?.modelName))throw Error('Choose an agent provider and model in the pop-up')
  const hostedText=agents.some(agent=>isHostedChatProvider(chat.models[agent]?.provider))
  if(hostedText&&(chat.workType!=='individual'||chat.permission!=='chat'||followUp))throw Error('Choose an individual Chat to use this provider')
  if(hostedText&&draftPictures.length)throw Error('Choose ChatGPT or Claude to send the attached pictures.')
  if(Object.values(state.chats).some(other=>other.id!==chat.id&&other.jobState!=='idle'&&(other.workType!=='individual'||chat.workType!=='individual'||other.agent===chat.agent)))throw Error('One of these agents already has work in progress')
  // Large documents belong to the chat, so branches and follow-ups keep them; pictures and short files stay with their own message.
  const searchable=hostedText?[]:(chat.attachments??[]).filter(file=>file.searchable)
  const parentId=source?(source.role==='user'?source.parentId:source.id):followUp?followUp.parentId:resume?resume.parentId:chat.selectedId
  const path=workspaceMessagePath({...chat,selectedId:parentId})
  const currentAnimation=hostedText?undefined:path.flatMap(message=>message.role==='assistant'&&message.state==='completed'&&!isHostedChatProvider(message.provider)?animationBlocks(message.text):[]).at(-1)
  const baseContext=hostedText?'':source?.role==='user'&&source.context?source.context:composeSharedContext([chat.instructions??'',WORKSPACE_VISUAL_INSTRUCTION].filter(Boolean).join('\n\n'),branch||followUp||resume?searchable:chat.attachments??[])
  // Older vague follow-ups could omit the guide. Resolve those through the
  // selected branch until a message identifies the task being continued.
  const previousTask=animationFollowUp.test(text.trim())?path.findLast(message=>message.role==='user'&&!message.text.startsWith(ANIMATION_CHECK_PREFIX)&&
   (message.context?.includes(WORKSPACE_ANIMATION_INSTRUCTION)||!animationFollowUp.test(message.text.trim()))):undefined
  const continuingAnimation=previousTask?.context?.includes(WORKSPACE_ANIMATION_INSTRUCTION)
  const wantsAnimation=!hostedText&&(!!currentAnimation||continuingAnimation||/\b(?:animat\w*|video|mp4|clip|motion|3d|2d|walk\w*|bounc\w*|rotat\w*|spinn\w*|camera|orbit\w*)\b/i.test(text))
  const context=wantsAnimation?withSharedInstructions(baseContext,WORKSPACE_ANIMATION_INSTRUCTION,WORKSPACE_ANIMATION_INSTRUCTION):baseContext
  // An alternative question is a sibling of the original, not a repeated follow-up beneath it.
  const id=resume?.id??this.deps.id(),answerId=this.deps.id(),question:WorkspaceMessage={id:this.deps.id(),parentId,role:'user',text,state:'completed',...(context?{context}:{})}
  // A reused question sends exactly the large documents its saved context names, so the agent is never told about a document it cannot read.
  const documents=hostedText?[]:(source?.role==='user'&&source.context?largeDocumentNames(source.context).map(name=>{
   const file=searchable.find(item=>item.name===name)
   if(!file)throw Error(`Attach "${name}" again to use it on this branch. It is no longer attached to this chat.`)
   return file
  }):searchable).map(file=>({name:file.name,text:file.text}))
  if(currentAnimation){
   if(documents.some(document=>document.name===ANIMATION_DOCUMENT_NAME))throw Error(`Rename the attachment "${ANIMATION_DOCUMENT_NAME}"; that name is reserved for the saved animation.`)
   // Line-addressable JSON lets document_read page through larger scenes.
   documents.push({name:ANIMATION_DOCUMENT_NAME,text:JSON.stringify(currentAnimation.scene,null,2)})
  }
  if(wantsAnimation){
   if(documents.some(document=>document.name===ANIMATION_SKILLS_DOCUMENT_NAME&&document.text!==animationSkillsText()))throw Error(`Rename the attachment "${ANIMATION_SKILLS_DOCUMENT_NAME}"; that name is reserved for Hadron's animation skills.`)
   // The skill library is optional: the user's own documents and the current scene keep the limited document slots.
   if(documents.length<HADRON_DOCUMENT_MAX_COUNT&&!documents.some(document=>document.name===ANIMATION_SKILLS_DOCUMENT_NAME))documents.splice(currentAnimation?documents.length-1:documents.length,0,{name:ANIMATION_SKILLS_DOCUMENT_NAME,text:animationSkillsText()})
  }
  const attached=hostedText?[]:parseHadronImages(followUp?followUp.images:branch&&source?.role==='user'?source.images:draftPictures)
  if(attached.length)question.images=attached
  // A Hadron animation-check picture belongs to its own check only; earlier ones would mislead later requests and use up the picture limit.
  const images=hostedText?[]:parseHadronImages([...new Map([...path.flatMap(message=>message.role==='user'&&message.text.startsWith(ANIMATION_CHECK_PREFIX)?[]:message.images??[]),...attached].map(image=>[image.id,image])).values()])
  const request:WorkspaceRunRequest=structuredClone({id,chatId:chat.id,projectId:state.projectId,nativeWorkspaceId:chat.nativeWorkspaceId,workType:chat.workType,permission:chat.folder?chat.permission:'chat',agent:chat.agent,models:chat.models,maxTurns:resume?.maxTurns??chat.maxTurns,debateLevel:chat.debateLevel,folder:hostedText?undefined:chat.folder,question,answerId,path,...(resume?{continuation:{compact:resume.compact}}:{}),...(images.length?{images}:{}),...(documents.length?{documents}:{})})
  // Build and validate locally before clearing the user's draft or showing an admitted task.
  let record:{request:WorkspaceRunRequest;handle:WorkspaceRunHandle;ended:boolean}|undefined
  const buffered:WorkspaceRunEvent[]=[]
  const changed=(event:WorkspaceRunEvent)=>{
   if(!record){buffered.push(event);return}
   if(this.disposed||this.runs.get(chat.id)!==record||record.ended)return
   const ended=['completed','failed','stopped'].includes(event.state)
   if(event.nativeJob){
    this.deps.dispatch({type:'native-job',chatId:chat.id,job:event.nativeJob})
    if(event.nativeJob.kind==='independent')this.deps.dispatch({type:'message',chatId:chat.id,message:{...question,origin:{kind:'independent',id:event.nativeJob.id,nodeId:'task'}}})
   }
   if(event.replies?.length){
    let parentId=question.id
    for(const [index,reply] of event.replies.entries()){
     const id=index===0?answerId:reply.id
     const state=index===event.replies.length-1&&ended&&(event.state==='failed'||event.state==='stopped')?event.state:reply.state
     this.deps.dispatch({type:'message',chatId:chat.id,message:{...reply,id,parentId,role:'assistant',state,...(state==='failed'?{failure:continuationFailure(event.error)}:{})}})
     parentId=id
    }
   }else if(event.state!=='unknown')this.deps.dispatch({type:'message',chatId:chat.id,message:{id:answerId,parentId:question.id,role:'assistant',agent:chat.workType==='individual'?chat.agent:'both',text:workspaceRunFailureText(event.text,event.state,event.error),state:event.state,origin:event.origin,activity:event.activity,
    ...(chat.models[chat.agent]??{}),...(event.state==='failed'?{failure:continuationFailure(event.error)}:{})}})
   this.deps.dispatch({type:'job',chatId:chat.id,id, state:ended?'idle':event.state==='unknown'?'unknown':'running'})
   this.deps.error(chat.id,event.error??null)
   record.ended=ended
  }
  const handle=this.deps.transport.create(request,changed)
  record={request,handle,ended:false}
  this.runs.get(chat.id)?.handle.dispose();this.runs.set(chat.id,record)
  this.deps.dispatch({type:'message',chatId:chat.id,message:question})
  this.deps.dispatch({type:'message',chatId:chat.id,message:{id:answerId,parentId:question.id,role:'assistant',agent:chat.workType==='individual'?chat.agent:'both',text:'',state:'running'}})
  this.deps.dispatch({type:'select-message',chatId:chat.id,id:answerId})
  this.deps.dispatch({type:'follow-updates',chatId:chat.id,value:true})
  this.deps.dispatch({type:'job',chatId:chat.id,id,state:'running'})
  // Large documents stay attached for follow-ups (remove them from the attachment list); pictures and short files are used once.
  if(!branch&&!followUp&&!resume){this.deps.dispatch({type:'draft',chatId:chat.id,text:''});if(!hostedText)this.deps.dispatch({type:'attachments',chatId:chat.id,files:(chat.attachments??[]).filter(file=>file.searchable)})}
  this.deps.error(chat.id,null)
  for(const event of buffered)changed(event)
  try{await handle.start()}
  catch{
   // A lost admission response is not proof that work did not start. Only status recovery may unblock it.
   if(!this.disposed&&!record.ended&&this.runs.get(chat.id)===record){
    this.deps.dispatch({type:'job',chatId:chat.id,id,state:'unknown'})
    this.deps.error(chat.id,'The task could not be confirmed. Hadron will check its saved status; it will not send it twice.')
    try{await handle.recover()}catch{ /* Keep unconfirmed work visible and fenced. */ }
   }
  }
 }
 async stop(chatId:string):Promise<void>{
  const run=this.runs.get(chatId);if(!run||run.ended||this.disposed)return
  this.deps.dispatch({type:'job',chatId,id:run.request.id,state:'stopping'})
  try{await run.handle.stop()}catch{this.deps.error(chatId,'Stop could not be confirmed. Checking the existing task.');try{await run.handle.recover()}catch{ /* Retain task identity. */ }}
 }
 async recover(chatId:string):Promise<void>{await this.runs.get(chatId)?.handle.recover()}
 /** Ephemeral launch provenance: recovered/archive job IDs never enter this map. */
 startedHere(chatId:string,id:string){return !this.disposed&&this.runs.get(chatId)?.request.id===id}
 /** Unmounting the viewer never stops work or starts an additional request. */
 dispose(){this.disposed=true;for(const run of this.runs.values())run.handle.dispose();this.runs.clear()}
}

/** Keep a failed request's explanation in saved history when the provider returned no answer. */
export function workspaceRunFailureText(text:string,state:string,error?:string|null):string{
 return text.trim()||state!=='failed'?text:'Not finished — '+(error?.trim().slice(0,4000)||'The provider did not return an answer. Your question is saved.')
}
