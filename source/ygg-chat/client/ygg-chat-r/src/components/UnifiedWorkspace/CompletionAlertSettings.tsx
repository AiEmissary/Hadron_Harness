import {useState} from 'react'
import {completionAlertMode,saveCompletionAlertMode} from '../../features/collaboration/workspaceCompletionAlerts'
import type {CompletionAlertMode} from '../../../../../shared/hadronCompletion'
export function CompletionAlertSettings(){
 const [mode,setMode]=useState(completionAlertMode),[error,setError]=useState('')
 return <section className='space-y-2' aria-label='Completion alerts'>
  <h3 className='font-semibold'>Completion alerts</h3>
  <label>When a reply finishes<select aria-label='Completion alerts' className='ml-3 rounded-lg bg-transparent p-2' value={mode} onChange={event=>{const value=event.target.value as CompletionAlertMode;try{saveCompletionAlertMode(value);setMode(value);setError('')}catch{setError('The alert preference could not be saved.')}}}><option value='ping'>Taskbar notification and ping</option><option value='voice'>Taskbar notification and voice</option><option value='off'>Off</option></select></label>
  <p className='text-sm'>When you send a request, the reply first says “Got it. I am on it.”; in voice mode this is also spoken. Voice says “I am done” for one agent or “We are done” for joint work, without a ping. If a task ends early, the chat, the notification and the voice all say why — for example “Time limit reached”, “Waiting for your response” or “Provider usage limit reached”. Old saved replies stay quiet.</p>
  <p className='text-sm'>Voice uses Andromeda2’s voice when Andromeda2 is installed on this PC. Hadron makes each sentence once in the background, on the processor so Andromeda2 keeps the graphics card (the first time takes several minutes), and keeps it; until a sentence is ready, the Windows voice says it instead. Andromeda2 itself is only read, never changed.</p>
  {error&&<p role='alert'>{error}</p>}
 </section>
}
