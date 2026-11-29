import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {inspectVoice} from './voice.mjs';
export function voiceFile(base,voice){
 if(!voice||!/^[a-f0-9]{64}$/.test(voice.artifactId)||!/^[a-f0-9-]{36}$/.test(voice.takeId))throw Error('Invalid voice recording identity');
 return path.join(base,'animation-voices',voice.artifactId,voice.takeId+'.wav');
}
export async function readVoice(base,voice){
 const file=voiceFile(base,voice),stat=await fs.lstat(file);
 if(!stat.isFile()||stat.isSymbolicLink()||stat.nlink!==1||stat.size>6_000_044)throw Error('Voice recording is unavailable');
 const bytes=await fs.readFile(file),info=inspectVoice(bytes);
 if(createHash('sha256').update(bytes).digest('hex')!==voice.sha256||info.frames!==voice.frames||info.sampleRate!==voice.sampleRate)throw Error('Voice recording changed. Record it again before exporting.');
 return bytes;
}
