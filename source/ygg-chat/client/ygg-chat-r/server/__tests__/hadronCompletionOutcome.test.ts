import {expect,it,vi} from 'vitest'
import {runHadronToolConversation,admitHadronToolSession,withHadronAssessment,HADRON_SHARED_AGENT_TOOL_REQUESTS,type HadronToolSession} from '../hadronTools/types.js'
import {hadronIncompleteMessage,hadronAgentOutcomeFailure,hadronOutcomeNeedsUser,HADRON_READ_ONLY_UNFINISHED} from '../../../../shared/hadronWorkOutcome.js'

const controller=()=>new AbortController().signal
it('keeps an assessment limitation without converting it to an implementation failure or weakening evidence requirements',async()=>{
 const current=withHadronAssessment(admitHadronToolSession({instructions:'Read only',requireEvidenceAttempt:true,evidenceAttempted:()=>true,invoke:vi.fn()}))
 const answer='Assessment complete; implementation and tests remain outstanding.'
 expect(await runHadronToolConversation({session:current,task:'Assess',signal:controller(),generate:async()=>JSON.stringify({answer,finished:false})})).toBe(answer)
 expect(current.outcome?.incompleteReason).toBeUndefined()
 expect(()=>withHadronAssessment(admitHadronToolSession({execution:'agent',instructions:'Implement',invoke:vi.fn()}))).toThrow('read-only')
 expect(()=>withHadronAssessment({...current})).toThrow('admitted')
})
const session=(extra:Partial<HadronToolSession>={}):HadronToolSession=>({execution:'agent',requireCompletionStatus:true,maxRequests:5,instructions:'Complete only the assigned request',invoke:vi.fn(async()=>({success:true,path:'fixture.ts'})),...extra})

it('asks once for an omitted outcome while retaining evidence and never repeating the completed edit',async()=>{
 const current=session(),packets:any[]=[]
 const generate=vi.fn(async(raw:string,instructions:string)=>{
  expect(instructions).toContain('boolean finished is REQUIRED')
  const packet=JSON.parse(raw);packets.push(packet)
  if(packets.length===1)return JSON.stringify({tool:'edit_file',arguments:{path:'fixture.ts'}})
  if(packets.length===2)return JSON.stringify({answer:'One part is fixed; the assigned tests remain blocked.'})
  expect(packet.transcript.some((entry:any)=>entry.content?.includes?.('HOST OUTCOME CORRECTION'))).toBe(true)
  expect(packet.transcript.some((entry:any)=>entry.role==='tool_evidence'&&entry.content.result.success)).toBe(true)
  return JSON.stringify({answer:'One part is fixed; tests remain blocked by the missing fixture dependency.',finished:false,blocked:true,blocker:'The fixture dependency is unavailable.'})
 })
 const result=await runHadronToolConversation({session:current,task:'Fix and test the fixture',signal:controller(),generate})
 expect(result).toContain('tests remain blocked');expect(current.outcome?.incompleteReason).toBe('agent_incomplete')
 expect(current.invoke).toHaveBeenCalledTimes(1);expect(generate).toHaveBeenCalledTimes(3)
})

it.each(['plain','json'] as const)('keeps an unconfirmed %s report as unfinished after one correction',async format=>{
 const current=session(),answer='Partial findings; more assigned investigation remains.'
 const generate=vi.fn(async()=>format==='plain'?answer:JSON.stringify({answer}))
 expect(await runHadronToolConversation({session:current,task:'Investigate',signal:controller(),generate})).toBe(answer)
 expect(generate).toHaveBeenCalledTimes(2);expect(current.invoke).not.toHaveBeenCalled()
 expect(current.outcome?.incompleteReason).toBe('completion_unconfirmed')
})

it.each([true,false])('ends a completed request or an explicitly blocked request without replaying operations (%s)',async finished=>{
 const current=session(),answer=finished?'The requested analysis is complete; no edits or tests were requested.':'The assigned repair is unfinished; the required dependency is unavailable.'
 const generate=vi.fn(async()=>JSON.stringify({answer,finished,...(!finished?{blocked:true,blocker:'The required dependency is unavailable.'}:{})}))
 expect(await runHadronToolConversation({session:current,task:'Answer the assigned request',signal:controller(),generate})).toContain(answer)
 expect(current.outcome?.incompleteReason).toBe(finished?undefined:'agent_incomplete')
 expect(generate).toHaveBeenCalledOnce();expect(current.invoke).not.toHaveBeenCalled()
})

