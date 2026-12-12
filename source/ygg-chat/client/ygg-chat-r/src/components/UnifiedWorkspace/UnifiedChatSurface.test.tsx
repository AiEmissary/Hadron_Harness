import {expect,it,vi} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {UnifiedChatSurface} from './UnifiedChatSurface'
import {blankWorkspaceChat} from '../../features/collaboration/unifiedWorkspace'
import {workspaceActivity} from '../../features/collaboration/workspaceActivity'
import {HADRON_JOB_TIME_LIMIT,HADRON_NEEDS_USER_PREFIX} from '../../../../../shared/hadronWorkOutcome'
it('offers a collapsed activity disclosure containing public tool receipts',()=>{
 const chat=blankWorkspaceChat('project','chat');chat.selectedId='answer'
 chat.messages=[{id:'answer',parentId:null,role:'assistant',agent:'a',text:'Done.',state:'completed',activity:workspaceActivity([{time:'2026-11-11T22:00:00Z',tool:'edit_file',state:'completed'}],[{id:'a',status:'completed'}])}]
 const noop=vi.fn(),html=renderToStaticMarkup(<UnifiedChatSurface chat={chat} providers={[]} help={<span>Help</span>} canSend={false} onDraft={noop} onSend={noop} onStop={noop} onConfigure={noop} onFile={noop} onFolder={noop} onLatest={noop} onSelect={noop} onSelection={noop} onMessageAction={noop} onScroll={noop}/> )
 expect(html).toContain('<details class="hadron-v2-activity">')
 expect(html).toContain('Activity and progress');expect(html).toContain('Edit file');expect(html).toContain('Agent A: Reply finished')
 expect(html).not.toContain('<details open')
})

it('offers the folder picker from a saved folder-access blocker',()=>{
 const chat=blankWorkspaceChat('project','chat')
 chat.selectedId='answer'
 const saved=`Agent A is waiting for you. ${HADRON_NEEDS_USER_PREFIX} It needs: Access to the runtime directory.`
 chat.messages=[{id:'answer',parentId:null,role:'assistant',agent:'both',text:saved,state:'failed'}]
 const noop=vi.fn()
 const html=renderToStaticMarkup(<UnifiedChatSurface chat={chat} providers={[]} help={<span>Help</span>} canSend={false} onDraft={noop} onSend={noop} onStop={noop} onConfigure={noop} onFile={noop} onFolder={noop} onLatest={noop} onSelect={noop} onSelection={noop} onMessageAction={noop} onScroll={noop}/>)
 expect(html).toContain('Waiting for your response')
 expect(html).not.toContain('Should I continue?')
 expect(html).toContain('Add folder access')
})

it.each(['completed','failed'] as const)('distinguishes a completed reply from a timed-out report (%s)',state=>{
 const chat=blankWorkspaceChat('project','chat')
 chat.selectedId='answer'
 chat.messages=[{id:'answer',parentId:null,role:'assistant',agent:'a',text:state==='failed'?HADRON_JOB_TIME_LIMIT+' Recent tool results saved.':'I finished the review.',state}]
 const noop=vi.fn()
 const html=renderToStaticMarkup(<UnifiedChatSurface chat={chat} providers={[]} help={<span>Help</span>} canSend={false} onDraft={noop} onSend={noop} onStop={noop} onConfigure={noop} onFile={noop} onFolder={noop} onLatest={noop} onSelect={noop} onSelection={noop} onMessageAction={noop} onScroll={noop}/>)
 if(state==='completed'){expect(html).toContain('✓ Done');expect(html).not.toContain('Should I continue?')}
 else{expect(html).toContain('Time limit reached');expect(html).toContain('Should I continue?');expect(html).not.toContain('✓ Done')}
})

it('displays hosted replies as plain text even when a reply contains a visual block',()=>{
 const chat=blankWorkspaceChat('project','chat')
 chat.selectedId='answer'
 const text='\x60\x60\x60svg\n<svg xmlns="http://www.w3.org/2000/svg"><circle cx="5" cy="5" r="4"/></svg>\n\x60\x60\x60'
 chat.messages=[{id:'answer',parentId:null,role:'assistant',agent:'a',provider:'ovhcloud',text,state:'completed'}]
 const noop=vi.fn()
 const html=renderToStaticMarkup(<UnifiedChatSurface chat={chat} providers={[]} help={<span>Help</span>} canSend={false} onDraft={noop} onSend={noop} onStop={noop} onConfigure={noop} onFile={noop} onFolder={noop} onLatest={noop} onSelect={noop} onSelection={noop} onMessageAction={noop} onScroll={noop}/>)
 expect(html).toContain('&lt;svg xmlns=')
 expect(html).not.toContain('Open visual preview')
})
