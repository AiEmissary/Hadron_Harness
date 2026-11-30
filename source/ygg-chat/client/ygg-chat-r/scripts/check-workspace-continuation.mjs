import {build} from 'esbuild';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
const root=path.resolve(import.meta.dirname,'..'),require=createRequire(import.meta.url),profile=await fs.mkdtemp(path.join(os.tmpdir(),'hadron-continuation-check-'));
await build({entryPoints:[path.join(root,'electron/fixtures/continuationWorkspace.tsx')],outfile:path.join(profile,'renderer.js'),bundle:true,platform:'browser',format:'iife',jsx:'automatic'});
await fs.writeFile(path.join(profile,'index.html'),'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="renderer.css"><style>html,body,#root{height:100%;margin:0;font:14px Arial;color:#294253}#root{padding:12px;box-sizing:border-box;background:#e7eef2}</style><div id="root"></div><script src="renderer.js"></script>');
await fs.writeFile(path.join(profile,'preload.cjs'),`const{contextBridge,ipcRenderer}=require('electron');contextBridge.exposeInMainWorld('electronAPI',{fixtureSave:value=>ipcRenderer.invoke('fixture:save',value),collaboration:{providerAllowance:async()=>null}});`);
await fs.writeFile(path.join(profile,'main.cjs'),`const{app,BrowserWindow,ipcMain}=require('electron'),fs=require('node:fs/promises'),path=require('node:path');app.setPath('userData',path.join(__dirname,'user-data'));let win,saves=0;const timeout=setTimeout(()=>app.exit(1),90000);app.whenReady().then(async()=>{try{
 ipcMain.handle('fixture:save',async(event,value)=>{if(event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame)throw Error('Untrusted fixture');await fs.writeFile(path.join(__dirname,'saved-state.json'),JSON.stringify(value));saves++;});
 win=new BrowserWindow({show:false,width:1440,height:1060,webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,offscreen:true}});win.webContents.setBackgroundThrottling(false);await win.loadFile(path.join(__dirname,'index.html'));
 const run=code=>win.webContents.executeJavaScript(code),wait=async(code,label)=>{for(let i=0;i<100;i++){if(await run(code))return;await new Promise(r=>setTimeout(r,50));}throw Error('Timed out '+label)};
 const click=async text=>{await run("(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent==="+JSON.stringify(text)+");if(!b||b.disabled)throw Error('Unavailable button');b.click();})()");};
 const menu=async()=>{if(!await run("!!document.querySelector('[aria-label=\\"Chat setup\\"][role=dialog]')"))await run("document.querySelector('button[aria-label=\\"Chat setup\\"]').click()");await wait("!!document.querySelector('select[aria-label=\\"Continuation condition\\"]')",'continuation menu');};
 const choose=async value=>run("(()=>{const s=document.querySelector('select[aria-label=\\"Continuation condition\\"]');s.value="+JSON.stringify(value)+";s.dispatchEvent(new Event('change',{bubbles:true}));})()");
 const state="(()=>{const f=window.continuationFixture,s=f.session.getSnapshot().state;return s.chats[s.activeChatId]})()",report={success:false,providerRequests:0,modes:[]};
 await wait("!!window.continuationFixture",'fixture');
 for(const mode of ['individual','together','continuous']){
  await run('window.continuationFixture.open('+JSON.stringify(mode)+')');await menu();await choose('retry');const before=await run('window.continuationFixture.requests.length');await click('Wait and continue');await wait(state+".continuation?.status==='waiting'",'saved wait');
  if(mode==='individual'){win.webContents.invalidate();await new Promise(r=>setTimeout(r,150));await fs.writeFile(path.join(__dirname,'waiting-popup.png'),(await win.webContents.capturePage()).toPNG());}
  await run('window.continuationFixture.advance(29*60000);void 0');await run('window.continuationFixture.tick()');if(await run('window.continuationFixture.requests.length')!==before)throw Error('Early dispatch');
  await run('window.continuationFixture.advance(60000);void 0');await run('window.continuationFixture.tick()');await run('window.continuationFixture.tick()');await wait(state+".continuation?.status==='waiting'",'billing requeue');
  if(await run('window.continuationFixture.requests.length')!==before+1)throw Error('Duplicate first attempt');
  await run('window.continuationFixture.advance(30*60000);void 0');await run('window.continuationFixture.tick()');await run('window.continuationFixture.tick()');await wait('!'+state+'.continuation','completed wait');
  if(await run('window.continuationFixture.requests.length')!==before+2)throw Error('Duplicate recovery');if(await run("document.querySelector('textarea').value")!=='Keep my unsent draft')throw Error('Draft changed');
  if(await run("JSON.stringify(window.continuationFixture.requests.slice("+before+")).includes('Do not transmit')"))throw Error('Unsent attachment transmitted');report.modes.push(mode);
 }
 await run("window.continuationFixture.open('individual')");await menu();await choose('retry');await click('Wait and continue');await wait(state+".continuation?.status==='waiting'",'cancel wait');const beforeCancel=await run('window.continuationFixture.requests.length');await click('Cancel continuation');await run('window.continuationFixture.advance(30*60000);void 0');await run('window.continuationFixture.tick()');if(await run('window.continuationFixture.requests.length')!==beforeCancel)throw Error('Cancelled wait ran');report.cancelled=true;
 await run("window.continuationFixture.open('individual','context')");await menu();await choose('context');await click('Continue with shorter context');await wait('window.continuationFixture.requests.length==='+ (beforeCancel+1),'shorter handover');await run('window.continuationFixture.tick()');if(!await run('window.continuationFixture.requests.at(-1).continuation.compact'))throw Error('Context not shortened');report.shorterContext=true;
 report.success=true;report.savedCheckpoints=saves;clearTimeout(timeout);await fs.writeFile(path.join(__dirname,'result.json'),JSON.stringify(report,null,2));app.exit(0);
 }catch(error){clearTimeout(timeout);await fs.writeFile(path.join(__dirname,'failure.json'),JSON.stringify({error:error.stack}));app.exit(1);}});`);
console.log('Isolated continuation check:',profile);
const child=spawn(require('electron'),[path.join(profile,'main.cjs')],{cwd:root,env:{...process.env,ELECTRON_RUN_AS_NODE:undefined},windowsHide:true,stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',c=>log+=c);child.stderr.on('data',c=>log+=c);
const code=await new Promise(resolve=>child.once('close',resolve));await fs.writeFile(path.join(profile,'electron.log'),log);console.log(await fs.readFile(path.join(profile,code===0?'result.json':'failure.json'),'utf8'));if(code!==0)process.exitCode=1;