it('continues possible authorized work after an early partial answer inside the same budget and transcript',async()=>{
 const current=session(),packets:any[]=[]
 const generate=vi.fn(async(raw:string)=>{
  const packet=JSON.parse(raw);packets.push(packet)
  if(packets.length===1)return JSON.stringify({answer:'The assigned change is still pending.',finished:false})
  if(packets.length===2){expect(packet.transcript.at(-1).content).toContain('Continue the remaining authorized work');return JSON.stringify({tool:'edit_file',arguments:{path:'fixture.ts'}})}
  expect(packet.transcript.some((entry:any)=>entry.role==='tool_evidence')).toBe(true)
  return JSON.stringify({answer:'The assigned change is complete.',finished:true})
 })
 expect(await runHadronToolConversation({session:current,task:'Apply the fixture change',signal:controller(),generate})).toBe('The assigned change is complete.')
 expect(current.outcome?.incompleteReason).toBeUndefined();expect(current.invoke).toHaveBeenCalledTimes(1);expect(generate).toHaveBeenCalledTimes(3)
})

it('continues through multiple progressive partial reports rather than stopping after one check',async()=>{
 const current=session({maxRequests:9}),plan=[{tool:'read_file',arguments:{path:'fixture.ts'}},{answer:'Read completed; edit remains.',finished:false},{tool:'edit_file',arguments:{path:'fixture.ts'}},{answer:'Edit completed; test remains.',finished:false},{tool:'test_fixture',arguments:{}},{answer:'Assigned work completed and tested.',finished:true}]
 let index=0
 expect(await runHadronToolConversation({session:current,task:'Repair and test',signal:controller(),generate:async()=>JSON.stringify(plan[index++])})).toBe('Assigned work completed and tested.')
 expect(current.invoke).toHaveBeenCalledTimes(3);expect(index).toBe(6);expect(current.outcome?.incompleteReason).toBeUndefined()
})

it('stops repeated partial reports without progress instead of looping or inventing completion',async()=>{
 const current=session({maxRequests:20}),generate=vi.fn(async()=>JSON.stringify({answer:'The same assigned work is still pending.',finished:false}))
 expect(await runHadronToolConversation({session:current,task:'Repair',signal:controller(),generate})).toContain('still pending')
 expect(generate).toHaveBeenCalledTimes(3);expect(current.outcome?.incompleteReason).toBe('agent_stalled');expect(current.invoke).not.toHaveBeenCalled()
})

it('does not count repeated identical successful reads as new progress',async()=>{
 const current=session({maxRequests:20});let step=0
 const generate=vi.fn(async()=>JSON.stringify(++step%2?{tool:'read_file',arguments:{path:'fixture.ts'}}:{answer:'Nothing further has been done.',finished:false}))
 await runHadronToolConversation({session:current,task:'Repair',signal:controller(),generate})
 expect(current.outcome?.incompleteReason).toBe('agent_stalled');expect(generate).toHaveBeenCalledTimes(6)
})

it('does not dispatch another request to clarify completion when the request budget is exhausted',async()=>{
 const current=session({maxRequests:1}),generate=vi.fn(async()=>JSON.stringify({answer:'Available findings.'}))
 expect(await runHadronToolConversation({session:current,task:'Investigate',signal:controller(),generate})).toBe('Available findings.')
 expect(generate).toHaveBeenCalledOnce();expect(current.outcome?.incompleteReason).toBe('completion_unconfirmed')
})

it('does not dispatch another request to clarify completion near the task deadline',async()=>{
 const current=session({deadlineAt:Date.now()+10000}),generate=vi.fn(async()=>JSON.stringify({answer:'Available findings.'}))
 await runHadronToolConversation({session:current,task:'Investigate',signal:controller(),generate})
 expect(generate).toHaveBeenCalledOnce();expect(current.outcome?.incompleteReason).toBe('completion_unconfirmed')
})

