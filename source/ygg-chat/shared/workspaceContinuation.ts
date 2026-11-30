export type ContinuationPolicy='reset'|'retry'|'context'
export type WorkspaceFailure='usage'|'billing'|'context'
export interface WorkspaceContinuation {
 id:string;anchorId:string;policy:ContinuationPolicy;status:'waiting'|'dispatching'|'attention';nextAt:number;
 scopeHash:string;attempts:number;remainingTurns:number;folderRequired:boolean;attemptId?:string;message?:string;
}
export const CONTINUATION_RETRY_MS=30*60*1000
/** Only call with a host/provider failure, never an agent's ordinary answer. */
export function continuationFailure(error?:string|null):WorkspaceFailure|undefined{
 if(!error)return
 if(/context.limit|context.{0,30}(?:too (?:long|large)|exceed)|maximum context|conversation.{0,30}too (?:long|large)|prompt.{0,20}too (?:long|large)/i.test(error))return 'context'
 if(/insufficient[_ ](?:quota|credits|funds)|billing|credit balance|out of (?:money|credits)|payment required/i.test(error))return 'billing'
 if(/usage.limit|usage allowance|quota|rate.limit|allowance.{0,25}(?:reached|exhausted)|hit your.{0,25}limit/i.test(error))return 'usage'
 return undefined
}
export function cleanContinuation(value:unknown):WorkspaceContinuation|undefined{
 if(value===undefined)return
 const p=value as WorkspaceContinuation
 if(!p||typeof p!=='object'||typeof p.id!=='string'||!p.id||p.id.length>160||typeof p.anchorId!=='string'||!p.anchorId||p.anchorId.length>256||
 !['reset','retry','context'].includes(p.policy)||!['waiting','dispatching','attention'].includes(p.status)||!Number.isSafeInteger(p.nextAt)||p.nextAt<0||p.nextAt>253402300799000||
 typeof p.scopeHash!=='string'||!/^[a-f0-9]{64}$/.test(p.scopeHash)||!Number.isInteger(p.attempts)||p.attempts<0||p.attempts>10000||!Number.isInteger(p.remainingTurns)||p.remainingTurns<0||p.remainingTurns>100||typeof p.folderRequired!=='boolean'||
 p.attemptId!==undefined&&(typeof p.attemptId!=='string'||!p.attemptId||p.attemptId.length>160)||p.message!==undefined&&(typeof p.message!=='string'||p.message.length>600))throw Error('Invalid saved continuation')
 return {id:p.id,anchorId:p.anchorId,policy:p.policy,status:p.status,nextAt:p.nextAt,scopeHash:p.scopeHash,attempts:p.attempts,remainingTurns:p.remainingTurns,folderRequired:p.folderRequired,...(p.attemptId?{attemptId:p.attemptId}:{}),...(p.message?{message:p.message}:{})}
}
