import {useEffect,useState} from 'react'
import type {ContinuationPolicy} from '../../../../../shared/workspaceContinuation'
import type {WorkspaceChat} from '../../features/collaboration/unifiedWorkspace'
export function ContinueWhen({chat,onContinue,onCancel}:{chat:WorkspaceChat;onContinue?(policy:ContinuationPolicy):Promise<void>;onCancel?():void}){
 const last=chat.messages.at(-1),plan=chat.continuation
 const [policy,setPolicy]=useState<ContinuationPolicy>('reset'),[saving,setSaving]=useState(false)
 useEffect(()=>setPolicy(plan?.policy??(last?.failure==='context'?'context':'reset')),[last?.id,plan?.id])
 if(!onContinue||(!plan&&!(last?.role==='assistant'&&last.state==='failed')))return null
 const busy=chat.jobState!=='idle'||plan?.status==='dispatching'
 return <section aria-label='Continue when' className='hadron-v2-continuation'>
  <label>Continue when…<select aria-label='Continuation condition' disabled={busy||saving} value={policy} onChange={event=>setPolicy(event.target.value as ContinuationPolicy)}>
   <option value='reset'>Provider limit resets</option>
   <option value='retry'>Credits return · retry every 30 minutes</option>
   <option value='context'>Context is shortened · continue now</option>
  </select></label>
  <p className='hadron-v2-hint'>{policy==='context'?'Waiting cannot fix a full context. Continue with a fresh, shorter handover; the full conversation stays saved.':policy==='reset'?'Uses a reported reset time, or retries every 30 minutes if no time is available.':'Each retry is a real attempt at the saved job and can use provider credits once accepted.'}</p>
  <p className='hadron-v2-hint'>Hadron must be open. If closed, the wait stays saved until you reopen this chat. Completed work is carried forward; the draft you are typing is not sent.</p>
  {plan&&<p role='status'>{plan.status==='attention'?plan.message:plan.status==='dispatching'?'Continuing the saved task…':`Waiting · next attempt ${new Date(plan.nextAt).toLocaleString()}`}</p>}
  <button type='button' disabled={busy||saving} onClick={()=>{setSaving(true);void onContinue(policy).finally(()=>setSaving(false))}}>{saving?'Saving…':policy==='context'?'Continue with shorter context':plan?'Update continuation':'Wait and continue'}</button>
  {plan&&<button type='button' disabled={busy||saving} onClick={onCancel}>Cancel continuation</button>}
 </section>
}