it('rejects a tool request received at the cutoff and uses the remaining time for a report',async()=>{
 const started=Date.now(),cutoff=started+540000,deadlineAt=started+600000
 let now=started
 const clock=vi.spyOn(Date,'now').mockImplementation(()=>now)
 const saveProgress=vi.fn(),current=session({toolCutoffAt:cutoff,deadlineAt,saveProgress})
 const generate=vi.fn(async(raw:string)=>{
  const packet=JSON.parse(raw)
  if(generate.mock.calls.length===1)return JSON.stringify({tool:'read_file',arguments:{path:'fixture.ts'}})
  if(generate.mock.calls.length===2){
   expect(packet.finalAnswerRequired).toBe(false)
   now=cutoff
   return JSON.stringify({tool:'edit_file',arguments:{path:'fixture.ts'}})
  }
  expect(packet.finalAnswerRequired).toBe(true)
  expect(packet.timeRemainingMs).toBe(60000)
  expect(packet.transcript.at(-1).content).toContain('tool window closed')
  now=deadlineAt-1000
  return JSON.stringify({answer:'The fixture is already correct.',finished:true})
 })
 try{
  expect(await runHadronToolConversation({session:current,task:'Inspect the fixture',signal:controller(),generate})).toBe('The fixture is already correct.')
  expect(current.invoke).toHaveBeenCalledOnce()
  expect(current.invoke).toHaveBeenCalledWith('read_file',{path:'fixture.ts'},expect.any(AbortSignal))
  expect(saveProgress).toHaveBeenCalledWith(expect.stringContaining('fixture.ts'))
  expect(current.outcome?.incompleteReason).toBeUndefined()
 }finally{clock.mockRestore()}
})

it('honours Stop during the outcome correction before another request or operation',async()=>{
 const current=session(),stop=new AbortController(),generate=vi.fn(async()=>{stop.abort();return JSON.stringify({answer:'Partial findings.'})})
 await expect(runHadronToolConversation({session:current,task:'Investigate',signal:stop.signal,generate})).rejects.toThrow()
 expect(generate).toHaveBeenCalledOnce();expect(current.invoke).not.toHaveBeenCalled()
})

it('records why unfinished work stopped so the message says whether the user must act',async()=>{
 const readOnly=admitHadronToolSession({instructions:'Read only',invoke:vi.fn()})
 await runHadronToolConversation({session:readOnly,task:'Implement',signal:controller(),generate:async()=>JSON.stringify({answer:'Findings; edits remain.',finished:false})})
 expect(readOnly.outcome).toEqual({incompleteReason:'agent_incomplete',kind:'read_only'})
 expect(hadronIncompleteMessage(readOnly.outcome!)).toBe(HADRON_READ_ONLY_UNFINISHED)
 const asking=session()
 await runHadronToolConversation({session:asking,task:'Implement',signal:controller(),generate:async()=>JSON.stringify({answer:'Step 1 done.',finished:false,blocked:true,blocker:'Which spending limit should the benchmark use?'})})
 expect(asking.outcome).toMatchObject({incompleteReason:'agent_incomplete',kind:'needs_user',detail:'Which spending limit should the benchmark use?'})
 const message=hadronIncompleteMessage(asking.outcome!)
 expect(message).toMatch(/^Waiting for you/);expect(message).toContain('Which spending limit should the benchmark use?')
 expect(hadronOutcomeNeedsUser(message)).toBe(true);expect(hadronAgentOutcomeFailure(message)).toBe(message)
 expect(hadronIncompleteMessage({incompleteReason:'agent_incomplete'})).toMatch(/^Partly done .*did not say it needs anything from you/)
 expect(hadronAgentOutcomeFailure('Some provider error')).toBeUndefined()
})

it('can finish an admitted coding stage after the old 100-request ceiling',async()=>{
 const invoke=vi.fn(async()=>({success:true})),current=admitHadronToolSession({execution:'agent',requireCompletionStatus:true,
  deadlineAt:Date.now()+300_000,maxRequests:HADRON_SHARED_AGENT_TOOL_REQUESTS,instructions:'Fixture coding',invoke})
 let requests=0
 const generate=async (packet:string)=>{
  const progress=JSON.parse(packet)
  expect(progress.finalAnswerRequired).toBe(false)
  requests++
  return JSON.stringify(requests<=102?{tool:'read_file',arguments:{path:`fixture-${requests}.ts`}}:{answer:'All fixture changes verified.',finished:true})
 }
 await expect(runHadronToolConversation({session:current,task:'Continue saved fixture work',signal:controller(),generate})).resolves.toBe('All fixture changes verified.')
 expect(invoke).toHaveBeenCalledTimes(102)
 expect(current.outcome?.incompleteReason).toBeUndefined()
})

