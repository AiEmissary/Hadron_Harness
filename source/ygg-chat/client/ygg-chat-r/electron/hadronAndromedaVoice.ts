import {spawn,type ChildProcessWithoutNullStreams} from 'child_process'
import {createHash} from 'crypto'
import fs from 'fs'
import os from 'os'
import path from 'path'
import {hadronSpokenPhrases} from '../../../shared/hadronStopReason.js'

/**
 * Speaks Hadron's fixed alert sentences in Andromeda2's voice.
 *
 * Andromeda2 is only read: its settings, reference recording and speech helper script are used as they are, in a
 * separate process Hadron starts and stops itself. Nothing in Andromeda2 is written, and its own running voice is
 * never touched. Each sentence is made once and kept in Hadron's own cache, so later alerts play at once.
 */
export interface AndromedaVoiceSettings {
 root:string;pythonBin:string;script:string;referenceAudioPath:string;referenceTextPath:string;
 model:string;vocoder:string;device:string;nfeStep:number;speed:number;targetRms:number;crossFadeDuration:number;cfgStrength:number;swaySamplingCoef:number;
}
export interface AndromedaVoiceStatus {available:boolean;reason?:string;prepared:number;total:number;preparing:boolean}

const LOAD_TIMEOUT_MS=300_000,PHRASE_TIMEOUT_MS=180_000,IDLE_SHUTDOWN_MS=30_000

export function andromedaConfigPath(){
 return process.env.HADRON_ANDROMEDA_CONFIG?.trim()||path.join(os.homedir(),'Desktop','Andromeda2','config','andromeda.config.json')
}
export function readAndromedaVoice(configPath=andromedaConfigPath()):AndromedaVoiceSettings|{error:string}{
 let cfg:any
 try{cfg=JSON.parse(fs.readFileSync(configPath,'utf8'))}catch{return {error:'Andromeda2 settings were not found'}}
 const v=cfg?.voiceTts
 if(!v||typeof v!=='object'||v.enabled!==true)return {error:'Andromeda2 voice is switched off in its settings'}
 const root=path.resolve(path.dirname(configPath),'..')
 const settings:AndromedaVoiceSettings={
  root,pythonBin:String(v.pythonBin||''),script:path.join(root,'services','voice_prep_service','src','local_tts_daemon.py'),
  referenceAudioPath:String(v.referenceAudioPath||''),referenceTextPath:String(v.referenceTextPath||''),
  model:String(v.model||'F5TTS_v1_Base'),vocoder:String(v.vocoderName||'vocos'),
  // The processor by default: Andromeda2's own live voice keeps the graphics card. Same model and reference, made once.
  device:process.env.HADRON_ANDROMEDA_VOICE_DEVICE?.trim()||'cpu',
  nfeStep:Math.max(4,Math.min(Math.trunc(Number(v.nfeStep||32)),64)),speed:Math.max(0.3,Math.min(Number(v.speed||1),2)),
  targetRms:Number(v.targetRms||0.1),crossFadeDuration:Number(v.crossFadeDuration||0.15),cfgStrength:Number(v.cfgStrength||2),swaySamplingCoef:Number(v.swaySamplingCoef||-1),
 }
 for(const [name,file] of [['Python',settings.pythonBin],['speech helper',settings.script],['reference recording',settings.referenceAudioPath],['reference text',settings.referenceTextPath]] as const)
  if(!file||!fs.existsSync(file))return {error:`Andromeda2 ${name} is missing`}
 return settings
}

/** Same spelling change Andromeda2 makes before speaking, so names sound the same. */
const spoken=(text:string)=>text.replace(/\bandromeda\b/gi,'An-dromeda')

