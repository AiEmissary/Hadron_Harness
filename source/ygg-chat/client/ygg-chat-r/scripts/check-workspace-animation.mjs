import {build} from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {encodeVoice} from './animation/lib/voice.mjs';
const require=createRequire(import.meta.url),root=path.resolve(import.meta.dirname,'..');
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'hadron-desktop-smoke-animation-'));
const dataRoot=path.join('D:/Hadron-Video/temp',path.basename(profile));
await fs.mkdir(dataRoot,{recursive:true});
const voiceMode=process.argv.includes('--voice');
if(voiceMode){await fs.copyFile(path.join(root,'electron/fixtures/voiceScenario.cjs'),path.join(profile,'voice-scenario.cjs'));const samples=Float32Array.from({length:48000*16},(_,i)=>Math.sin(i/48000*Math.PI*2*440)*(.2+.15*Math.sin(i/48000*Math.PI*6)));await fs.writeFile(path.join(profile,'fake-microphone.wav'),encodeVoice([samples],48000));}
await build({entryPoints:[path.join(root,'electron/fixtures/animationWorkspace.tsx')],outfile:path.join(profile,'renderer.js'),bundle:true,platform:'browser',format:'iife',jsx:'automatic',
 plugins:[{name:'unused-pdf-worker',setup(builder){
  builder.onResolve({filter:/pdf\.worker\.min\.mjs\?url$/},()=>({path:'pdf-worker',namespace:'fixture'}));
  builder.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:'export default "unused-pdf-worker"'}));
 }}]});
