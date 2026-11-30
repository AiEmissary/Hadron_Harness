import React from 'react'
import {createRoot} from 'react-dom/client'
import {UnifiedWorkspace} from '../../src/components/UnifiedWorkspace/UnifiedWorkspace'
import {WorkspaceSession} from '../../src/features/collaboration/workspaceSession'
import {blankWorkspaceChat,type WorkspaceWorkType} from '../../src/features/collaboration/unifiedWorkspace'
const testWindow=window as any,requests:any[]=[],attempts=new Map<string,number>()
let clock=Date.now(),serial=0;Date.now=()=>clock
const models={a:{provider:'openaichatgpt' as const,modelName:'model-a'},b:{provider:'claudecode' as const,modelName:'model-b'}}
const session=new WorkspaceSession('continuation-fixture','empty',{create(request,changed){return{
 async start(){requests.push(request);const count=attempts.get(request.chatId)??0;attempts.set(request.chatId,count+1);changed({nativeJob:{kind:request.workType==='continuous'?'continuous':request.workType==='together'?'shared':'independent',id:request.id},text:'Saved work retained.',state:'running'});changed(count===0&&!request.continuation?.compact?{text:'Saved work retained; credits still unavailable.',state:'failed',error:'billing_error: insufficient credits'}:{text:'The remaining work is complete.',state:'completed'})},async stop(){},async recover(){},dispose(){}}}})
session.enableContinuations({checkpoint:()=>testWindow.electronAPI.fixtureSave(session.getSnapshot().state),prepare:async()=>{},allowance:async()=>null})
const open=(mode:WorkspaceWorkType,failure='usage')=>{
 const chat=blankWorkspaceChat('continuation-fixture',`chat-${++serial}`,'a',models);chat.workType=mode;chat.draft='Keep my unsent draft';chat.attachments=[{id:'unsent-file',name:'Unsent.txt',text:'Do not transmit'}]
 chat.messages=[{id:'q',parentId:null,role:'user',state:'completed',text:'Finish the approved example task.'},{id:'answer',parentId:'q',role:'assistant',state:'failed',failure:failure as any,text:'Provider limit reached after saving some work.'}];chat.selectedId='answer';session.open(chat)
}
testWindow.continuationFixture={session,requests,open,advance:(ms:number)=>{clock+=ms},tick:()=>testWindow.continuationFixture.session.continuations.check()}
open('individual')
createRoot(document.getElementById('root')!).render(<UnifiedWorkspace session={session} providers={Object.entries(models).map(([slot,model])=>({provider:model.provider,connected:true,label:slot==='a'?'ChatGPT':'Claude',models:[{id:model.modelName,label:model.modelName}]})) as any} help={<span>How to use Hadron</span>} attachFiles={async()=>{}} chooseFolder={async()=>null} messageAction={()=>{}}/>);
