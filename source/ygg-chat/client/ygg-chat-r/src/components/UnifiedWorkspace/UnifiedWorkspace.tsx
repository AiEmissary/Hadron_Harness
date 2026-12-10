import {useSyncExternalStore,type ReactNode} from 'react'
import type {ParticipantOption} from '../../features/collaboration/setup'
import type {WorkspaceChat} from '../../features/collaboration/unifiedWorkspace'
import type {WorkspaceSession} from '../../features/collaboration/workspaceSession'
import {UnifiedChatSurface,type MessageAction,type MessageExcerpts} from './UnifiedChatSurface'
import {isHostedChatProvider} from '../../../../../shared/hadronProviders'

export interface UnifiedWorkspaceProps {
 session:WorkspaceSession;disabled?:boolean;providers:ReadonlyArray<ParticipantOption>;help:ReactNode;connections?:ReactNode;reasoningControl?:ReactNode;
 attachFiles(chat:WorkspaceChat):Promise<void>;chooseFolder(chat:WorkspaceChat,mode?:'add'|'replace'):Promise<WorkspaceChat['folder']|null>;
 pastePictures(chat:WorkspaceChat,files:File[]):Promise<void>;
 removeFolder?(chat:WorkspaceChat,index?:number):Promise<WorkspaceChat['folder']|null>;
 messageAction(chat:WorkspaceChat,action:MessageAction,ids:string[],excerpts?:MessageExcerpts):void;
}
/** All modes share this component. Folder picking never changes the chosen Chat/Agent permission. */
export function UnifiedWorkspace(props:UnifiedWorkspaceProps){
 const {session}=props,snapshot=useSyncExternalStore(session.subscribe,session.getSnapshot),state=snapshot.state,chat=state.chats[state.activeChatId]
 const safely=(work:()=>void)=>{try{work()}catch(error){session.error(chat.id,error instanceof Error?error.message:'This action could not be completed.')}}
 const folder=async(mode:'add'|'replace'='add')=>{
  const id=chat.id
  try{
   const selected=await props.chooseFolder(chat,mode)
   if(selected)session.dispatch({type:'folder',chatId:id,folder:selected})
  }catch(error){session.error(id,error instanceof Error?error.message:'The folder could not be attached.')}
 }
 const removeFolder=async(index?:number)=>{
  if(!props.removeFolder)return
  const id=chat.id
  try{const selected=await props.removeFolder(chat,index);session.dispatch({type:'folder',chatId:id,folder:selected??undefined})}
  catch(error){session.error(id,error instanceof Error?error.message:'The folder could not be removed.')}
 }
 const files=async()=>{try{await props.attachFiles(chat)}catch(error){session.error(chat.id,error instanceof Error?error.message:'Files could not be attached.')}}
 const agents=chat.workType==='individual'?[chat.agent]:['a','b'] as const
 const hostedText=agents.some(agent=>isHostedChatProvider(chat.models[agent]?.provider))
 const hasPictures=chat.attachments?.some(file=>file.image)
 const pastePictures=async(files:File[])=>{
  try{
   if(hostedText)throw Error('Choose ChatGPT or Claude to paste pictures into this chat.')
   await props.pastePictures(chat,files)
   if(session.getSnapshot().errors[chat.id]===snapshot.errors[chat.id])session.error(chat.id,null)
  }catch(error){session.error(chat.id,error instanceof Error?error.message:'The pasted picture could not be attached.')}
 }
 const canBranch=!props.disabled&&chat.jobState==='idle'&&agents.every(agent=>{
  const model=chat.models[agent],provider=props.providers.find(item=>item.provider===model?.provider)
  const allowed=!isHostedChatProvider(model?.provider)||(chat.workType==='individual'&&chat.permission==='chat')
  return allowed&&provider?.connected&&provider.models.some(item=>item.id===model?.modelName)
 })
 return <UnifiedChatSurface chat={chat} providers={props.providers} help={props.help} connections={props.connections} reasoningControl={props.reasoningControl}
  error={snapshot.errors[chat.id]??(hostedText&&hasPictures?'Choose ChatGPT or Claude to send the attached pictures.':undefined)} canSend={canBranch&&(!!chat.draft.trim()||!!hasPictures)&&!(hostedText&&hasPictures)} canBranch={canBranch} onBranch={(messageId,text)=>session.branch(chat.id,messageId,text)} onCheckAnimation={canBranch?(messageId,text,image)=>session.checkAnimation(chat.id,messageId,text,image):undefined} selectedIds={snapshot.selections[chat.id]}
  onDraft={text=>session.dispatch({type:'draft',chatId:chat.id,text})} onSend={()=>void session.send()} onStop={()=>void session.stop(chat.id)}
  onConfigure={next=>{void session.cancelContinuation(chat.id).then(cancelled=>{if(cancelled)safely(()=>session.dispatch({type:'configure',chatId:chat.id,...next}))})}}
  onContinueWhen={policy=>session.continueWhen(chat.id,policy)} onCancelContinuation={()=>session.cancelContinuation(chat.id)}
  onFile={()=>void files()} onPastePictures={files=>void pastePictures(files)} onFolder={mode=>void folder(mode)} onRemoveFolder={index=>void removeFolder(index)}
  onLatest={id=>{const last=id?chat.messages.find(message=>message.id===id):chat.messages.at(-1);if(last)session.dispatch({type:'select-message',chatId:chat.id,id:last.id});session.dispatch({type:'follow-updates',chatId:chat.id,value:true})}}
  onRemoveFile={props.disabled?undefined:id=>session.dispatch({type:'attachments',chatId:chat.id,files:(session.getSnapshot().state.chats[chat.id]?.attachments??[]).filter(file=>file.id!==id)})}
  onSelect={(id,multiple)=>safely(()=>session.select(id,multiple))} onSelection={ids=>safely(()=>session.selection(chat.id,ids))}
  onMessageAction={(action,ids,excerpts)=>props.messageAction(chat,action,ids,excerpts)}
  onScroll={(top,following)=>session.dispatch({type:'scroll',chatId:chat.id,top,following})}/>
}
