import fs from 'node:fs/promises'
import path from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import type {ChildProcessWithoutNullStreams} from 'node:child_process'
import {animationBlocks,type AnimationLocator,type AnimationView} from '../../../shared/hadronAnimation.js'
import type {WorkspaceChat} from '../src/features/collaboration/unifiedWorkspace.js'

type WorkerOptions={executable:string;args:string[];cwd:string;env:NodeJS.ProcessEnv;signal:AbortSignal;consume(child:ChildProcessWithoutNullStreams):Promise<void>}
const hash=(text:string)=>createHash('sha256').update(text).digest('hex')
/** Only saved, authorised assistant messages become artifacts. The renderer never supplies a path or executable scene. */
export class HadronAnimationHost {
 private child?:ChildProcessWithoutNullStreams
 private abort?:AbortController
 private run?:Promise<void>
 private ready?:Promise<void>
 private starting?:Promise<void>
 private origin=''
 private pending=new Map<string,{resolve(value:any):void;reject(error:Error):void;timer:ReturnType<typeof setTimeout>}>()
 constructor(private deps:{runtime:string;dataRoot:string;executable:string;load(owner:string,chatId:string):{chat:WorkspaceChat}|null;worker(options:WorkerOptions):Promise<void>}){}
 private selection(owner:string,input:AnimationLocator){
  if(!input||typeof input.chatId!=='string'||input.chatId.length>160||typeof input.messageId!=='string'||input.messageId.length>256||!Number.isInteger(input.index)||input.index<0||input.index>3)throw Error('Choose a saved animation')
  const chat=this.deps.load(owner,input.chatId)?.chat
  const message=chat?.messages.find(message=>message.id===input.messageId)
  if(!chat||!message||message.role!=='assistant'||message.state!=='completed')throw Error('The completed animation is still being saved. Try opening its preview again shortly.')
  const animation=animationBlocks(message.text)[input.index]
  if(!animation)throw Error('This saved reply has no usable animation')
  return {artifactId:hash(JSON.stringify([owner,chat.projectId,chat.id,message.id,input.index,animation.source])),scope:{projectId:hash(owner+'\0'+chat.projectId),chatId:hash(owner+'\0'+chat.id)},scene:animation.scene}
 }
 private start(){
  if(this.starting)return this.starting
  this.starting=this.launch().finally(()=>{this.starting=undefined})
  return this.starting
 }
 private async launch(){
  if(this.ready)return this.ready
  await fs.access(path.join(this.deps.runtime,'bridge-server.mjs')).catch(()=>{throw Error('The local animation runtime is not installed on this computer. Your animation recipe stays saved in the reply.')})
  await fs.access(path.join(this.deps.runtime,'dist','embed.html')).catch(()=>{throw Error('The local animation preview needs its setup updated. Your animation recipe is saved.')})
  this.abort=new AbortController()
  this.ready=new Promise<void>((resolve,reject)=>{
   let buffer='',settled=false
   const timeout=setTimeout(()=>{reject(Error('Local animation preview did not start. Your scene is saved.'));this.abort?.abort()},15000)
   const fail=(error:Error)=>{clearTimeout(timeout);if(!settled)reject(error);for(const item of this.pending.values()){clearTimeout(item.timer);item.reject(error)}this.pending.clear()}
   const env:NodeJS.ProcessEnv={SystemRoot:process.env.SystemRoot,WINDIR:process.env.WINDIR,PATH:process.env.PATH,TEMP:path.join(this.deps.dataRoot,'temp'),TMP:path.join(this.deps.dataRoot,'temp'),ELECTRON_RUN_AS_NODE:'1',HADRON_ANIMATION_DATA:this.deps.dataRoot}
   this.run=fs.mkdir(env.TEMP!,{recursive:true}).then(()=>this.deps.worker({executable:this.deps.executable,args:[path.join(this.deps.runtime,'bridge-server.mjs')],cwd:this.deps.runtime,env,signal:this.abort!.signal,
    consume:child=>new Promise<void>(closed=>{
     this.child=child;child.stderr.on('data',()=>{});child.stdout.on('data',chunk=>{
      buffer+=chunk.toString('utf8');if(buffer.length>500000){fail(Error('Animation host returned an invalid control message'));this.abort?.abort();return}
      let end:number;while((end=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,end);buffer=buffer.slice(end+1)
       try{const value=JSON.parse(line)
        if(value.type==='ready'&&value.version===1&&/^http:\/\/127\.0\.0\.1:\d+$/.test(value.origin)&&!settled){this.origin=value.origin;settled=true;clearTimeout(timeout);resolve();continue}
        const pending=this.pending.get(value.requestId);if(pending){this.pending.delete(value.requestId);clearTimeout(pending.timer);value.error?pending.reject(Error(value.error)):pending.resolve(value.result)}
       }catch{fail(Error('Animation host protocol failed'));this.abort?.abort()}
      }
     });child.once('error',error=>fail(error));child.once('close',()=>{fail(Error('Local animation preview closed. Reopen the saved preview to reconnect.'));this.child=undefined;closed()})
    })})).catch(error=>{fail(error instanceof Error?error:Error('Animation host failed'))}).finally(()=>{this.ready=undefined;this.run=undefined;this.origin=''})
  })
  return this.ready
 }
 private async call(method:string,selection:ReturnType<HadronAnimationHost['selection']>):Promise<any>{
  await this.start()
  if(!this.child?.stdin.writable)throw Error('Animation host is unavailable')
  const requestId=randomUUID()
  return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.pending.delete(requestId);reject(Error('Animation status could not be confirmed. It will not be started twice. Reopen the saved preview.'))},15000);this.pending.set(requestId,{resolve,reject,timer});this.child!.stdin.write(JSON.stringify({requestId,method,...selection})+'\n',error=>{if(error){clearTimeout(timer);this.pending.delete(requestId);reject(error)}})})
 }
 async request(owner:string,input:AnimationLocator,method:'prepare'|'render'|'status'|'cancel'):Promise<AnimationView>{
  const selected=this.selection(owner,input)
  const prepared=await this.call('prepare',selected)
  const result=method==='prepare'?prepared:await this.call(method,selected)
  // Re-check archive authority after asynchronous work, including moved/deleted chats.
  if(this.selection(owner,input).artifactId!==selected.artifactId)throw Error('The saved animation changed; reopen its preview')
  if(result.id!==selected.artifactId||typeof result.url!=='string'||!result.url.startsWith(this.origin+'/embed/'))throw Error('Animation preview identity changed')
  return result
 }
 async video(owner:string,input:AnimationLocator):Promise<string>{
  const selected=this.selection(owner,input);await this.call('prepare',selected)
  const result=await this.call('file',selected)
  if(typeof result.jobId!=='string'||!/^[a-f0-9-]{36}$/.test(result.jobId)||this.selection(owner,input).artifactId!==selected.artifactId)throw Error('Saved video is unavailable')
  const file=path.join(this.deps.dataRoot,'outputs','animation',result.jobId,'video.mp4'),stat=await fs.lstat(file)
  if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size>256*1024*1024)throw Error('Expected a completed local animation video')
  return file
 }
 async shutdown(){this.abort?.abort();await this.starting?.catch(()=>{});this.abort?.abort();await this.run}
}
