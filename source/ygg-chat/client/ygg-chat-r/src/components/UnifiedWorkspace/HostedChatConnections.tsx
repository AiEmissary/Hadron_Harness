import {useEffect,useState} from 'react'

export const hostedChatConnectionChanged = 'hadron-hosted-chat-connection-changed'

export function HostedChatConnections(){
 const [connected,setConnected]=useState<boolean>()
 const [key,setKey]=useState('')
 const [confirmed,setConfirmed]=useState(false)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 useEffect(()=>{
  let current=true
  const load=()=>void Promise.resolve().then(()=>window.electronAPI.hostedChat.groqStatus()).then(value=>{
   if(current){setConnected(value);setError('')}
  }).catch(()=>{if(current)setError('Could not check the saved Groq key.')})
  load()
  window.addEventListener(hostedChatConnectionChanged,load)
  return()=>{current=false;window.removeEventListener(hostedChatConnectionChanged,load)}
 },[])
 const update=async(action:'save'|'clear')=>{
  setSaving(true);setError('')
  try{
   if(action==='save')await window.electronAPI.hostedChat.saveGroqKey(key,confirmed)
   else await window.electronAPI.hostedChat.clearGroqKey()
   setConnected(action==='save');setKey('');setConfirmed(false)
   window.dispatchEvent(new Event(hostedChatConnectionChanged))
  }catch{setError(action==='save'?'Could not save the key. Check its format and make sure your credential vault is available.':'Could not remove the saved key.')}
  finally{setSaving(false)}
 }
 return <section className='space-y-3' aria-labelledby='hadron-hosted-chat-title'>
  <h3 id='hadron-hosted-chat-title' className='font-medium'>Hosted text chat</h3>
  <p className='text-sm'>DeepSeek V4.1 Flash uses OVHcloud’s anonymous API. No account or key. OVHcloud lists two requests per minute per model on anonymous access.</p>
  <p className='text-sm'>Qwen3.8 27B uses your Groq Free plan key. Groq controls billing according to the plan on your account. Check the plan in Groq before adding a key, and leave paid billing off.</p>
  <p className='text-sm'>In Agent A only or Agent B only, choose Chat and select a provider. Hadron sends the message and recent branch text to that provider. Files, tools and web search are unavailable on these routes.</p>
  <p role='status' className='text-sm'>{connected===undefined?'Checking saved Groq key…':connected?'Groq key saved in the device credential vault.':'No Groq key saved.'}</p>
  <label className='block text-sm'>Groq API key <input aria-label='Groq API key' type='password' autoComplete='off' spellCheck={false} disabled={saving} value={key} onChange={event=>setKey(event.target.value)} className='block w-full rounded border p-2 dark:bg-neutral-900'/></label>
  <label className='block text-sm'><input type='checkbox' checked={confirmed} disabled={saving} onChange={event=>setConfirmed(event.target.checked)}/> This key belongs to a Groq Free plan organization.</label>
  <div className='flex gap-2'>
   <button type='button' className='rounded border px-3 py-1 text-sm' disabled={saving||!key.trim()||!confirmed} onClick={()=>void update('save')}>Save Groq key</button>
   {connected&&<button type='button' className='rounded border px-3 py-1 text-sm' disabled={saving} onClick={()=>void update('clear')}>Remove Groq key</button>}
  </div>
  {error&&<p role='alert' className='text-sm'>{error}</p>}
 </section>
}
