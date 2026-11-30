import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {WorkspaceContinuations,continuationScope} from './workspaceContinuation'
import {initialUnifiedWorkspace,unifiedWorkspaceReducer as reduce,type WorkspaceChat} from './unifiedWorkspace'
import {CONTINUATION_RETRY_MS,cleanContinuation,continuationFailure} from '../../../../../shared/workspaceContinuation'
const schedulers:WorkspaceContinuations[]=[]
beforeEach(()=>vi.useFakeTimers())
afterEach(()=>{schedulers.splice(0).forEach(s=>s.dispose());vi.useRealTimers()})
function fixture(mode:WorkspaceChat['workType']='individual'){
 let state=initialUnifiedWorkspace('project','chat'),now=1_800_000_000_000,serial=0
 const chat=state.chats.chat
 Object.assign(chat,{workType:mode,models:{a:{provider:'openaichatgpt',modelName:'a'},b:{provider:'claudecode',modelName:'b'}},draft:'Keep my unsent question.',attachments:[{id:'draft-file',name:'Unsent.txt',text:'Do not transmit this.'}]})
 chat.messages=[{id:'q',parentId:null,role:'user',state:'completed',text:'Build the approved calculator.'},{id:'a',parentId:'q',role:'assistant',agent:'a',state:'failed',text:'Saved file created; provider allowance reached.',failure:'usage'}]
 chat.selectedId='a'
 const listeners=new Set<()=>void>(),dispatch=(action:any)=>{state=reduce(state,action);listeners.forEach(listener=>listener())}
 const checkpoint=vi.fn(async(_id:string)=>{}),prepare=vi.fn(async(_id:string,_folder:boolean)=>{}),allowance=vi.fn(async(_provider:string):Promise<any>=>null)
 const resume=vi.fn(async(input:any)=>{expect(state.chats.chat.continuation).toMatchObject({status:'dispatching',attemptId:input.id});expect(checkpoint).toHaveBeenCalled();dispatch({type:'job',chatId:'chat',id:input.id,state:'running'});dispatch({type:'native-job',chatId:'chat',job:{kind:mode==='continuous'?'continuous':mode==='together'?'shared':'independent',id:input.id}})})
 const deps={state:()=>state,dispatch,subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>{listeners.delete(listener)}},checkpoint,prepare,allowance,resume,id:()=>`id-${++serial}`,now:()=>now}
 const make=()=>{const scheduler=new WorkspaceContinuations(deps);schedulers.push(scheduler);return scheduler},scheduler=make()
 return {scheduler,make,deps,chat:()=>state.chats.chat,advance:(ms:number)=>{now+=ms},dispatch,finish:(failure?:'usage'|'billing'|'context'|'unknown'|'stopped')=>{
  const chat=state.chats.chat,parent=chat.messages.at(-1)!.id,id=`answer-${++serial}`
  dispatch({type:'message',chatId:'chat',message:{id,parentId:parent,role:'assistant',state:failure==='stopped'?'stopped':failure?'failed':'completed',text:failure?'Provider attempt failed.':'Work complete.',...(failure&&failure!=='unknown'&&failure!=='stopped'?{failure}:{})}})
  dispatch({type:'job',chatId:'chat',id:chat.jobId,state:'idle'})
 }}
}
it.each(['individual','together','continuous'] as const)('waits 30 minutes and dispatches once in %s mode, preserving the draft',async mode=>{
 const f=fixture(mode);await f.scheduler.arm('chat','retry');await f.scheduler.check();expect(f.deps.resume).not.toHaveBeenCalled()
 f.advance(CONTINUATION_RETRY_MS);await f.scheduler.check();await f.scheduler.check()
 expect(f.deps.resume).toHaveBeenCalledTimes(1);expect(f.deps.resume).toHaveBeenCalledWith(expect.objectContaining({parentId:'a',compact:false,maxTurns:20}))
 expect(f.chat().draft).toBe('Keep my unsent question.');expect(f.chat().attachments?.[0].text).toBe('Do not transmit this.')
 f.finish();await f.scheduler.check();expect(f.chat().continuation).toBeUndefined()
})
it('waits for both reported blocking windows, falling back to 30 minutes when none is known',async()=>{
 const f=fixture('together'),now=f.deps.now()
 f.deps.allowance.mockImplementation(async provider=>({windows:[{remainingPercent:0,resetsAt:new Date(now+(provider==='claudecode'?7200000:3600000)).toISOString()}]}))
 await f.scheduler.arm('chat','reset');expect(f.chat().continuation?.nextAt).toBe(now+7200000+15000)
 f.scheduler.cancel('chat');f.deps.allowance.mockResolvedValue(null);await f.scheduler.arm('chat','reset');expect(f.chat().continuation?.nextAt).toBe(now+CONTINUATION_RETRY_MS)
})
it('requeues explicit credit/usage rejections, but stops for an unrelated failure or manual Stop',async()=>{
 const f=fixture();await f.scheduler.arm('chat','retry');f.advance(CONTINUATION_RETRY_MS);await f.scheduler.check();f.finish('billing');await f.scheduler.check()
 expect(f.chat().continuation).toMatchObject({status:'waiting',attempts:1});expect(f.deps.resume).toHaveBeenCalledTimes(1)
 f.advance(CONTINUATION_RETRY_MS);await f.scheduler.check();f.finish('unknown');await f.scheduler.check();expect(f.chat().continuation?.status).toBe('attention')
 await f.scheduler.arm('chat','retry');f.advance(CONTINUATION_RETRY_MS);await f.scheduler.check();f.finish('stopped');await f.scheduler.check();expect(f.chat().continuation).toBeUndefined()
})
it('tries a shorter context immediately once, and does not wait-loop when context is still too large',async()=>{
 const f=fixture();await f.scheduler.arm('chat','context');await f.scheduler.check();expect(f.deps.resume).toHaveBeenCalledWith(expect.objectContaining({compact:true}))
 f.finish('context');await f.scheduler.check();expect(f.chat().continuation?.status).toBe('attention');f.advance(86400000);await f.scheduler.check();expect(f.deps.resume).toHaveBeenCalledTimes(1)
})
it('retains a scheduled wait across reopening, while an unconfirmed claim is never replayed',async()=>{
 const f=fixture();await f.scheduler.arm('chat','retry');f.scheduler.dispose();f.advance(CONTINUATION_RETRY_MS);const restored=f.make();await restored.check();expect(f.deps.resume).toHaveBeenCalledTimes(1)
 f.deps.dispatch({type:'job',chatId:'chat',id:f.chat().jobId,state:'idle'});f.chat().jobId='different-job';await restored.check();expect(f.chat().continuation?.status).toBe('attention');expect(f.deps.resume).toHaveBeenCalledTimes(1)
})
it('requires unchanged agents, branch and folder authority, while browsing or drafting does not change consent',async()=>{
 const f=fixture();await f.scheduler.arm('chat','retry');const scope=f.chat().continuation!.scopeHash
 f.dispatch({type:'draft',chatId:'chat',text:'A new unsent draft'});f.dispatch({type:'select-message',chatId:'chat',id:'q'});expect(await continuationScope(f.chat(),'a')).toBe(scope)
 f.dispatch({type:'configure',chatId:'chat',workType:'together'});f.advance(CONTINUATION_RETRY_MS);await f.scheduler.check();expect(f.deps.resume).not.toHaveBeenCalled();expect(f.chat().continuation?.status).toBe('attention')
})
it('does not send if checkpointing fails, a wait is cancelled, or its folder cannot be restored',async()=>{
 const f=fixture();f.deps.checkpoint.mockRejectedValueOnce(Error('Disk unavailable'));await expect(f.scheduler.arm('chat','context')).rejects.toThrow('Disk unavailable');await f.scheduler.check();expect(f.deps.resume).not.toHaveBeenCalled()
 await f.scheduler.arm('chat','retry');f.scheduler.cancel('chat');f.advance(CONTINUATION_RETRY_MS);await f.scheduler.check();expect(f.deps.resume).not.toHaveBeenCalled()
 f.chat().folder={id:'grant',label:'Approved folder'};await f.scheduler.arm('chat','retry');f.deps.prepare.mockRejectedValueOnce(Error('Folder unavailable'));f.advance(CONTINUATION_RETRY_MS);await f.scheduler.check();expect(f.chat().continuation?.message).toContain('Folder unavailable');expect(f.deps.resume).not.toHaveBeenCalled()
})
it('keeps the continuous turn cap across automatic attempts',async()=>{
 const f=fixture('continuous');f.chat().maxTurns=3;f.chat().nativeJob={kind:'continuous',id:'old'}
 f.chat().messages.unshift({id:'old',parentId:null,role:'assistant',state:'completed',text:'Earlier turn',origin:{kind:'continuous',id:'old',nodeId:'1'}})
 await f.scheduler.arm('chat','retry');expect(f.chat().continuation?.remainingTurns).toBe(2)
 f.advance(CONTINUATION_RETRY_MS);await f.scheduler.check();const job=f.chat().nativeJob!
 f.chat().messages.push({id:'complete-turn',parentId:f.chat().messages.at(-1)!.id,role:'assistant',state:'completed',text:'One more turn',origin:{kind:'continuous',id:job.id,nodeId:'2'}})
 f.finish('usage');await f.scheduler.check();expect(f.chat().continuation?.remainingTurns).toBe(1)
 f.advance(CONTINUATION_RETRY_MS);await f.scheduler.check();expect(f.deps.resume).toHaveBeenLastCalledWith(expect.objectContaining({maxTurns:1}))
})
it('only classifies explicit provider failures, and validates saved continuation metadata',()=>{
 expect(continuationFailure('rate_limit_exceeded')).toBe('usage');expect(continuationFailure('insufficient_quota: add credits')).toBe('billing');expect(continuationFailure('maximum context length exceeded')).toBe('context');expect(continuationFailure('connection interrupted')).toBeUndefined()
 expect(()=>cleanContinuation({policy:'run-any-code'})).toThrow('Invalid saved continuation')
})
it('waits for the initial durable save and honours cancellation during the launch checkpoint',async()=>{
 const f=fixture();let release!:()=>void
 f.deps.checkpoint.mockImplementationOnce(()=>new Promise<void>(resolve=>{release=resolve}))
 const arming=f.scheduler.arm('chat','context');await vi.waitFor(()=>expect(release).toBeTypeOf('function'))
 await f.scheduler.check();expect(f.deps.resume).not.toHaveBeenCalled()
 release();await arming
 let releaseLaunch!:()=>void
 f.deps.checkpoint.mockImplementationOnce(()=>new Promise<void>(resolve=>{releaseLaunch=resolve}))
 const checking=f.scheduler.check();await vi.waitFor(()=>expect(releaseLaunch).toBeTypeOf('function'))
 f.scheduler.cancel('chat');releaseLaunch();await checking
 expect(f.deps.resume).not.toHaveBeenCalled();expect(f.chat().continuation).toBeUndefined()
})
it('waits for another task using the required agent instead of starting a conflicting job',async()=>{
 const f=fixture('together');await f.scheduler.arm('chat','retry')
 f.deps.state().chats.other={...structuredClone(f.chat()),id:'other',continuation:undefined,workType:'individual',agent:'b',jobId:'other-run',jobState:'running'}
 f.advance(CONTINUATION_RETRY_MS);await f.scheduler.check();expect(f.deps.resume).not.toHaveBeenCalled()
 f.deps.state().chats.other.jobState='idle';await f.scheduler.check();expect(f.deps.resume).toHaveBeenCalledTimes(1)
})
