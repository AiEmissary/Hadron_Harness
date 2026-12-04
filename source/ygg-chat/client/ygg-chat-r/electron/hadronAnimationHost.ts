import fs from 'node:fs/promises'
import path from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import type {ChildProcessWithoutNullStreams} from 'node:child_process'
import {animationBlocks,type AnimationCheck,type AnimationLocator,type AnimationView} from '../../../shared/hadronAnimation.js'
import {parseHadronImages} from '../../../shared/hadronImages.js'
import {isHostedChatProvider} from '../../../shared/hadronProviders.js'
import type {WorkspaceChat} from '../src/features/collaboration/unifiedWorkspace.js'
import {inspectVoice} from '../scripts/animation/lib/voice.mjs'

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
  if(isHostedChatProvider(message.provider))throw Error('Hosted chat replies can only be displayed as text.')
  const animation=animationBlocks(message.text)[input.index]
  if(!animation)throw Error('This saved reply has no usable animation')
  const identity=(item:typeof message,index:number,source:string)=>hash(JSON.stringify([owner,chat.projectId,chat.id,item.id,index,source]))
  const ancestors:Array<{artifactId:string}>=[],seen=new Set<string>();let parent=message.parentId
  while(parent&&ancestors.length<64&&!seen.has(parent)){
   seen.add(parent);const previous=chat.messages.find(item=>item.id===parent);if(!previous)break;parent=previous.parentId
   if(previous.role!=='assistant'||previous.state!=='completed'||isHostedChatProvider(previous.provider))continue
   const older=animationBlocks(previous.text)[input.index];if(!older||older.scene.dimension!==animation.scene.dimension)continue
   const ids=new Set(older.scene.nodes.map(node=>node.id)),common=animation.scene.nodes.filter(node=>ids.has(node.id)).length
   if(common<Math.max(older.scene.nodes.length,animation.scene.nodes.length)*.5)continue
   ancestors.push({artifactId:identity(previous,input.index,older.source)})
  }
  return {artifactId:identity(message,input.index,animation.source),scope:{projectId:hash(owner+'\0'+chat.projectId),chatId:hash(owner+'\0'+chat.id)},scene:animation.scene,ancestors}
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
 private async call(method:string,selection:ReturnType<HadronAnimationHost['selection']>,extra:Record<string,unknown>={},timeoutMs=15000):Promise<any>{
  await this.start()
  if(!this.child?.stdin.writable)throw Error('Animation host is unavailable')
  const requestId=randomUUID()
  return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.pending.delete(requestId);reject(Error('Animation status could not be confirmed. It will not be started twice. Reopen the saved preview.'))},timeoutMs);this.pending.set(requestId,{resolve,reject,timer});this.child!.stdin.write(JSON.stringify({requestId,method,...selection,...extra})+'\n',error=>{if(error){clearTimeout(timer);this.pending.delete(requestId);reject(error)}})})
 }
 async voice(owner:string,input:AnimationLocator,bytes:Uint8Array):Promise<AnimationView>{
  const selected=this.selection(owner,input),info=inspectVoice(bytes)
  if(info.seconds>selected.scene.seconds+.05)throw Error('The voice recording is longer than this animation')
  await this.call('prepare',selected)
  const takeId=randomUUID(),directory=path.join(this.deps.dataRoot,'animation-voices',selected.artifactId)
  await fs.mkdir(directory,{recursive:true})
  if(this.selection(owner,input).artifactId!==selected.artifactId)throw Error('Animation changed while saving voice')
  await fs.writeFile(path.join(directory,takeId+'.wav'),bytes,{flag:'wx'})
  return this.call('voice-set',selected,{voice:{artifactId:selected.artifactId,takeId,sha256:createHash('sha256').update(bytes).digest('hex'),...info}})
 }
 async keepVoice(owner:string,input:AnimationLocator):Promise<AnimationView>{const selected=this.selection(owner,input);await this.call('prepare',selected);return this.call('voice-keep',selected)}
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
 /** Contact sheet of four rendered moments, validated as a Hadron JPEG attachment before it reaches the renderer. */
 async check(owner:string,input:AnimationLocator):Promise<AnimationCheck>{
  const selected=this.selection(owner,input);await this.call('prepare',selected)
  const result=await this.call('check',selected,{},170000)
  if(this.selection(owner,input).artifactId!==selected.artifactId)throw Error('The saved animation changed; check it again')
  if(!Array.isArray(result?.seconds)||result.seconds.length<1||result.seconds.length>4||!result.seconds.every((n:unknown)=>typeof n==='number'&&Number.isFinite(n)))throw Error('The animation check returned invalid timing')
  parseHadronImages([{id:'animation-check',name:'animation-check.jpg',dataUrl:result.dataUrl}])
  return {dataUrl:result.dataUrl,seconds:result.seconds}
 }
 async shutdown(){this.abort?.abort();await this.starting?.catch(()=>{});this.abort?.abort();await this.run}
}
