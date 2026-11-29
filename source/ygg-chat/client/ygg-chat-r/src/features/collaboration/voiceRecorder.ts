import {encodeVoice} from '../../../scripts/animation/lib/voice.mjs'
// Runs in the audio thread; capture is scheduled and stopped at exact sample boundaries.
export const voiceWorkletSource=`class HadronVoiceCapture extends AudioWorkletProcessor {
 constructor(){super();this.start=-1;this.limit=0;this.count=0;this.buffer=[];this.done=false;this.port.onmessage=({data})=>{if(data.type==='start'){this.start=data.at;this.limit=data.frames;}if(data.type==='stop')this.finish();};}
 flush(){if(this.buffer.length){const samples=Float32Array.from(this.buffer);this.port.postMessage({type:'samples',samples},[samples.buffer]);this.buffer=[];}}
 finish(){if(this.done)return;this.done=true;this.flush();this.port.postMessage({type:'done',frames:this.count});}
 process(inputs,outputs){if(this.done)return false;const channels=inputs[0];const length=outputs[0]?.[0]?.length??channels?.[0]?.length??128;if(this.start>=0){for(let i=0;i<length;i++){if(currentFrame+i<this.start)continue;if(this.count>=this.limit){this.finish();return false;}let value=0;for(const channel of channels??[])value+=channel[i]??0;this.buffer.push(channels?.length?value/channels.length:0);this.count++;if(this.buffer.length>=2048)this.flush();}}return true;}
}registerProcessor('hadron-voice-capture',HadronVoiceCapture);`
export type VoiceRecordState={phase:'permission'|'countdown'|'recording'|'saving'|'idle';count?:number;seconds?:number;error?:string}
export class VoiceRecorder {
 private stream?:MediaStream
 private context?:AudioContext
 private node?:AudioWorkletNode
 private source?:MediaStreamAudioSourceNode
 private gain?:GainNode
 private frame?:number
 private timer?:ReturnType<typeof setTimeout>
 private disposed=false
 private started=false
 private ended=false
 private chunks:Float32Array[]=[]
 private startAt=0
 private lastDisplay=-1
 constructor(private deps:{seconds:number;fps:number;state(value:VoiceRecordState):void;control(type:'reset'|'frame'|'stop',frame?:number):void|Promise<void>;save(bytes:Uint8Array):Promise<void>}){}
 async start(){
  this.deps.state({phase:'permission'})
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false})
   if(this.disposed){stream.getTracks().forEach(track=>track.stop());return}
   this.stream=stream;for(const track of stream.getTracks())track.onended=()=>this.fail('The microphone disconnected. The previous take is still saved.')
   const context=new AudioContext({sampleRate:48000});this.context=context
   const url=URL.createObjectURL(new Blob([voiceWorkletSource],{type:'text/javascript'}))
   try{await context.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
   if(this.disposed)return
   this.node=new AudioWorkletNode(context,'hadron-voice-capture',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]})
   this.source=context.createMediaStreamSource(stream);this.gain=context.createGain();this.gain.gain.value=0
   this.source.connect(this.node);this.node.connect(this.gain);this.gain.connect(context.destination)
   this.node.port.onmessage=event=>{if(this.disposed||this.ended)return;if(event.data.type==='samples')this.chunks.push(event.data.samples);if(event.data.type==='done')void this.finish()}
   this.node.onprocessorerror=()=>this.fail('The microphone recording failed. The previous take is still saved.')
   await context.resume();if(this.disposed)return
   await this.deps.control('reset');if(!this.disposed)this.countdown(3)
  }catch(error){if(!this.disposed)this.fail((error as Error).name==='NotAllowedError'?'Microphone access was denied. Allow Hadron in Windows microphone settings, then try again.':(error as Error).name==='NotFoundError'?'No microphone was found. Connect one and try again.':'Recording could not start. '+(error as Error).message)}
 }
 private countdown(count:number){
  if(this.disposed)return
  if(count){this.deps.state({phase:'countdown',count});this.timer=setTimeout(()=>this.countdown(count-1),1000);return}
  const context=this.context!;this.startAt=Math.ceil(context.currentTime*context.sampleRate)+Math.ceil(context.sampleRate*.15);this.started=true
  this.node!.port.postMessage({type:'start',at:this.startAt,frames:Math.round(this.deps.seconds*context.sampleRate)})
  this.deps.state({phase:'recording',seconds:0});this.tick()
 }
 private tick=()=>{
  if(this.disposed||this.ended)return
  const seconds=Math.max(0,this.context!.currentTime-this.startAt/this.context!.sampleRate)
  this.deps.control('frame',Math.min(Math.round(this.deps.seconds*this.deps.fps)-1,Math.floor(seconds*this.deps.fps)))
  const display=Math.floor(seconds);if(display!==this.lastDisplay){this.lastDisplay=display;this.deps.state({phase:'recording',seconds:Math.min(seconds,this.deps.seconds)})}
  this.frame=requestAnimationFrame(this.tick)
 }
 stop(){if(!this.started){this.dispose();this.deps.state({phase:'idle'});return}this.node?.port.postMessage({type:'stop'})}
 private async finish(){
  if(this.ended||this.disposed)return;this.ended=true
  const sampleRate=this.context!.sampleRate;this.release();this.deps.control('stop')
  try{const bytes=encodeVoice(this.chunks,sampleRate);this.chunks=[];this.deps.state({phase:'saving'});await this.deps.save(bytes);if(!this.disposed)this.deps.state({phase:'idle'})}
  catch(error){if(!this.disposed)this.deps.state({phase:'idle',error:'Voice was not saved. '+(error as Error).message+' The previous take is still available.'})}
 }
 private fail(error:string){this.dispose();this.deps.state({phase:'idle',error})}
 private release(){
  if(this.frame!==undefined)cancelAnimationFrame(this.frame);if(this.timer)clearTimeout(this.timer)
  for(const track of this.stream?.getTracks()??[]){track.onended=null;track.stop()}
  this.source?.disconnect();this.node?.disconnect();this.gain?.disconnect();void this.context?.close().catch(()=>{})
 }
 dispose(){this.disposed=true;this.release();this.chunks=[];this.deps.control('stop')}
}
