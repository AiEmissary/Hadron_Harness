import {
 HADRON_AGENT_INCOMPLETE,HADRON_AGENT_STALLED,HADRON_COMPLETION_UNCONFIRMED,HADRON_CONTEXT_LIMIT,HADRON_JOB_TIME_LIMIT,HADRON_LEGACY_AGENT_INCOMPLETE,
 HADRON_NEEDS_USER_PREFIX,HADRON_READ_ONLY_UNFINISHED,HADRON_REQUEST_FAILED_PREFIX,HADRON_REQUEST_LIMIT,HADRON_TIME_LIMIT,HADRON_UNUSABLE_REPLY,HADRON_FORMAT_RECOVERY_FAILED,isHadronIncompleteRecord,
} from './hadronWorkOutcome.js'

/** Why a reply ended without finishing. One fixed list so the chat label, the notification and the spoken alert always agree. */
export const HADRON_STOP_REASONS=['needs_input','stopped','time_limit','request_limit','context_limit','limit_reached','usage_limit','billing','sign_in','network','request_failed',
 'unusable_reply','agent_stalled','read_only','agent_incomplete','completion_unconfirmed','visual_failed','unknown'] as const
export type HadronStopReason=typeof HADRON_STOP_REASONS[number]
export type HadronSpeaker='a'|'b'|'both'

const LABELS:Record<HadronStopReason,string>={
 needs_input:'Waiting for your response',stopped:'Stopped before finishing',time_limit:'Time limit reached',request_limit:'Tool request limit reached',
 context_limit:'Context limit reached',limit_reached:'Request or context limit reached',usage_limit:'Provider usage limit reached',billing:'Provider account out of credit',sign_in:'Provider sign-in needed',
 network:'Connection to the provider failed',request_failed:'Model request failed',unusable_reply:'Reply format unusable',agent_stalled:'Stopped: no progress',
 read_only:'Rest needs Agent mode',agent_incomplete:'Work still pending',completion_unconfirmed:'Completion unconfirmed',visual_failed:'Visual could not be made',
 unknown:'Ended early — reason not reported',
}
/** Short spoken sentences. Fixed wording (no model text) so each can be prepared once in Andromeda2's voice. */
const SPEECH:Record<HadronStopReason,(we:boolean)=>string>={
 needs_input:we=>`${we?'We need':'I need'} your answer before ${we?'we':'I'} can carry on.`,
 stopped:()=>'Stopped before finishing.',
 time_limit:()=>'Not finished. The time limit was reached.',
 request_limit:()=>'Not finished. The tool request limit was reached.',
 context_limit:()=>'Not finished. The task was too big for the context window.',
 limit_reached:()=>'Not finished. A request or context limit was reached.',
 usage_limit:()=>'Not finished. The provider usage limit was reached.',
 billing:()=>'Not finished. The provider account is out of credit.',
 sign_in:()=>'Not finished. The provider sign-in needs attention.',
 network:()=>'Not finished. The connection to the provider failed.',
 request_failed:()=>'Not finished. The model request failed.',
 unusable_reply:()=>'Not finished. Hadron could not use the reply format.',
 agent_stalled:we=>`Partly done. Hadron stopped ${we?'us':'me'} because ${we?'we were':'I was'} not making progress.`,
 read_only:()=>'Partly done. The rest needs Agent mode, because this job could only read files.',
 agent_incomplete:we=>`Partly done. ${we?'We':'I'} stopped before finishing everything.`,
 completion_unconfirmed:()=>'Not sure it is finished. Please check the reply.',
 visual_failed:()=>'The reply is ready, but the visual could not be made.',
 unknown:()=>'Not finished. Open Hadron for the reason.',
}
export const hadronStopLabel=(reason:HadronStopReason)=>LABELS[reason]
export const hadronStopSpeech=(reason:HadronStopReason,agent:HadronSpeaker)=>SPEECH[reason](agent==='both')
export const hadronDoneSpeech=(agent:HadronSpeaker)=>agent==='both'?'We are done.':'I am done.'
/** Said the moment a request is accepted, before the agent has answered. */
export const hadronAcknowledgement=(agent:HadronSpeaker)=>agent==='both'?'Got it. We are on it.':'Got it. I am on it.'

