import {expect,it,vi} from 'vitest'
import os from 'node:os'
import path from 'node:path'
import {HadronAnimationHost} from '../../electron/hadronAnimationHost'
import {blankWorkspaceChat} from '../../src/features/collaboration/unifiedWorkspace'
import {fixtureAnimationReply} from '../../../../shared/__fixtures__/hadronAnimation'

function fixture(){
 const chat=blankWorkspaceChat('project','chat')
 chat.messages=[{id:'question',parentId:null,role:'user',text:'Animate a ball',state:'completed'},{id:'answer',parentId:'question',role:'assistant',text:fixtureAnimationReply,state:'completed'}]
 const worker=vi.fn(async()=>{}),host=new HadronAnimationHost({runtime:path.join(os.tmpdir(),'hadron-animation-not-installed-fixture'),dataRoot:path.join(os.tmpdir(),'hadron-animation-data-not-used'),executable:process.execPath,load:(owner,id)=>owner==='owner'&&id==='chat'?{chat}:null,worker})
 return {chat,worker,host,locator:{chatId:'chat',messageId:'answer',index:0}}
}
it('refuses another account, unsaved/running answers and user-supplied recipes before starting a worker',async()=>{
 const f=fixture()
 await expect(f.host.request('other',f.locator,'prepare')).rejects.toThrow('still being saved')
 await expect(f.host.request('owner',{...f.locator,messageId:'question'},'prepare')).rejects.toThrow('still being saved')
 f.chat.messages[1].state='running'
 await expect(f.host.request('owner',f.locator,'prepare')).rejects.toThrow('still being saved')
 expect(f.worker).not.toHaveBeenCalled()
})
it('preserves a saved recipe and explains an unavailable runtime instead of launching or pretending to export',async()=>{
 const f=fixture(),original=structuredClone(f.chat)
 await expect(f.host.request('owner',f.locator,'render')).rejects.toThrow('not installed')
 expect(f.worker).not.toHaveBeenCalled();expect(f.chat).toEqual(original)
})
it('rejects unsupported scene capabilities and invalid indexes before launching',async()=>{
 const f=fixture();f.chat.messages[1].text=fixtureAnimationReply.replace('"kind":"circle"','"kind":"script"')
 await expect(f.host.request('owner',f.locator,'prepare')).rejects.toThrow('no usable animation')
 await expect(f.host.request('owner',{...f.locator,index:4},'prepare')).rejects.toThrow('Choose a saved animation')
 expect(f.worker).not.toHaveBeenCalled()
})
