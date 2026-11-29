import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {encodeVoice,inspectVoice,animationTiming} from '../lib/voice.mjs';
import {readVoice,voiceFile} from '../lib/voice-files.mjs';
test('encodes exact mono PCM samples and validates duration without trusting a filename',()=>{
 const samples=new Float32Array(48000).fill(.25),wav=encodeVoice([samples],48000);
 assert.deepEqual(inspectVoice(wav),{sampleRate:48000,frames:48000,seconds:1});assert.equal(wav.length,96044);
 const bad=wav.slice();bad[22]=2;assert.throws(()=>inspectVoice(bad));assert.throws(()=>inspectVoice(wav.subarray(0,70)));
 assert.throws(()=>encodeVoice([new Float32Array(48000*31)],48000));
});
test('a colour-only change preserves timing, while duration and motion edits flag it',()=>{
 const scene={fps:30,seconds:4,nodes:[{id:'ball',color:'#ff0000',tracks:{x:[{at:0,value:1},{at:4,value:5}]}}]};
 assert.equal(animationTiming(scene),animationTiming({...scene,nodes:[{...scene.nodes[0],color:'#0000ff'}]}));
 assert.notEqual(animationTiming(scene),animationTiming({...scene,seconds:5}));
});
test('recording storage rejects paths and detects modified audio before export',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'hadron-voice-test-'));
 try{
  const bytes=encodeVoice([new Float32Array(8000).fill(.1)],8000),voice={artifactId:'a'.repeat(64),takeId:randomUUID(),sha256:createHash('sha256').update(bytes).digest('hex'),...inspectVoice(bytes)};
  const file=voiceFile(root,voice);assert.ok(file.startsWith(path.join(root,'animation-voices')+path.sep));await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,bytes);
  assert.deepEqual(await readVoice(root,voice),Buffer.from(bytes));await fs.writeFile(file,encodeVoice([new Float32Array(8000).fill(.2)],8000));await assert.rejects(readVoice(root,voice),/changed/);
  assert.throws(()=>voiceFile(root,{...voice,artifactId:'../private'}));
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