it.each(['{"tool":"powershell","arguments":{"command":"discard-me','plain reply','{"answer":"no status"}','{"tool":"edit_file","arguments":[]}','<invoke name="edit_file"/>'])('recovers repeated invalid implementer replies without executing them (%s)',async invalid=>{
 const checkpoint=vi.fn(),current=session({maxRequests:8,deadlineAt:Date.now()+300_000,onImplementationResume:checkpoint})
 const generate=vi.fn().mockResolvedValueOnce('{"tool":"edit_file","arguments":{"path":"fixture.ts"}}')
  .mockResolvedValueOnce(invalid).mockResolvedValueOnce(invalid).mockResolvedValueOnce(invalid)
  .mockResolvedValueOnce('{"answer":"Verified the edit.","finished":true}')
 expect(await runHadronToolConversation({session:current,task:'Edit fixture',signal:controller(),generate})).toBe('Verified the edit.')
 expect(current.invoke).toHaveBeenCalledOnce()
 expect(checkpoint).toHaveBeenCalledTimes(2)
 expect(checkpoint).toHaveBeenCalledWith(expect.stringContaining('fixture.ts'),'reply_format')
 expect(generate.mock.calls[2][1]).toContain('HOST PROTOCOL CORRECTION')
 expect(generate.mock.calls[3][1]).toContain('HOST FORMAT RECOVERY')
 expect(generate.mock.calls[4][0]).not.toContain('discard-me')
 expect(current.outcome?.incompleteReason).toBeUndefined()
})

it('preserves receipts and stops after bounded format recovery instead of claiming success',async()=>{
 const checkpoint=vi.fn(),current=session({maxRequests:20,deadlineAt:Date.now()+300_000,onImplementationResume:checkpoint})
 const generate=vi.fn().mockResolvedValueOnce('{"tool":"edit_file","arguments":{}}').mockResolvedValue('{"tool":"discard-me')
 const report=await runHadronToolConversation({session:current,task:'Edit fixture',signal:controller(),generate})
 expect(report).toContain('fixture.ts')
 expect(report).not.toContain('discard-me')
 expect(current.invoke).toHaveBeenCalledOnce()
 expect(generate).toHaveBeenCalledTimes(5)
 expect(checkpoint).toHaveBeenCalledTimes(2)
 expect(current.outcome).toMatchObject({incompleteReason:'agent_incomplete',kind:'unusable_reply'})
 const failure=hadronIncompleteMessage(current.outcome!)
 expect(failure).toContain('could not recover')
 expect(hadronAgentOutcomeFailure(failure)).toBe(failure)
})

it('limits recovery across separate format failures even when useful work resumes between them',async()=>{
 const checkpoint=vi.fn(),current=session({maxRequests:30,deadlineAt:Date.now()+300_000,onImplementationResume:checkpoint})
 let calls=0
 const generate=async()=>++calls%3===1?JSON.stringify({tool:'read_file',arguments:{path:'fixture-'+calls+'.ts'}}):'{'
 await runHadronToolConversation({session:current,task:'Inspect fixtures',signal:controller(),generate})
 expect(checkpoint).toHaveBeenCalledTimes(4)
 expect(current.invoke).toHaveBeenCalledTimes(5)
 expect(current.outcome?.kind).toBe('unusable_reply')
})

it('does not extend the deadline for a format retry',async()=>{
 const checkpoint=vi.fn(),current=session({deadlineAt:Date.now()+30_000,onImplementationResume:checkpoint})
 const generate=vi.fn().mockResolvedValue('{')
 await runHadronToolConversation({session:current,task:'Verify',signal:controller(),generate})
 expect(generate).toHaveBeenCalledOnce()
 expect(checkpoint).not.toHaveBeenCalled()
 expect(current.invoke).not.toHaveBeenCalled()
 expect(current.outcome?.incompleteReason).toBeDefined()
})

it('honours Stop before sending format recovery and never executes a rejected operation',async()=>{
 const stop=new AbortController(),current=session({deadlineAt:Date.now()+300_000,onImplementationResume:()=>stop.abort()})
 const generate=vi.fn().mockResolvedValue('{"tool":"powershell","arguments":null}')
 await expect(runHadronToolConversation({session:current,task:'Verify',signal:stop.signal,generate})).rejects.toThrow()
 expect(generate).toHaveBeenCalledTimes(2)
 expect(current.invoke).not.toHaveBeenCalled()
})