await build({stdin:{contents:`export {HadronAnimationHost} from './electron/hadronAnimationHost.ts';export {WindowsOwnedWorkerHost} from './server/auth/windowsOwnedWorker.ts';`,resolveDir:root,loader:'ts'},outfile:path.join(profile,'host.cjs'),bundle:true,platform:'node',format:'cjs'});
await fs.writeFile(path.join(profile,'index.html'),'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="renderer.css"><style>html,body,#root{height:100%;margin:0;font:14px Arial;color:#294253}#root{padding:12px;box-sizing:border-box;background:#e7eef2}</style><div id="root"></div><script src="renderer.js"></script>');
await fs.writeFile(path.join(profile,'preload.cjs'),`const{contextBridge,ipcRenderer}=require('electron');contextBridge.exposeInMainWorld('electronAPI',{animation:{...Object.fromEntries(['prepare','render','status','cancel','save'].map(method=>[method,input=>ipcRenderer.invoke('animation:'+method,input)])),voice:(input,bytes)=>ipcRenderer.invoke('animation:voice',input,bytes),keepVoice:input=>ipcRenderer.invoke('animation:keep-voice',input),check:input=>ipcRenderer.invoke('animation:check',input)},fixtureCheckpoint:chat=>ipcRenderer.invoke('fixture:checkpoint',chat)});`);
await fs.writeFile(path.join(profile,'main.cjs'),`const {app,BrowserWindow,ipcMain}=require('electron');const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');const {HadronAnimationHost,WindowsOwnedWorkerHost}=require('./host.cjs');
app.setPath('userData',${JSON.stringify(path.join(profile,'user-data'))});let win,chat,host,saved=0,sourceScopes=[];const report={success:false,providerRequests:0};const timeout=setTimeout(()=>{void fs.writeFile(${JSON.stringify(path.join(profile,'failure.json'))},JSON.stringify({error:'Animation audit timed out'})).then(()=>app.exit(1))},360000);
${voiceMode?`app.commandLine.appendSwitch('use-fake-device-for-media-stream');app.commandLine.appendSwitch('use-fake-ui-for-media-stream');app.commandLine.appendSwitch('use-file-for-fake-audio-capture',${JSON.stringify(path.join(profile,'fake-microphone.wav'))});`:''}
app.whenReady().then(async()=>{try{
 host=new HadronAnimationHost({runtime:'D:/Hadron-Video/runtime/animation',dataRoot:${JSON.stringify(dataRoot)},executable:process.execPath,load:(owner,id)=>owner==='fixture-owner'&&chat?.id===id?{chat}:null,worker:options=>new WindowsOwnedWorkerHost(${JSON.stringify(path.join(root,'vendor/hadron-worker'))},${JSON.stringify(profile)},crypto.randomUUID()).run(options)});
 const trusted=event=>{if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)throw Error('Untrusted fixture caller')};
 ipcMain.handle('fixture:checkpoint',(event,value)=>{trusted(event);chat=structuredClone(value)});
 ipcMain.handle('animation:voice',(event,input,bytes)=>{trusted(event);return host.voice('fixture-owner',input,bytes)});ipcMain.handle('animation:keep-voice',(event,input)=>{trusted(event);return host.keepVoice('fixture-owner',input)});ipcMain.handle('animation:check',(event,input)=>{trusted(event);return host.check('fixture-owner',input)});
 for(const method of ['prepare','render','status','cancel'])ipcMain.handle('animation:'+method,async(event,input)=>{trusted(event);return host.request('fixture-owner',input,method)});
 ipcMain.handle('animation:save',async(event,input)=>{trusted(event);const file=await host.video('fixture-owner',input);await fs.copyFile(file,path.join(${JSON.stringify(profile)},'saved-animation.mp4'));saved++;return {cancelled:false}});
 win=new BrowserWindow({show:false,width:1440,height:940,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,offscreen:true}});win.webContents.setBackgroundThrottling(false);
 await win.loadFile(path.join(__dirname,'index.html'));
 const run=code=>win.webContents.executeJavaScript(code);
 const wait=async(code,label)=>{for(let i=0;i<600;i++){if(await run(code))return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out '+label)};
 await wait("!!document.querySelector('textarea[aria-label=Message]')",'composer');
 const send=async(text)=>{await run("(()=>{const input=document.querySelector('textarea[aria-label=Message]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,"+JSON.stringify(text)+");input.dispatchEvent(new Event('input',{bubbles:true}));})()");await wait("!document.querySelector('button[aria-label=Send]').disabled",'send');await run("document.querySelector('button[aria-label=Send]').click()");};
 await send('Show me a 2D animation of an idea taking shape.');
 await wait("!!document.querySelector('iframe[title=\\"An idea taking shape\\"]')",'automatic animation preview');
 await wait("!document.querySelector('button[aria-label=\\"Save visual\\"]').disabled",'runtime preparation');
 for(let i=0;i<100&&!win.webContents.mainFrame.frames.some(f=>f.url.includes('/embed/'));i++)await new Promise(r=>setTimeout(r,100));
 let frame=win.webContents.mainFrame.frames.find(f=>f.url.includes('/embed/'));
 if(!frame)throw Error('No isolated animation frame');
 for(let i=0;i<100;i++){if(await frame.executeJavaScript("!!document.querySelector('svg[viewBox]')"))break;await new Promise(r=>setTimeout(r,100))}
 if(await frame.executeJavaScript("typeof window.electronAPI")!=='undefined')throw Error('Animation iframe received native API');
 report.iframeMounted=await frame.executeJavaScript("!!document.querySelector('svg[viewBox]')");if(!report.iframeMounted)throw Error('Scene not mounted');
 report.previewBounds=await run("(()=>{const r=document.querySelector('iframe').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()");if(report.previewBounds.height<180)throw Error('Animation has no visible area');win.webContents.invalidate();await new Promise(r=>setTimeout(r,400));
 await fs.writeFile(path.join(__dirname,'chat-preview.png'),(await win.webContents.capturePage()).toPNG());
 await frame.executeJavaScript("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");await wait("!document.querySelector('[aria-label=\\"Visual preview\\"]')",'Escape closes embedded preview');report.escapeFromPlayer=true;await run("document.querySelector('.hadron-v2-visual-link').click()");await wait("!!document.querySelector('iframe') && !document.querySelector('button[aria-label=\\"Save visual\\"]').disabled",'reopened preview');
 ${voiceMode?`await require('./voice-scenario.cjs').record({win,run,wait,host,getChat:()=>chat,report,profile:__dirname,dataRoot:${JSON.stringify(dataRoot)}});`:''}
 await run("document.querySelector('button[aria-label=\\"Save visual\\"]').click()");
 for(let i=0;i<600&&saved===0;i++)await new Promise(r=>setTimeout(r,100));if(saved!==1)throw Error('Single Save did not export and save the verified MP4');report.savedOnce=true;
 const firstPreview=await run("document.querySelector('iframe').src");await run("window.animationFixture.session.dispatch({type:'configure',chatId:'animation-test-chat',agent:'b'})");
 await send('Make it blue and move faster.');await wait("document.querySelectorAll('article.assistant').length===2",'second reply');
 await wait("!!document.querySelector('iframe') && document.querySelector('iframe').src!=="+JSON.stringify(firstPreview)+" && !document.querySelector('button[aria-label=\\"Save visual\\"]').disabled",'replacement preview');
 ${voiceMode?`await require('./voice-scenario.cjs').edited({win,run,wait,host,getChat:()=>chat,report});`:''}
 await run("document.querySelector('button[aria-label=\\"Save visual\\"]').click()");await wait("!!document.querySelector('button[aria-label=\\"Stop animation export\\"]')",'cancel action');await run("document.querySelector('button[aria-label=\\"Stop animation export\\"]').click()");await wait("!!document.querySelector('button[aria-label=\\"Save visual\\"]') && document.querySelector('[aria-label=\\"Visual preview\\"]').textContent.includes('Not finished')",'cancelled export');if(saved!==1)throw Error('Cancelled export opened Save');report.cancelledExport=true;
 const secondPreview=await run("document.querySelector('iframe').src");await run("window.animationFixture.session.dispatch({type:'configure',chatId:'animation-test-chat',workType:'together'})");
 await send('Add a completion badge.');await wait("document.querySelectorAll('article.assistant').length===3",'joint reply');
 await wait("!!document.querySelector('iframe') && document.querySelector('iframe').src!=="+JSON.stringify(secondPreview)+" && !document.querySelector('button[aria-label=\\"Save visual\\"]').disabled",'joint animation');
 const requests=await run("window.animationFixture.requests.map(r=>({agent:r.agent,workType:r.workType,folder:!!r.folder,documents:r.documents?.map(d=>d.name)}))");report.requests=requests;
 if(requests[0].folder||requests[1].agent!=='b'||requests[2].workType!=='together')throw Error('Agent switch or folder-free animation failed');
 const original=chat.messages.find(m=>m.role==='assistant'),locator={chatId:chat.id,messageId:original.id,index:0};
 await host.shutdown();const reopened=await host.request('fixture-owner',locator,'prepare');if(reopened.state!=='completed')throw Error('Verified MP4 was not recovered');report.restartWithoutReplay=true;
 await host.request('fixture-owner',locator,'render');if((await host.request('fixture-owner',locator,'status')).state!=='completed')throw Error('Saved export was started again');
 let denied=false;try{await host.request('other-owner',locator,'prepare')}catch{denied=true}if(!denied)throw Error('Cross-account animation access');report.ownerIsolation=true;
 const latest=chat.messages.filter(m=>m.role==='assistant').at(-1),interruptedLocator={chatId:chat.id,messageId:latest.id,index:0};await host.request('fixture-owner',interruptedLocator,'render');await host.shutdown();const interrupted=await host.request('fixture-owner',interruptedLocator,'prepare');if(interrupted.state!=='failed')throw Error('Interrupted export was reported as finished or replayed');report.interruptionReported=true;
 await send('Show a simple 3D scene with a spinning cube.');await wait("!!document.querySelector('iframe[title=\\"Three.js — shapes in motion\\"]')",'3D preview');await wait("!document.querySelector('button[aria-label=\\"Save visual\\"]').disabled",'3D preparation');
 for(let i=0;i<100;i++){const current=win.webContents.mainFrame.frames.find(f=>f.url.includes('/embed/'));if(current&&await current.executeJavaScript("!!document.querySelector('canvas')")){report.threeJsInChat=true;break}await new Promise(r=>setTimeout(r,100))}if(!report.threeJsInChat)throw Error('Three.js did not mount in chat');win.webContents.invalidate();await new Promise(r=>setTimeout(r,400));await fs.writeFile(path.join(__dirname,'chat-3d-preview.png'),(await win.webContents.capturePage()).toPNG());
 // Self-check: a manual check sends one rendered contact sheet beneath the answer and keeps the unsent draft.
 await run("(()=>{const input=document.querySelector('textarea[aria-label=Message]');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'Unsent idea');input.dispatchEvent(new Event('input',{bubbles:true}));})()");
 const before=await run("window.animationFixture.requests.length");
 await wait("!!document.querySelector('button[aria-label=\\"Check animation with AI\\"]') && !document.querySelector('button[aria-label=\\"Check animation with AI\\"]').disabled",'check button');
 await run("document.querySelector('button[aria-label=\\"Check animation with AI\\"]').click()");
 await wait("window.animationFixture.requests.length==="+(before+1),'manual check request');
 const manual=await run("(()=>{const r=window.animationFixture.requests.at(-1);return {text:r.question.text,images:(r.question.images??[]).map(i=>({name:i.name,size:i.dataUrl.length,jpeg:i.dataUrl.startsWith('data:image/jpeg;base64,')})),parent:r.question.parentId,documents:r.documents?.map(d=>d.name)}})()");
 if(!manual.text.startsWith('Hadron animation check')||manual.images.length!==1||!manual.images[0].jpeg||!manual.documents?.includes('Hadron current animation.json'))throw Error('Manual animation check was not sent with one picture and the scene: '+JSON.stringify(manual));
 await wait("!document.querySelector('[aria-label=\\"Visual preview\\"]')",'check reply returns to tree');
 if(await run("document.querySelector('textarea[aria-label=Message]').value")!=='Unsent idea')throw Error('Animation check changed the unsent draft');
 report.manualCheck={pictureBytes:Math.round(manual.images[0].size*3/4),draftKept:true};
 // Automatic: with Auto-check on, a new animation is checked once and the reply to that check is not checked again.
 await run("localStorage.setItem('hadron-animation-auto-check','on')");
 const autoBefore=await run("window.animationFixture.requests.length");
 await send('Show the 3D scene again from the start.');
 await wait("window.animationFixture.requests.length==="+(autoBefore+2),'automatic check request');
 if(!(await run("window.animationFixture.requests.at(-1).question.text.startsWith('Hadron animation check')")))throw Error('Automatic check did not follow the new animation');
 await new Promise(r=>setTimeout(r,4000));
 if(await run("window.animationFixture.requests.length")!==autoBefore+2)throw Error('A check reply was checked again');
 report.autoCheckOnce=true;
 await run("localStorage.setItem('hadron-animation-auto-check','off')");
 await send('hello');await wait("!document.querySelector('[aria-label=\\"Visual preview\\"]')",'text returns to tree');report.textReturnsToTree=true;
 await run("(()=>{const f=window.animationFixture,chat=f.session.getSnapshot().state.chats['animation-test-chat'];f.session.dispatch({type:'message',chatId:chat.id,message:{id:'invalid-recipe',parentId:chat.selectedId,role:'assistant',agent:'a',state:'completed',text:f.invalidReply}})})()");await wait("document.querySelector('[role=alert]')?.textContent.includes('Unsupported object kind')",'invalid scene explanation');if(await run("!!document.querySelector('iframe') || !document.querySelector('button[aria-label=\\"Save visual\\"]').disabled"))throw Error('Invalid scene reached playback or export');report.invalidSceneFeedback=true;
 report.success=true;report.savedFile=path.join(__dirname,'saved-animation.mp4');report.dataRoot=${JSON.stringify(dataRoot)};
 await host.shutdown();clearTimeout(timeout);await fs.writeFile(path.join(__dirname,'result.json'),JSON.stringify(report,null,2));app.exit(0);
}catch(error){await host?.shutdown().catch(()=>{});await fs.writeFile(path.join(__dirname,'failure.json'),JSON.stringify({error:error.stack,chat}));app.exit(1)}});`);
console.log('Isolated animation audit:',profile);
const child=spawn(require('electron'),[path.join(profile,'main.cjs')],{cwd:root,env:{...process.env,ELECTRON_RUN_AS_NODE:undefined},windowsHide:true,stdio:['ignore','pipe','pipe']});
let log='';child.stdout.on('data',c=>{log+=c});child.stderr.on('data',c=>{log+=c});
const code=await new Promise(resolve=>child.once('close',resolve));await fs.writeFile(path.join(profile,'electron.log'),log);
const result=JSON.parse(await fs.readFile(path.join(profile,code===0?'result.json':'failure.json'),'utf8'));console.log(JSON.stringify(result,null,2));if(code!==0)process.exitCode=1;
