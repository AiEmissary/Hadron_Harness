import type {ProposalSessionStatus} from '../../../../../shared/collaboration'

/** The terminal status contains the saved replies, so settling never waits for replay. Older hosts can still use their transcript endpoint. */
export async function workspaceSavedProposals(status:ProposalSessionStatus,transcript?: (sessionId:string,participantId:string,signal?:AbortSignal)=>Promise<{text:string}>,fallback:Record<string,string>={}){
 const replies=await Promise.all(status.participants.map(async participant=>{
  let text=participant.savedText??fallback[participant.id]??''
  if(participant.savedText===undefined&&participant.runId&&transcript){
   const controller=new AbortController()
   let timer:ReturnType<typeof setTimeout>|undefined
   try{
    const saved=await Promise.race([transcript(status.sessionId,participant.id,controller.signal),new Promise<undefined>(resolve=>{timer=setTimeout(()=>{controller.abort();resolve(undefined)},3000)})])
    if(saved?.text)text=saved.text
   }catch{/* Retain the available stream text. The native transcript remains saved. */}
   finally{clearTimeout(timer)}
  }
  return text?`Agent ${participant.id.toUpperCase()}\n${text}`:''
 }))
 return replies.filter(Boolean).join('\n\n')
}

/** A partial result stays useful without being presented as successful synthesis. */
export function workspaceSharedFailureText(status:Pick<ProposalSessionStatus,'error'|'collaboration'>,proposals:string):string{
 const reviews=status.collaboration?.stages.filter(stage=>stage.id!=='final'&&stage.status==='completed'&&stage.text)
  .map(stage=>`Agent ${stage.participantId.toUpperCase()} ${stage.id==='verification'?'verification':'review'}\n${stage.text}`).join('\n\n')
 const explanation=status.error??'This task ended before a combined answer was produced.'
 const final=status.collaboration?.stages.find(stage=>stage.id==='final'&&stage.text)
 const partial=[proposals,reviews,final?'Combined-answer draft (unfinished)\n'+final.text:''].filter(Boolean).join('\n\n')
 return explanation+(partial?'\n\nSaved work — not a combined answer:\n\n'+partial:'')
}
