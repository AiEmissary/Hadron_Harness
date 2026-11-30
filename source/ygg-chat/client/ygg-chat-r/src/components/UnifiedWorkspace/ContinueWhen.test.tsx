import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it,vi} from 'vitest'
import {ContinueWhen} from './ContinueWhen'
import {blankWorkspaceChat} from '../../features/collaboration/unifiedWorkspace'
it('keeps the waiting controls out of ordinary chats and explains the different retry conditions on a failure',()=>{
 const chat=blankWorkspaceChat('project','chat'),onContinue=vi.fn(async()=>{})
 expect(renderToStaticMarkup(<ContinueWhen chat={chat} onContinue={onContinue}/>)).toBe('')
 chat.messages=[{id:'failed',parentId:null,role:'assistant',state:'failed',text:'Provider quota reached.'}]
 const html=renderToStaticMarkup(<ContinueWhen chat={chat} onContinue={onContinue}/>)
 expect(html).toContain('Continue when');expect(html).toContain('retry every 30 minutes');expect(html).toContain('Context is shortened');expect(html).toContain('Hadron must be open');expect(html).not.toContain('Cancel continuation')
})
