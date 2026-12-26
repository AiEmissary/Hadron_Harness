import type {WorkspaceMessage} from './unifiedWorkspace'
import type {ProposalSessionStatus} from '../../../../../shared/collaboration'
const tools:Record<string,string>={project_list:'List project folder',project_search:'Search project',project_read:'Read project file',read_file:'Read file',read_files:'Read files',glob:'Find files',ripgrep:'Search files',edit_file:'Edit file',multi_edit:'Edit files',create_file:'Create file',delete_file:'Delete file',powershell:'Run PowerShell command',bash:'Run command',web_read:'Read web page',web_search:'Search web',animation_schema:'Read animation guide',animation_validate:'Validate animation scene'}
const states:Record<string,string>={created:'Waiting',reserved:'Waiting',queued:'Waiting',pending:'Waiting',running:'Working',completed:'Completed',failed:'Not finished',error:'Not finished',cancelled:'Not finished · Stopped',aborted:'Not finished · Stopped',started:'Started',stopping:'Stopping',interrupted:'Not finished · Interrupted'}
const replyState=(status:string)=>status==='completed'?'Reply finished':states[status]??'Waiting'
const operationStates:Record<string,string>={...states,failed:'Failed',error:'Failed',cancelled:'Cancelled',aborted:'Cancelled',interrupted:'Interrupted'}
/** Public status and operation receipts only; never provider thinking blocks. */
export function workspaceActivity(events:ReadonlyArray<{time:string;tool:string;state:string}>=[],agents:ReadonlyArray<{id:string;status:string}>=[]):NonNullable<WorkspaceMessage['activity']>{
 return [...agents.map(agent=>({label:`Agent ${agent.id.toUpperCase()}: ${replyState(agent.status)}`,state:replyState(agent.status)})),...events.slice(-80).filter(event=>/^[a-zA-Z0-9_.:-]{1,80}$/.test(event.tool)).map(event=>({time:event.time,label:tools[event.tool]??event.tool.replaceAll('_',' '),state:operationStates[event.state]??'Reported'}))]
}
export function sharedWorkspaceActivity(status:ProposalSessionStatus){
 const workflow=status.collaboration,phase=workflow?.phase
 const labels:Record<string,string>={proposals:'Preparing independent answers',reviews:'Cross-reviewing answers',verification:'Checking evidence',synthesis:'Combining answers',finished:'Joint reply finished'}
 const stages=workflow?.stages.filter(stage=>phase==='reviews'?stage.id==='review_a'||stage.id==='review_b':phase==='synthesis'?stage.id==='final':phase==='verification'?stage.id==='verification':false)??[]
 const ended=['failed','cancelled','interrupted'].includes(status.status)
 const stoppedLabels:Record<string,string>={proposals:'Collaboration stopped during initial replies',reviews:'Collaboration stopped during review',verification:'Collaboration stopped during verification',synthesis:'Collaboration stopped while combining replies',finished:'Collaboration stopped'}
 const phaseLabel=phase&&ended?(phase==='proposals'&&status.participants.every(participant=>participant.status==='completed')?'Collaboration stopped before cross-review':stoppedLabels[phase]):phase==='proposals'&&workflow?.implementationResumed?'Agent A resumed from saved work':phase?labels[phase]:undefined
 const stageStatus=(state:string)=>ended&&['reserved','created','queued','pending','running','stopping'].includes(state)?'aborted':state
 return [...(phaseLabel?[{label:phaseLabel,state:replyState(status.status)}]:[]),...workspaceActivity([...(workflow?.folderActivity??[]),...(workflow?.toolActivity??[])],stages.length?stages.map(stage=>({id:stage.participantId,status:stageStatus(stage.status)})):status.participants.map(participant=>({...participant,status:stageStatus(participant.status)})))]
}
