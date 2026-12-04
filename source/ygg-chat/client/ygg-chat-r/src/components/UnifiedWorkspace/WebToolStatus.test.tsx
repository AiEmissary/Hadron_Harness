import {expect,it,vi} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {WorkspaceMenu} from './WorkspaceMenu'
import {blankWorkspaceChat} from '../../features/collaboration/unifiedWorkspace'
import {hostedChatModels} from '../../../../../shared/hadronProviders'
it.each(['chat','agent'] as const)('explains included online tools in the existing %s setup popup without requiring a key or folder',permission=>{
 const chat=blankWorkspaceChat('project','chat');chat.permission=permission
 const noop=vi.fn(),html=renderToStaticMarkup(<WorkspaceMenu open chat={chat} providers={[]} onClose={noop} onConfigure={noop}/> )
 expect(html).toContain('Online tools');expect(html).toContain('No extra key or folder is needed')
 expect(html).toContain('Optional Brave search');expect(html).toContain('do not sign in to websites or submit forms')
 expect(html).not.toContain('type="password"')
})

it.each(['a','b'] as const)('offers both hosted options to agent %s in individual Chat',agent=>{
 const chat=blankWorkspaceChat('project','chat',agent)
 const providers=(['ovhcloud','groq'] as const).map(provider=>({
  provider,label:hostedChatModels[provider].providerLabel,connected:true,models:[hostedChatModels[provider]],
 }))
 const noop=vi.fn()
 const render=()=>renderToStaticMarkup(<WorkspaceMenu open chat={chat} providers={providers} onClose={noop} onConfigure={noop}/>)
 expect(render()).toContain('<option value="ovhcloud">OVHcloud</option>')
 expect(render()).toContain('<option value="groq">Groq</option>')
 chat.workType='together'
 expect(render()).toContain('<option value="ovhcloud" disabled="">OVHcloud · individual Chat only</option>')
 expect(render()).toContain('<option value="groq" disabled="">Groq · individual Chat only</option>')
})