/** Provider wording for failures that are not Hadron's own outcomes. Only applied to error text, never to an agent's answer. */
function providerReason(error:string):HadronStopReason|undefined{
 if(/context.limit|context.{0,30}(?:too (?:long|large)|exceed)|maximum context|conversation.{0,30}too (?:long|large)|prompt.{0,20}too (?:long|large)/i.test(error))return 'context_limit'
 if(/insufficient[_ ](?:quota|credits|funds)|billing|credit balance|out of (?:money|credits)|payment required/i.test(error))return 'billing'
 if(/usage.limit|usage allowance|quota|rate.limit|too many requests|\b429\b|allowance.{0,25}(?:reached|exhausted)|hit your.{0,25}limit/i.test(error))return 'usage_limit'
 if(/sign(?:ed)?.?in again|not (?:signed|logged) in|log.?in (?:again|required|expired)|unauthori[sz]ed|\b401\b|authenticat|(?:token|session|credentials?).{0,20}(?:expired|invalid|revoked)/i.test(error))return 'sign_in'
 if(/ECONNRESET|ECONNREFUSED|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|fetch failed|network|socket hang up|connection (?:reset|refused|closed|lost|error)|offline/i.test(error))return 'network'
 return undefined
}

export interface HadronStopInput {role:string;state:string;text:string;error?:string|null;visualFailed?:boolean}
/** The reason a reply ended early, or undefined when it finished normally or is still running. */
export function hadronStopReason(input:HadronStopInput):HadronStopReason|undefined{
 if(input.role!=='assistant'||input.state==='running')return
 if(input.state==='stopped')return 'stopped'
 const text=input.text??'',error=input.error??''
 if(input.state!=='failed'&&!isHadronIncompleteRecord(text)&&!input.visualFailed)return
 const has=(prefix:string)=>text.startsWith(prefix)||error.startsWith(prefix)
 if(text.includes(HADRON_NEEDS_USER_PREFIX)||error.includes(HADRON_NEEDS_USER_PREFIX))return 'needs_input'
 if(has(HADRON_JOB_TIME_LIMIT)||has(HADRON_TIME_LIMIT))return 'time_limit'
 if(has(HADRON_REQUEST_LIMIT))return 'request_limit'
 // Older Hadron records did not say which limit.
 if(text.startsWith('Work stopped at the request or context limit')||text.startsWith('### Partial research — limit reached'))return 'limit_reached'
 if(has(HADRON_CONTEXT_LIMIT))return 'context_limit'
 if(has(HADRON_COMPLETION_UNCONFIRMED))return 'completion_unconfirmed'
 if(has(HADRON_UNUSABLE_REPLY)||has(HADRON_FORMAT_RECOVERY_FAILED))return 'unusable_reply'
 if(has(HADRON_AGENT_STALLED))return 'agent_stalled'
 if(has(HADRON_READ_ONLY_UNFINISHED))return 'read_only'
 if(has(HADRON_AGENT_INCOMPLETE)||has(HADRON_LEGACY_AGENT_INCOMPLETE)||has('Partly done'))return 'agent_incomplete'
 // Provider failures: the saved error, or the host-written "Not finished — <error>" reply, never an agent's own answer text.
 const failure=[error,input.state==='failed'&&text.startsWith('Not finished')?text.slice(0,4000):''].filter(Boolean).join('\n')
 const provider=failure?providerReason(failure):undefined
 if(provider)return provider
 if(has(HADRON_REQUEST_FAILED_PREFIX))return 'request_failed'
 if(input.state!=='failed'&&input.visualFailed)return 'visual_failed'
 return 'unknown'
}

/** Every sentence Hadron may speak, for preparing them in advance. */
export function hadronSpokenPhrases():string[]{
 const agents:HadronSpeaker[]=['a','both']
 return [...new Set(agents.flatMap(agent=>[hadronAcknowledgement(agent),hadronDoneSpeech(agent),...HADRON_STOP_REASONS.map(reason=>hadronStopSpeech(reason,agent))]))]
}
