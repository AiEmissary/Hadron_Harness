// Regression check for catalogue changes reaching the compiled, isolated preview.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import readline from 'node:readline';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {ensureBrowser} from '@remotion/renderer';
import {assertPreviewBuild} from '../lib/preview-build.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
await assertPreviewBuild(root);
const out=await fs.mkdtemp(path.join(os.tmpdir(),'hadron-embedded-preview-'));
const child=spawn(process.execPath,[path.join(root,'bridge-server.mjs')],{cwd:root,env:{...process.env,HADRON_ANIMATION_DATA:out},windowsHide:true,stdio:['pipe','pipe','pipe']});
const closed=new Promise(resolve=>child.once('close',resolve));
const input=readline.createInterface({input:child.stdout}),messages=[],waiting=[];
input.on('line',line=>{const message=JSON.parse(line);const waiter=waiting.shift();if(waiter)waiter(message);else messages.push(message);});
const next=()=>new Promise((resolve,reject)=>{if(messages.length)return resolve(messages.shift());const timer=setTimeout(()=>reject(Error('Animation bridge did not reply')),20000);waiting.push(value=>{clearTimeout(timer);resolve(value);});});
let log='';child.stderr.on('data',c=>log+=c);let browser;
try{
 await next();
 const scene={version:1,title:'Street light attachment regression',dimension:'3d',width:640,height:360,fps:30,seconds:2,background:'#dce7ee',camera:{position:[6,4,8],target:[0,2,0]},nodes:[{id:'lamp',kind:'model',model:'street-light'},{id:'bulb',kind:'light',attachTo:'lamp',anchor:'lamp',color:'#ffd27a',intensity:2}]};
 const response=next();child.stdin.write(JSON.stringify({requestId:'regression',method:'prepare',artifactId:'c'.repeat(64),scope:{projectId:'regression',chatId:'regression'},scene})+'\n');
 const prepared=await response;assert.ok(!prepared.error,prepared.error);
 const info=await ensureBrowser({logLevel:'warn'});browser=await chromium.launch({executablePath:info.path,headless:true,args:['--use-gl=angle']});
 const page=await browser.newPage({viewport:{width:640,height:400}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto(prepared.result.url);await page.locator('canvas').waitFor();await page.waitForTimeout(800);assert.equal(await page.locator('[role="alert"]').count(),0);assert.deepEqual(errors,[]);await page.screenshot({path:path.join(out,'catalogue-preview.png')});
 // A schema/catalogue mismatch must be visible even when it happens before Player mounts.
 const invalid=await browser.newPage({viewport:{width:640,height:400}});
 await invalid.route('**/embed/*',async route=>{
  const response=await route.fetch(),html=await response.text(),match=html.match(/name="hadron-scene" content="([^"]+)"/);assert.ok(match);
  const data=JSON.parse(Buffer.from(match[1],'base64').toString('utf8'));data.scene.nodes[1].anchor='missing-anchor';
  await route.fulfill({response,body:html.replace(match[1],Buffer.from(JSON.stringify(data)).toString('base64'))});
 });
 await invalid.goto(prepared.result.url);await invalid.getByRole('alert').waitFor();const feedback=await invalid.getByRole('alert').innerText();assert.match(feedback,/Animation could not be displayed/);assert.match(feedback,/anchor must/);assert.match(feedback,/scene is still saved/);await invalid.screenshot({path:path.join(out,'visible-error.png')});
 const report={success:true,modelRequests:0,catalogueAnchorInCompiledPreview:true,initialValidationErrorVisible:true,browserErrors:errors,output:out};await fs.writeFile(path.join(out,'result.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser?.close();child.stdin.end();await closed;await fs.writeFile(path.join(out,'bridge.log'),log);}
