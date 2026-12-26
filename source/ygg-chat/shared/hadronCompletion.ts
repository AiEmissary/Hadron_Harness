import {HADRON_STOP_REASONS,hadronDoneSpeech,hadronStopLabel,hadronStopSpeech,type HadronStopReason} from './hadronStopReason.js'
export type CompletionAlertMode='off'|'ping'|'voice'
export interface CompletionAlert {
 id:string;projectId:string;chatId:string;agent:'a'|'b'|'both';outcome:'completed'|'failed'|'stopped'|'needs_input';
 /** Why the task ended early (absent when it completed). */
 reason?:HadronStopReason;
 /** Hadron's saved explanation, shown in the notification body. */
 detail?:string;
}
export function isCompletionReason(value:unknown):value is HadronStopReason{return typeof value==='string'&&(HADRON_STOP_REASONS as readonly string[]).includes(value)}
const clip=(text:string)=>{const clean=text.replace(/\s+/g,' ').trim();return clean.length>240?clean.slice(0,237)+'…':clean}
export function completionAlertText(input:CompletionAlert){
 const who=input.agent==='both'?'Agents A and B':`Agent ${input.agent.toUpperCase()}`
 if(input.outcome==='completed')return {title:who+' finished',body:'Your reply is ready in Hadron.',speech:hadronDoneSpeech(input.agent)}
 const reason:HadronStopReason=input.reason??(input.outcome==='needs_input'?'needs_input':input.outcome==='stopped'?'stopped':'unknown')
 const detail=input.detail?clip(input.detail):''
 if(reason==='needs_input')return {title:who+' · Needs your answer',body:detail||'The agent paused because it needs something from you before it can continue. Open Hadron to see its question.',speech:hadronStopSpeech(reason,input.agent)}
 const fallback=reason==='stopped'?'The task was stopped before completion. Open Hadron to see the saved work.':'Open Hadron for the full reason and the saved work.'
 return {title:`${who} · Not finished: ${hadronStopLabel(reason)}`,body:detail||fallback,speech:hadronStopSpeech(reason,input.agent)}
}