it('keeps the one request-limit continuation available after format recovery',async()=>{
 const checkpoint=vi.fn(),current=session({maxRequests:4,deadlineAt:Date.now()+300_000,onImplementationResume:checkpoint})
 const generate=vi.fn().mockResolvedValueOnce('{"tool":"edit_file","arguments":{}}')
  .mockResolvedValueOnce('{').mockResolvedValueOnce('{').mockResolvedValueOnce('{')
  .mockResolvedValueOnce('{"answer":"Edited fixture.","finished":true}')
 expect(await runHadronToolConversation({session:current,task:'Edit fixture',signal:controller(),generate})).toBe('Edited fixture.')
 expect(checkpoint.mock.calls.map(call=>call[1])).toEqual(['reply_format','request_limit'])
 expect(current.invoke).toHaveBeenCalledOnce()
})

it('opens just one continuation and never executes either final-only tool request',async()=>{
 const checkpoint=vi.fn(),current=session({maxRequests:2,deadlineAt:Date.now()+300_000,onImplementationResume:checkpoint})
 const generate=vi.fn(async(raw:string)=>{
  const packet=JSON.parse(raw)
  if(packet.finalAnswerRequired)return JSON.stringify({tool:'edit_file',arguments:{path:'must-not-run.ts'}})
  return JSON.stringify({tool:'read_file',arguments:{path:packet.savedProgress?'remaining.ts':'original.ts'}})
 })
 expect(await runHadronToolConversation({session:current,task:'Repair and verify',signal:controller(),generate})).toContain('before a final answer was produced')
 expect(checkpoint).toHaveBeenCalledOnce()
 expect(generate).toHaveBeenCalledTimes(4)
 expect(current.invoke).toHaveBeenCalledTimes(2)
 expect(current.invoke).not.toHaveBeenCalledWith('edit_file',expect.anything(),expect.anything())
 expect(current.outcome?.incompleteReason).toBe('request_limit')
})

it('does not resume an explicitly blocked coding stage at the request limit',async()=>{
 const checkpoint=vi.fn(),current=session({maxRequests:2,deadlineAt:Date.now()+300_000,onImplementationResume:checkpoint})
 const generate=vi.fn().mockResolvedValueOnce('{"tool":"read_file","arguments":{"path":"fixture.ts"}}')
  .mockResolvedValueOnce('{"answer":"Tests require the missing fixture.","finished":false,"blocked":true,"blocker":"The fixture is unavailable."}')
 expect(await runHadronToolConversation({session:current,task:'Verify',signal:controller(),generate})).toContain('The fixture is unavailable.')
 expect(checkpoint).not.toHaveBeenCalled()
 expect(generate).toHaveBeenCalledTimes(2)
 expect(current.outcome).toMatchObject({kind:'needs_user'})
})

it('honours Stop at the checkpoint before sending any continuation request',async()=>{
 const stop=new AbortController(),current=session({maxRequests:2,deadlineAt:Date.now()+300_000,onImplementationResume:()=>stop.abort()})
 const generate=vi.fn().mockResolvedValueOnce('{"tool":"read_file","arguments":{"path":"fixture.ts"}}')
  .mockResolvedValueOnce('{"answer":"A test is still pending.","finished":false}')
 await expect(runHadronToolConversation({session:current,task:'Verify',signal:stop.signal,generate})).rejects.toThrow()
 expect(generate).toHaveBeenCalledTimes(2)
 expect(current.invoke).toHaveBeenCalledOnce()
})

it.each(['read-only','agent without a deadline'])('rejects an extended coding budget for %s',async mode=>{
 const generate=vi.fn(),current=admitHadronToolSession({...(mode==='read-only'?{readsDocuments:true as const}:{execution:'agent' as const}),
  maxRequests:HADRON_SHARED_AGENT_TOOL_REQUESTS,instructions:'Fixture',invoke:vi.fn()})
 await expect(runHadronToolConversation({session:current,task:'Fixture',signal:controller(),generate})).rejects.toThrow('Invalid host protocol budget')
 expect(generate).not.toHaveBeenCalled()
})
