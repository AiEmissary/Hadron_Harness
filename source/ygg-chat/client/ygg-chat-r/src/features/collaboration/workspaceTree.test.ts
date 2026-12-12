import {expect,it} from 'vitest'
import type {WorkspaceMessage} from './unifiedWorkspace'
import {layoutWorkspaceTree,workspaceTreeCard} from './workspaceTree'

function message(id:string,parentId:string|null,agent?:WorkspaceMessage['agent']):WorkspaceMessage {
 return {id,parentId,agent,role:agent?'assistant':'user',text:id,state:'completed'}
}

it('has fixed author columns and fits multiple siblings in the same column without overlap',()=>{
 const {points,width}=layoutWorkspaceTree([
  message('question',null),message('another-root',null),
  message('left','question','a'),message('right','question','b'),
  message('joint','question','both'),message('alt-left','question','a'),
  message('left-follow-up','left'),message('alt-follow-up','alt-left'),
 ])
 const p=(id:string)=>points.get(id)!
 const centre=width/2
 for(const id of ['question','another-root','left-follow-up','alt-follow-up','joint'])expect(p(id).x).toBe(centre)
 expect(p('left').x).toBeLessThan(centre)
 expect(p('alt-left').x).toBe(p('left').x)
 expect(p('right').x-centre).toBe(centre-p('left').x)
 expect(p('alt-left').y-p('left').y).toBeGreaterThan(workspaceTreeCard.height)
 expect(p('alt-follow-up').y-p('left-follow-up').y).toBeGreaterThan(workspaceTreeCard.height)
 expect(p('left-follow-up').y).toBeGreaterThan(p('alt-left').y)
 expect([p('question').author,p('left').author,p('right').author,p('joint').author])
  .toEqual(['You','Agent A','Agent B','Agents A and B'])
})

it('uses one reply-only gradient by saved order, including a late fork near the top',()=>{
 const messages:WorkspaceMessage[]=[message('root',null)]
 for(let index=0;index<15;index++){
  if(index>0)messages.push(message(`question-${index}`,messages.at(-1)!.id))
  messages.push(message(`reply-${index}`,messages.at(-1)!.id,index%2===0?'a':'b'))
 }
 messages.push(message('late-fork','root','both'),message('unanswered','late-fork'))
 const {points}=layoutWorkspaceTree(messages)
 expect(points.get('reply-0')!.color).toBe('rgb(40, 105, 230)')
 expect(points.get('late-fork')!.color).toBe('rgb(203, 40, 45)')
 expect(points.get('late-fork')!.y).toBeLessThan(points.get('reply-14')!.y)
 const colours=messages.filter(item=>item.role==='assistant').map(item=>points.get(item.id)!.color)
 expect(new Set(colours).size).toBe(16)
 for(const item of messages.filter(item=>item.role==='user'))expect(points.get(item.id)!.color).toBe('#5d5d5d')
 const withoutQuestion=layoutWorkspaceTree(messages.slice(0,-1)).points
 expect(messages.filter(item=>item.role==='assistant').map(item=>withoutQuestion.get(item.id)!.color)).toEqual(colours)
})

it('keeps older replies with no recorded author in the centre',()=>{
 const saved={...message('legacy',null),role:'assistant'} as const
 const {points,width}=layoutWorkspaceTree([saved])
 expect(points.get('legacy')).toMatchObject({x:width/2,author:'Saved reply',color:'rgb(40, 105, 230)'})
})
