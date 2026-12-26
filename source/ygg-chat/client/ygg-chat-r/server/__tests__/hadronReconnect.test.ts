import {beforeEach, expect, it, vi} from 'vitest'
import {runHadronToolConversation, type HadronToolSession} from '../hadronTools/types.js'
import {hadronIncompleteMessage} from '../../../../shared/hadronWorkOutcome.js'

const wait = vi.hoisted(() => vi.fn())
vi.mock('node:timers/promises', async original => ({
  ...await original<typeof import('node:timers/promises')>(), setTimeout: wait,
}))
beforeEach(() => { wait.mockReset().mockResolvedValue(undefined) })

const disconnected = () => Object.assign(Error('No response data.'), {code:'hadron_retryable_transport'})
const edit = JSON.stringify({tool:'edit_file',arguments:{path:'saved.ts'}})
const done = JSON.stringify({answer:'Verified.',finished:true})
function fixture(extra:Partial<HadronToolSession>={}) {
  const controller = new AbortController()
  const resume = vi.fn()
  const invoke = vi.fn(async()=>({success:true,path:'saved.ts'}))
  const session:HadronToolSession = {
    execution:'agent', requireCompletionStatus:true, instructions:'Finish', maxRequests:50,
    onImplementationResume:resume, deadlineAt:Date.now()+600_000, invoke, ...extra,
  }
  const generate = vi.fn().mockResolvedValueOnce(edit).mockRejectedValue(disconnected())
  const run = () => runHadronToolConversation({session, task:'Edit and verify', signal:controller.signal, generate})
  return {controller, resume, invoke, session, generate, run}
}

it('recovers when the outage outlasts both short retries and retains the original edit',async()=>{
  const f=fixture()
  for(let i=0;i<4;i++)f.generate.mockRejectedValueOnce(disconnected())
  f.generate.mockResolvedValueOnce(done)
  expect(await f.run()).toBe('Verified.')
  expect(wait.mock.calls.map(([ms])=>ms)).toEqual([750,1500,10_000,30_000])
  expect(f.resume).toHaveBeenLastCalledWith(expect.stringContaining('saved.ts'),'connection')
  expect(f.invoke).toHaveBeenCalledOnce()
  const packets=f.generate.mock.calls.slice(1).map(([raw])=>JSON.parse(raw))
  expect(packets.every(p=>JSON.stringify(p.transcript)===JSON.stringify(packets[0].transcript))).toBe(true)
  expect(packets.at(-1).remainingRequests).toBe(45)
  expect(f.session.outcome?.incompleteReason).toBeUndefined()
})

it('ends a persistent outage with saved receipts and a clear retry count',async()=>{
  const f=fixture()
  expect(await f.run()).toContain('saved.ts')
  expect(wait.mock.calls.map(([ms])=>ms)).toEqual([750,1500,10_000,30_000,60_000,120_000])
  expect(f.generate).toHaveBeenCalledTimes(8)
  expect(f.invoke).toHaveBeenCalledOnce()
  expect(hadronIncompleteMessage(f.session.outcome!)).toContain('after 6 retries')
})

it('resets the delay on success without resetting the whole-task limit',async()=>{
  const f=fixture()
  for(let i=0;i<8;i++){
    f.generate.mockRejectedValueOnce(disconnected())
    f.generate.mockResolvedValueOnce(JSON.stringify({tool:'read_file',arguments:{path:i+'.ts'}}))
  }
  await f.run()
  expect(wait.mock.calls.map(([ms])=>ms)).toEqual(Array(8).fill(750))
  expect(f.session.outcome?.kind).toBe('request_failed')
})

it('cancels a pending reconnect immediately on Stop',async()=>{
  const f=fixture()
  wait.mockImplementationOnce((_ms,_value,{signal})=>{
    expect(signal).toBe(f.controller.signal)
    f.controller.abort()
  })
  await expect(f.run()).rejects.toThrow()
  expect(f.resume).not.toHaveBeenCalled()
  expect(f.generate).toHaveBeenCalledTimes(2)
})

it('rechecks access after a delay and before issuing a new request',async()=>{
  const f=fixture()
  f.resume.mockImplementationOnce(()=>{throw Error('Grant revoked')})
  await expect(f.run()).rejects.toThrow('Grant revoked')
  expect(f.generate).toHaveBeenCalledTimes(2)
})

it.each([{deadlineAt:Date.now()+60_500},{maxRequests:2},{toolCutoffAt:Date.now()+500}])('keeps the original budget %o',async extra=>{
  const f=fixture(extra)
  await f.run()
  expect(wait).not.toHaveBeenCalled()
  expect(f.generate).toHaveBeenCalledTimes(2)
})

it.each(['upstream_http_429','Sign in required','Stream ended after receiving data'])('does not reconnect for %s',async reason=>{
  const f=fixture()
  f.generate.mockRejectedValueOnce(Error(reason))
  await f.run()
  expect(wait).not.toHaveBeenCalled()
  expect(f.session.outcome?.detail).toBe(reason)
})

it('leaves the two short retries unchanged outside shared implementation',async()=>{
  const f=fixture({onImplementationResume:undefined})
  await f.run()
  expect(wait.mock.calls.map(([ms])=>ms)).toEqual([750,1500])
})
