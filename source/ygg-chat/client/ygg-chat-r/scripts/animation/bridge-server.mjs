// Private native-host protocol on stdin/stdout. HTTP serves read-only opaque previews.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createStore,safeId} from './lib/store.mjs';
import {validateScene} from './lib/scene.mjs';
import {base,revisionsRoot,jobsRoot,atomicJson} from './lib/paths.mjs';
const root=path.dirname(fileURLToPath(import.meta.url)),store=createStore(revisionsRoot),artifacts=new Map(),children=new Map();
const records=path.join(base,'animation-artifacts');
const ended=state=>['completed','failed','stopped'].includes(state);
let origin='',closing=false;
const reply=value=>process.stdout.write(JSON.stringify(value)+'\n');
const recordFile=id=>path.join(records,safeId(id)+'.json');
async function receipt(artifact){
 if(!artifact.jobId)return {state:'ready'};
 const filename=path.join(jobsRoot,artifact.jobId,'status.json');
 let saved=JSON.parse(await fs.readFile(filename,'utf8'));
 if(!ended(saved.state)&&!children.has(artifact.jobId)){
  // Native containment closes the old tree on host death. Never replay it.
  let live=false;try{if(saved.workerPid){process.kill(saved.workerPid,0);live=true;}}catch{}
  saved=live?{...saved,state:'unknown',stage:'Checking previous export',error:'A previous export may still be closing. It has not been started again.'}:{...saved,state:'failed',stage:'Interrupted',error:'The previous export was interrupted. The saved scene is available; export it again when ready.'};
  await atomicJson(filename,saved);
 }
 return saved;
}
async function view(artifact){const saved=await receipt(artifact);return {id:artifact.id,url:`${origin}/embed/${artifact.capability}`,state:saved.state,stage:saved.stage,progress:saved.progress,error:saved.error};}
async function handle(command){
 if(closing)throw Error('Animation host is closing');
 const id=safeId(command.artifactId);
 if(!/^[a-f0-9]{64}$/.test(id))throw Error('Invalid saved animation');
 if(command.method==='prepare'){
  const scene=validateScene(command.scene),scope=command.scope;
  safeId(scope.projectId);safeId(scope.chatId);
  let artifact=artifacts.get(id);
  if(!artifact){
   try{artifact=JSON.parse(await fs.readFile(recordFile(id),'utf8'));if(artifact.id!==id||JSON.stringify(artifact.scope)!==JSON.stringify(scope))throw Error('Animation belongs to another chat');const revision=await store.load(scope,artifact.revisionId);if(JSON.stringify(revision.scene)!==JSON.stringify(scene))throw Error('Saved scene identity changed');}
   catch(error){if(error.code!=='ENOENT')throw error;const revision=await store.create(scope,scene);artifact={id,scope,revisionId:revision.id,jobId:null};await atomicJson(recordFile(id),artifact);}
   artifact.capability=randomUUID();artifacts.set(id,artifact);
  }
  return view(artifact);
 }
 const artifact=artifacts.get(id);if(!artifact)throw Error('Open the saved animation first');
 if(command.method==='status')return view(artifact);
 if(command.method==='cancel'){
  const saved=await receipt(artifact);
  if(artifact.jobId&&!ended(saved.state))await fs.writeFile(path.join(jobsRoot,artifact.jobId,'cancel.requested'),'stop');
  return view(artifact);
 }
 if(command.method==='file'){
  if((await receipt(artifact)).state!=='completed')throw Error('Video export has not finished');
  return {jobId:artifact.jobId};
 }
 if(command.method==='render'){
  const saved=await receipt(artifact);
  if(['queued','running','completed','unknown'].includes(saved.state))return view(artifact);
  if(children.size)throw Error('Another animation export is running. Wait for it to finish or stop that export.');
  const jobId=randomUUID(),directory=path.join(jobsRoot,jobId),job={id:jobId,scope:artifact.scope,revisionId:artifact.revisionId,state:'queued',stage:'Waiting',created:new Date().toISOString()};
  await atomicJson(path.join(directory,'request.json'),job);await atomicJson(path.join(directory,'status.json'),job);
  artifact.jobId=jobId;await atomicJson(recordFile(id),artifact);
  const log=await fs.open(path.join(directory,'worker.log'),'a');
  const child=spawn(process.execPath,[path.join(root,'render.mjs'),jobId],{cwd:root,env:process.env,windowsHide:true,stdio:['ignore',log.fd,log.fd]});
  children.set(jobId,child);
  child.on('error',async error=>{await atomicJson(path.join(directory,'status.json'),{...job,state:'failed',error:error.message});});
  child.once('close',async()=>{try{const state=JSON.parse(await fs.readFile(path.join(directory,'status.json'),'utf8'));if(!ended(state.state))await atomicJson(path.join(directory,'status.json'),{...state,state:'failed',stage:'Interrupted',error:'The export ended before verification. Your scene is saved.'});}finally{children.delete(jobId);await log.close();}});
  return view(artifact);
 }
 throw Error('Unknown animation operation');
}
const server=http.createServer(async(request,response)=>{
 const deny=()=>{response.writeHead(404);response.end('Animation preview unavailable');};
 try{
  if(request.method!=='GET'||request.headers.host!==new URL(origin).host)return deny();
  const pathname=new URL(request.url,origin).pathname;
  response.setHeader('content-security-policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; worker-src 'self' blob:; frame-ancestors file: http://localhost:* http://127.0.0.1:*");
  response.setHeader('x-content-type-options','nosniff');response.setHeader('referrer-policy','no-referrer');response.setHeader('cache-control','no-store');
  const match=pathname.match(/^\/embed\/([a-f0-9-]{36})$/);
  if(match){const artifact=[...artifacts.values()].find(item=>item.capability===match[1]);if(!artifact)return deny();const revision=await store.load(artifact.scope,artifact.revisionId);const encoded=Buffer.from(JSON.stringify(revision.scene)).toString('base64');response.setHeader('content-type','text/html');return response.end((await fs.readFile(path.join(root,'dist','embed.html'),'utf8')).replace('__SCENE_DATA__',encoded));}
  if(!/^\/assets\/[a-zA-Z0-9_.-]+\.(js|css)$/.test(pathname))return deny();
  const bytes=await fs.readFile(path.join(root,'dist',pathname.slice(1)));response.setHeader('content-type',pathname.endsWith('.js')?'text/javascript':'text/css');response.end(bytes);
 }catch{deny();}
});
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
origin=`http://127.0.0.1:${server.address().port}`;reply({type:'ready',version:1,origin});
let chain=Promise.resolve();
const input=readline.createInterface({input:process.stdin,crlfDelay:Infinity});
input.on('line',line=>{
 if(Buffer.byteLength(line)>512000){reply({type:'fatal',error:'Animation control message is too large'});process.exitCode=1;input.close();return;}
 chain=chain.then(async()=>{let command;try{command=JSON.parse(line);const result=await handle(command);reply({requestId:command.requestId,result});}catch(error){reply({requestId:command?.requestId,error:error.message});}});
});
input.on('close',()=>{closing=true;server.close();for(const [id]of children)void fs.writeFile(path.join(jobsRoot,id,'cancel.requested'),'stop');});
