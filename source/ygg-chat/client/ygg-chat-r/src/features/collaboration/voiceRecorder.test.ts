import {expect,it} from 'vitest'
import vm from 'node:vm'
import {voiceWorkletSource} from './voiceRecorder'
it('captures exact audio-clock sample boundaries across changing browser block sizes',()=>{
 let Processor:any;const messages:any[]=[]
 class Base {port={onmessage:undefined as any,postMessage:(value:any)=>messages.push(value)}}
 const context=vm.createContext({AudioWorkletProcessor:Base,registerProcessor:(_name:string,value:any)=>{Processor=value},Float32Array,currentFrame:0})
 vm.runInContext(voiceWorkletSource,context);const recorder=new Processor();recorder.port.onmessage({data:{type:'start',at:55,frames:1300}})
 let at=0;for(const size of [128,256,64,512,512]){context.currentFrame=at;recorder.process([[new Float32Array(size).fill(.4)]],[[new Float32Array(size)]]);at+=size;}
 const samples=messages.filter(message=>message.type==='samples').flatMap(message=>Array.from(message.samples));expect(samples).toHaveLength(1300);expect(samples.every(sample=>Math.abs((sample as number)-.4)<.0001)).toBe(true)
 expect(messages.filter(message=>message.type==='done')).toEqual([{type:'done',frames:1300}])
 recorder.port.onmessage({data:{type:'stop'}});expect(messages.filter(message=>message.type==='done')).toHaveLength(1)
})
