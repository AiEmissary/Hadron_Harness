import React from 'react'
import {createRoot} from 'react-dom/client'
import {UnifiedWorkspace} from '../../src/components/UnifiedWorkspace/UnifiedWorkspace'
import {WorkspaceSession} from '../../src/features/collaboration/workspaceSession'
import {WORKSPACE_ANIMATION_INSTRUCTION,ANIMATION_DOCUMENT_NAME} from '../../../../shared/hadronAnimation'
import {diagram,firstEdit,secondEdit,spatial} from '../../scripts/animation/examples/scenes.mjs'
import {editScene} from '../../scripts/animation/lib/scene.mjs'

const testWindow=window as any,api=testWindow.electronAPI
// Earlier steps keep their request order; the self-check step turns automatic checks on explicitly.
localStorage.setItem('hadron-animation-auto-check','off')
let revision=0,requests:any[]=[]
const scene1=diagram,scene2=editScene(scene1,firstEdit),scene3=editScene(scene2,secondEdit)
const text=(scene:any)=>`Here is your animation.\n\n\`\`\`hadron-animation\n${JSON.stringify(scene)}\n\`\`\``
const session=new WorkspaceSession('animation-test-project','animation-test-chat',{create(request,changed){
 requests.push(request)
 return {async start(){
  if(!request.question.context?.includes(WORKSPACE_ANIMATION_INSTRUCTION)&&!request.question.text.includes('hello'))throw Error('Missing animation instruction')
  if(requests.length>1&&!request.question.text.includes('hello')&&!request.documents?.some(item=>item.name===ANIMATION_DOCUMENT_NAME))throw Error('Missing editable current scene')
  if(request.question.text.startsWith('Hadron animation check')){changed({text:'The rendered frames look right.',state:'completed'});return}
  const scene=[scene1,scene2,scene3,spatial][Math.min(revision++,3)]
  changed({text:request.question.text.includes('hello')?'Hello. How can I help?':text(scene),state:'completed'})
 },async stop(){},async recover(){},dispose(){}}
}})
testWindow.animationFixture={requests,session,scene1,scene2,scene3,invalidReply:text(scene1).replace('"kind":"text"','"kind":"script"')}
session.dispatch({type:'configure',chatId:'animation-test-chat',models:{a:{provider:'openaichatgpt',modelName:'model-a'},b:{provider:'claudecode',modelName:'model-b'}}})
session.subscribe(()=>{const chat=session.getSnapshot().state.chats[session.getSnapshot().state.activeChatId];void api.fixtureCheckpoint(chat)})
const initial=session.getSnapshot().state.chats['animation-test-chat'];void api.fixtureCheckpoint(initial)
createRoot(document.getElementById('root')!).render(<UnifiedWorkspace session={session} providers={['openaichatgpt','claudecode'].map((provider,index)=>({provider,connected:true,label:provider,models:[{id:index?'model-b':'model-a',label:index?'Claude':'ChatGPT'}]})) as any} help={<span>How to use Hadron</span>} attachFiles={async()=>{}} chooseFolder={async()=>null} messageAction={()=>{}}/>);
