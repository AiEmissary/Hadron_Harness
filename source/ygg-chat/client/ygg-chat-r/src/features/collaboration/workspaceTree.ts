import type {WorkspaceMessage} from './unifiedWorkspace'

export const workspaceTreeCard = {width:156, height:66}
const laneSpacing = 172
const rowSpacing = 116
const center = 264
const width = center * 2
const questionColor = '#5d5d5d'
const replyPalette = [
 [40,105,230], [38,142,217], [18,170,176], [86,173,89],
 [193,185,41], [230,160,29], [237,116,44], [203,40,45],
]

function appearance(message:WorkspaceMessage, replyIndex:number, replyCount:number) {
 if(message.role==='user')return {lane:0,author:'You',color:questionColor,ink:'#fff'}
 const agent=message.agent??(message.origin?.kind==='shared'?'both':undefined)
 const lane=agent==='a'?-1:agent==='b'?1:0
 const author=agent==='a'?'Agent A':agent==='b'?'Agent B':agent==='both'?'Agents A and B':'Saved reply'
 const position=replyIndex*(replyPalette.length-1)/Math.max(1,replyCount-1)
 const low=Math.floor(position),high=Math.ceil(position)
 const rgb=replyPalette[low].map((value,index)=>Math.round(value+(replyPalette[high][index]-value)*(position-low)))
 const [r,g,b]=rgb.map(value=>{
  const srgb=value/255
  return srgb<=.04045?srgb/12.92:((srgb+.055)/1.055)**2.4
 })
 const luminance=.2126*r+.7152*g+.0722*b
 return {lane,author,color:`rgb(${rgb.join(', ')})`,ink:luminance>.179?'#000':'#fff'}
}

/** Keep each author in a fixed column. Extra nodes in a column use another row
 * at the same depth, so forks never displace the centre column or overlap. */
export function layoutWorkspaceTree(messages:readonly WorkspaceMessage[]) {
 const children=new Map<string|null,WorkspaceMessage[]>()
 const ids=new Set<string>()
 for(const message of messages){
  if(ids.has(message.id))throw Error('Duplicate conversation message')
  ids.add(message.id)
  const siblings=children.get(message.parentId)
  if(siblings)siblings.push(message)
  else children.set(message.parentId,[message])
 }
 const levels:WorkspaceMessage[][]=[]
 for(let level=children.get(null)??[];level.length;level=level.flatMap(message=>children.get(message.id)??[])){
  levels.push(level)
 }
 if(levels.reduce((size,level)=>size+level.length,0)!==messages.length)throw Error('Invalid conversation tree')

 // The saved message order is append order. Keep the palette independent of
 // the layout depth, selected path and viewport.
 const replyCount=messages.filter(message=>message.role==='assistant').length
 let replyIndex=0
 const styles=new Map(messages.map(message=>[
  message.id,appearance(message,message.role==='assistant'?replyIndex++:0,replyCount),
 ] as const))

 const points=new Map<string,{x:number;y:number;author:string;color:string;ink:string}>()
 let row=0
 for(const level of levels){
  const rowsByLane=[0,0,0]
  for(const message of level){
   const {lane,...style}=styles.get(message.id)!
   const rowInLevel=rowsByLane[lane+1]++
   points.set(message.id,{...style,x:center+lane*laneSpacing,y:36+(row+rowInLevel)*rowSpacing})
  }
  row+=Math.max(...rowsByLane)
 }
 return {points,width,height:Math.max(row,1)*rowSpacing}
}

export function workspaceTreeConnector(parent:{x:number;y:number},child:{x:number;y:number},zoom:number) {
 const start=(parent.y+workspaceTreeCard.height/2)*zoom,end=(child.y-workspaceTreeCard.height/2)*zoom
 const from=parent.x*zoom,to=child.x*zoom
 if(child.y-parent.y===rowSpacing){
  const middle=(start+end)/2
  return `M ${from} ${start} C ${from} ${middle}, ${to} ${middle}, ${to} ${end}`
 }
 // Run longer connectors through the gaps between columns to bypass other cards.
 const toward=child.x===center?(parent.x>center?1:-1):Math.sign(center-child.x)
 const gutter=(child.x+toward*laneSpacing/2)*zoom
 return `M ${from} ${start} v ${16*zoom} H ${gutter} V ${end-16*zoom} H ${to} V ${end}`
}
