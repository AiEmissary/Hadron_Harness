export type ContinuousProviders={a:'openaichatgpt'|'claudecode';b:'openaichatgpt'|'claudecode'}
/** Admission/storage bound, separate from the smaller per-provider working prompt. */
export const CONTINUOUS_INPUT_MAX_BYTES=256_000
export const CONTINUOUS_DEBATE_LEVELS=[
 {value:1,label:'Constructive'},
 {value:2,label:'Questioning'},
 {value:3,label:'Rigorous'},
 {value:4,label:'Challenging'},
 {value:5,label:'Adversarial'},
] as const
export type ContinuousDebateLevel=typeof CONTINUOUS_DEBATE_LEVELS[number]['value']
export function parseContinuousDebateLevel(value:unknown):ContinuousDebateLevel{
 if(value===undefined)return 1
 const level=CONTINUOUS_DEBATE_LEVELS.find(option=>option.value===value)
 if(!level)throw Error('Choose a debate intensity from 1 to 5')
 return level.value
}
export interface ContinuousChatInput {images?:import('./hadronImages.js').HadronImage[];
 /** Sent on start only; stored beside the session and never returned in its view. */
 documents?:import('./hadronDocuments.js').HadronDocument[];projectGrantId?:string;id:string;workspaceId:string;anchorMessageId:string;goal:string;models:{a:string;b:string};providers?:ContinuousProviders;maxTurns:number;maxSeconds:number;debateLevel?:ContinuousDebateLevel;continuationOf?:string;continuationInstruction?:string}
export interface ContinuousContinuationInput {images?:import('./hadronImages.js').HadronImage[];
 /** Omitted: the saved conversation's documents are kept. */
 documents?:import('./hadronDocuments.js').HadronDocument[];projectGrantId?:string;id:string;models:{a:string;b:string};providers?:ContinuousProviders;maxTurns:number;maxSeconds:number;debateLevel?:ContinuousDebateLevel;instruction?:string}
export interface ContinuousMemory {throughTurn:number;text:string}
export interface ContinuousChatHistory {memory?:ContinuousMemory;sourceId:string;turns:Array<{role:'a'|'b';text:string;provider?:'openaichatgpt'|'claudecode';model?:string}>;messages:Array<{afterTurn:number;text:string}>}
/** Host-built record of how a stopped conversation ended. Derived from saved rows without any model request;
 * it is never an agent-agreed summary. Absent while a worker may still be running. */
export interface ContinuousClosure {source:'host';stopReason:string;agreement:'confirmed'|'not_confirmed';
 lastPositions:Array<{role:'a'|'b';turn:number;excerpt:string}>;
 userMessages:Array<{id:string;afterTurn:number;status:'reply_followed'|'no_reply_after';excerpt:string}>;
 failedAttempts:number;folderToolEvents:number;note:string}
export interface ContinuousChatView {
 closure?:ContinuousClosure;
 folderActivity?:Array<{time:string;tool:string;state:string}>;
 memory?:ContinuousMemory;
 id:string;input:ContinuousChatInput;state:string;reason:string|null;revision:number;workersEnded:boolean;canResume:boolean;currentHost?:boolean;history?:ContinuousChatHistory;
 turns:Array<{kind?:'reply'|'memory';ordinal:number;role:'a'|'b';state:string;text:string|null;runId:string|null;errorCode?:string|null}>;
 messages:Array<{id:string;afterTurn:number;text:string}>;
}
export interface ContinuousChatApi {
 claudeModels():Promise<Array<{id:string;label:string}>>;
 start(input:ContinuousChatInput):Promise<ContinuousChatView>;
 continueSaved(id:string,input:ContinuousContinuationInput):Promise<ContinuousChatView>;
 status(id:string):Promise<ContinuousChatView>;
 check(workspace:string,id:string):Promise<ContinuousChatView|null>;
 list(workspace:string):Promise<Array<{id:string;goal:string;state:string}>>;
 pause(id:string):Promise<ContinuousChatView>;
 stop(id:string):Promise<ContinuousChatView>;
 resume(id:string,revision:number,extraTurns:number):Promise<ContinuousChatView>;
 inject(id:string,messageId:string,text:string):Promise<ContinuousChatView>;
}
