import {expect,it} from 'vitest'
import {hadronIncompleteMessage,HADRON_TIME_LIMIT,HADRON_REQUEST_LIMIT,HADRON_AGENT_STALLED} from '../../../../../shared/hadronWorkOutcome'
import {hadronSpokenPhrases,hadronStopLabel,hadronStopReason} from '../../../../../shared/hadronStopReason'
const failed=(text:string,error?:string)=>hadronStopReason({role:'assistant',state:'failed',text,error})
it('gives a specific reason for each Hadron outcome',()=>{
 expect(failed(HADRON_TIME_LIMIT)).toBe('time_limit')
 expect(failed(HADRON_REQUEST_LIMIT)).toBe('request_limit')
 expect(failed('',HADRON_AGENT_STALLED)).toBe('agent_stalled')
 expect(failed('',hadronIncompleteMessage({incompleteReason:'agent_incomplete',kind:'unusable_reply',detail:'Recovery exhausted'}))).toBe('unusable_reply')
 expect(failed('',hadronIncompleteMessage({incompleteReason:'agent_incomplete',kind:'unusable_reply'}))).toBe('unusable_reply')
 expect(failed('',hadronIncompleteMessage({incompleteReason:'agent_incomplete',kind:'needs_user',detail:'Which folder?'}))).toBe('needs_input')
 expect(failed('',hadronIncompleteMessage({incompleteReason:'agent_incomplete',kind:'read_only'}))).toBe('read_only')
 expect(failed('',hadronIncompleteMessage({incompleteReason:'agent_incomplete',kind:'request_failed',detail:'socket hang up'}))).toBe('network')
 expect(failed('',hadronIncompleteMessage({incompleteReason:'agent_incomplete',kind:'request_failed',detail:'Something odd'}))).toBe('request_failed')
})
it('reads provider failures from the error, not from the agent answer',()=>{
 expect(failed('Not finished — 429 Too Many Requests')).toBe('usage_limit')
 expect(failed('', 'Your session expired. Sign in again.')).toBe('sign_in')
 expect(failed('',"You've hit your usage limit")).toBe('usage_limit')
 expect(failed('Here is my analysis of rate limits in the API')).toBe('unknown')
 expect(hadronStopLabel('unknown')).toContain('reason not reported')
})
it('stays quiet for finished or running replies and names a stop',()=>{
 expect(hadronStopReason({role:'assistant',state:'completed',text:'Done'})).toBeUndefined()
 expect(hadronStopReason({role:'assistant',state:'running',text:''})).toBeUndefined()
 expect(hadronStopReason({role:'assistant',state:'stopped',text:'Partial'})).toBe('stopped')
})
it('has a fixed, short set of sentences to prepare in Andromeda2 voice',()=>{
 const phrases=hadronSpokenPhrases()
 expect(phrases).toContain('Got it. I am on it.');expect(phrases).toContain('We are done.')
 expect(phrases.length).toBeLessThan(50);expect(phrases.every(text=>text.length<120&&!text.includes('!'))).toBe(true)
})