export class AndromedaVoice {
 private phrases:Set<string>
 private settings?:AndromedaVoiceSettings
 private identity=''
 private error?:string
 private preparing?:Promise<void>
 private child?:ChildProcessWithoutNullStreams
 constructor(private cacheDir:string,private log:(event:string,detail?:unknown)=>void=()=>{},private configPath=andromedaConfigPath()){
  this.phrases=new Set(hadronSpokenPhrases())
 }
 /** Settings are re-read each time, so a change in Andromeda2 (a new reference recording) makes new clips. */
 private refresh():boolean{
  const settings=readAndromedaVoice(this.configPath)
  if('error' in settings){this.settings=undefined;this.error=settings.error;return false}
  const hash=createHash('sha256')
  hash.update(JSON.stringify({...settings,root:undefined,pythonBin:undefined,script:undefined,device:undefined}))
  for(const file of [settings.referenceAudioPath,settings.referenceTextPath])hash.update(fs.readFileSync(file))
  this.settings=settings;this.identity=hash.digest('hex').slice(0,24);this.error=undefined
  return true
 }
 private clipPath(text:string){return path.join(this.cacheDir,this.identity,createHash('sha256').update(text).digest('hex').slice(0,32)+'.wav')}
 status():AndromedaVoiceStatus{
  const total=this.phrases.size
  if(!this.refresh())return {available:false,reason:this.error,prepared:0,total,preparing:false}
  const prepared=[...this.phrases].filter(text=>fs.existsSync(this.clipPath(text))).length
  return {available:true,prepared,total,preparing:!!this.preparing}
 }
 /** The prepared recording of one of Hadron's fixed sentences, or null (Hadron then uses the Windows voice). */
 clip(text:string):Uint8Array|null{
  if(typeof text!=='string'||!this.phrases.has(text))throw Error('Hadron only speaks its own alert sentences')
  if(!this.refresh())return null
  const file=this.clipPath(text)
  if(fs.existsSync(file))return new Uint8Array(fs.readFileSync(file))
  void this.prepare()
  return null
 }
 /** Make any missing clips in the background. One helper process, closed again when finished to free its memory. */
 prepare():Promise<void>{
  if(this.preparing)return this.preparing
  if(!this.refresh())return Promise.resolve()
  const missing=[...this.phrases].filter(text=>!fs.existsSync(this.clipPath(text)))
  if(!missing.length)return Promise.resolve()
  this.preparing=this.make(missing).catch(error=>this.log('andromeda-voice-failed',{error:error instanceof Error?error.message:String(error)})).finally(()=>{this.preparing=undefined;this.close()})
  return this.preparing
 }
 private async make(texts:string[]){
  const settings=this.settings!,identity=this.identity
  fs.mkdirSync(path.join(this.cacheDir,identity),{recursive:true})
  const child=spawn(settings.pythonBin,[settings.script,'--model',settings.model,'--device',settings.device,'--vocoder',settings.vocoder],{cwd:settings.root,windowsHide:true,stdio:['pipe','pipe','pipe']})
  this.child=child
  try{if(child.pid)os.setPriority(child.pid,os.constants.priority.PRIORITY_BELOW_NORMAL)}catch{/* Priority is a courtesy only. */}
  let buffer=''
  const waiting=new Map<string,(value:any)=>void>()
  let ready:((value:any)=>void)|undefined
  child.stdout.setEncoding('utf8')
  child.stdout.on('data',(chunk:string)=>{
   buffer+=chunk
   for(let index=buffer.indexOf('\n');index>=0;index=buffer.indexOf('\n')){
    const line=buffer.slice(0,index).trim();buffer=buffer.slice(index+1)
    if(!line.startsWith('{'))continue
    let message:any;try{message=JSON.parse(line)}catch{continue}
    if(message.type==='ready'){ready?.(message);ready=undefined}
    else if(typeof message.id==='string'){waiting.get(message.id)?.(message);waiting.delete(message.id)}
   }
  })
  child.stderr.on('data',()=>{/* Model progress output; not needed. */})
  const ended=new Promise<never>((_resolve,reject)=>{child.once('error',reject);child.once('exit',code=>reject(Error('Andromeda2 speech helper closed ('+code+')')))})
  ended.catch(()=>{})
  const within=<T>(promise:Promise<T>,ms:number,what:string)=>Promise.race([promise,ended,new Promise<never>((_resolve,reject)=>setTimeout(()=>reject(Error(what+' took too long')),ms))])
  const loaded=await within(new Promise<any>(resolve=>{ready=resolve}),LOAD_TIMEOUT_MS,'Loading Andromeda2 voice')
  if(!loaded?.success)throw Error('Andromeda2 voice could not load: '+(loaded?.reason||'unknown'))
  this.log('andromeda-voice-loaded',{loadMs:loaded.loadMs,missing:texts.length})
  for(const [index,text] of texts.entries()){
   if(this.identity!==identity)return // Andromeda2's voice changed while preparing; the next request starts again.
   const target=this.clipPath(text),partial=target+'.partial.wav',id='hadron-'+Date.now()+'-'+index
   const result=await within(new Promise<any>(resolve=>{waiting.set(id,resolve);child.stdin.write(JSON.stringify({id,action:'synthesize',payload:{
    requestId:id,referenceAudioPath:settings.referenceAudioPath,referenceTextPath:settings.referenceTextPath,text:spoken(text),outputPath:partial,
    nfeStep:settings.nfeStep,speed:settings.speed,removeSilence:false,targetRms:settings.targetRms,crossFadeDuration:settings.crossFadeDuration,
    cfgStrength:settings.cfgStrength,swaySamplingCoef:settings.swaySamplingCoef,
   }})+'\n')}),PHRASE_TIMEOUT_MS,'Speaking a sentence')
   if(!result?.success||!fs.existsSync(partial)){try{fs.rmSync(partial,{force:true})}catch{};this.log('andromeda-voice-phrase-failed',{reason:result?.reason});continue}
   fs.renameSync(partial,target)
  }
  this.log('andromeda-voice-prepared',{count:texts.length})
 }
 close(){
  const child=this.child;this.child=undefined
  if(!child||child.exitCode!==null)return
  try{child.stdin.write(JSON.stringify({id:'hadron-shutdown',action:'shutdown'})+'\n')}catch{}
  setTimeout(()=>{if(child.exitCode===null)try{child.kill()}catch{}},IDLE_SHUTDOWN_MS).unref()
 }
}
