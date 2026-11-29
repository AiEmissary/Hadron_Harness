export const MAX_VOICE_BYTES=6_000_044;
export function inspectVoice(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength<46||bytes.byteLength>MAX_VOICE_BYTES)throw Error('Expected a short mono WAV recording');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),tag=at=>String.fromCharCode(...bytes.subarray(at,at+4));
 if(tag(0)!=='RIFF'||tag(8)!=='WAVE'||tag(12)!=='fmt '||tag(36)!=='data'||view.getUint32(4,true)!==bytes.length-8||view.getUint32(16,true)!==16||view.getUint16(20,true)!==1||view.getUint16(22,true)!==1||view.getUint16(34,true)!==16||view.getUint16(32,true)!==2)throw Error('Use an uncompressed mono 16-bit WAV recording');
 const sampleRate=view.getUint32(24,true),length=view.getUint32(40,true),frames=length/2;
 if(!Number.isInteger(frames)||length!==bytes.length-44||sampleRate<8000||sampleRate>96000||view.getUint32(28,true)!==sampleRate*2||frames<sampleRate*.1||frames>sampleRate*30)throw Error('Voice recordings must be between 0.1 and 30 seconds');
 return {sampleRate,frames,seconds:frames/sampleRate};
}
export function encodeVoice(chunks,sampleRate){
 const frames=chunks.reduce((sum,chunk)=>sum+chunk.length,0),bytes=new Uint8Array(44+frames*2),view=new DataView(bytes.buffer);
 const tag=(at,text)=>[...text].forEach((c,i)=>bytes[at+i]=c.charCodeAt(0));
 tag(0,'RIFF');view.setUint32(4,bytes.length-8,true);tag(8,'WAVE');tag(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,frames*2,true);
 let at=44;for(const chunk of chunks)for(const value of chunk){const sample=Number.isFinite(value)?Math.max(-1,Math.min(1,value)):0;view.setInt16(at,Math.round(sample*(sample<0?32768:32767)),true);at+=2;}
 inspectVoice(bytes);return bytes;
}
export function animationTiming(scene){return JSON.stringify([scene.fps,scene.seconds,scene.nodes.map(node=>[node.id,node.tracks??null,node.walk??null])]);}
