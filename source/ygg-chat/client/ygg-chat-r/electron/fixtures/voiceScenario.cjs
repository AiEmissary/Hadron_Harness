const fs=require('node:fs/promises'),path=require('node:path');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
module.exports={
 async record({win,run,wait,host,getChat,report,dataRoot,profile}){
  const record="document.querySelector('button[aria-label=\"Record voice\"]').click()";
  win.webContents.setAudioMuted(true); // Synthetic preview audio must not sound on the user's speakers.
  await run("window.actualVoiceGetUserMedia=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Fixture denial','NotAllowedError')};void 0");
  await run(record);await wait("document.querySelector('[role=alert]')?.textContent.includes('Microphone access was denied')",'permission feedback');report.voicePermissionFeedback=true;
  await run("window.fixtureVoiceStreams=[];navigator.mediaDevices.getUserMedia=async options=>{const stream=await window.actualVoiceGetUserMedia(options);window.fixtureVoiceStreams.push(stream);return stream};void 0");
  await run(record);await wait("document.querySelector('.hadron-v2-visual-preview [role=status]')?.textContent.includes('Starting in')",'voice countdown');
  await run("document.querySelector('button[aria-label=\"Cancel voice recording\"]').click()");
  await wait("window.fixtureVoiceStreams.every(stream=>stream.getTracks().every(track=>track.readyState==='ended'))",'microphone release after countdown cancel');report.voiceCountdownCancel=true;
  await run(record);await wait("!!document.querySelector('button[aria-label=\"Stop voice recording\"]')",'recording');
  win.webContents.invalidate();await pause(200);await fs.writeFile(path.join(profile,'voice-recording.png'),(await win.webContents.capturePage()).toPNG());
  const frame=win.webContents.mainFrame.frames.find(item=>item.url.includes('/embed/'));
  await pause(1800);
  // The moving dot is not the last node; inspect its orange circle's parent instead.
  const pose1=await frame.executeJavaScript("document.querySelector('circle[fill=\"#e58d66\"]')?.parentNode.getAttribute('transform')");await pause(500);const pose2=await frame.executeJavaScript("document.querySelector('circle[fill=\"#e58d66\"]')?.parentNode.getAttribute('transform')");
  if(pose1===pose2)throw Error('Animation did not advance while capturing microphone');report.voicePlaybackSynced=true;
  for(let i=0;i<150;i++){if(await run("document.querySelector('.hadron-v2-visual-preview [role=status]')?.textContent.includes('Voice saved')"))break;const error=await run("document.querySelector('[role=alert]')?.textContent");if(error)throw Error(error);await pause(100);}
  const chat=getChat(),locator={chatId:chat.id,messageId:chat.messages.filter(item=>item.role==='assistant').at(-1).id,index:0};
  const view=await host.request('fixture-owner',locator,'status');if(!view.voice||Math.abs(view.voice.seconds-6)>.001)throw Error('Voice duration did not match the animation clock');
  const file=path.join(dataRoot,'animation-voices',view.id,view.voice.id+'.wav'),bytes=await fs.readFile(file);
  let energy=0;for(let at=44;at<bytes.length;at+=2)energy+=(bytes.readInt16LE(at)/32768)**2;
  if(Math.sqrt(energy/((bytes.length-44)/2))<.001)throw Error('Synthetic microphone recording is silent');
  report.voiceRecorded={seconds:view.voice.seconds,file,takeId:view.voice.id};
  let playback;for(let i=0;i<50;i++){playback=win.webContents.mainFrame.frames.find(item=>item.url===view.url);if(playback&&await playback.executeJavaScript("!!document.querySelector('audio')"))break;await pause(100)}
  await playback.executeJavaScript("document.querySelector('button[aria-label=\"Play video\"]').click();void 0");await pause(1100);
  if(!await playback.executeJavaScript("document.querySelector('audio').currentTime>.4 && !document.querySelector('audio').muted"))throw Error('Recorded voice did not play with the animation');report.voicePreviewPlayback=true;
  win.webContents.invalidate();await pause(200);await fs.writeFile(path.join(profile,'voice-playback.png'),(await win.webContents.capturePage()).toPNG());
  if(!await run("window.fixtureVoiceStreams.every(stream=>stream.getTracks().every(track=>track.readyState==='ended'))"))throw Error('Microphone remained open after recording');report.voiceMicrophoneReleased=true;
 },
 async edited({run,wait,host,getChat,report}){
  const chat=getChat(),locator={chatId:chat.id,messageId:chat.messages.filter(item=>item.role==='assistant').at(-1).id,index:0};
  const inherited=await host.request('fixture-owner',locator,'status');if(!inherited.voice||!inherited.voice.needsReview)throw Error('The retimed scene lost its recording or its timing notice');
  await run("Array.from(document.querySelectorAll('button')).find(button=>button.textContent==='Keep voice').click()");
  for(let i=0;i<50;i++){if(!(await host.request('fixture-owner',locator,'status')).voice.needsReview)break;await pause(100)}
  if((await host.request('fixture-owner',locator,'status')).voice.needsReview)throw Error('Keep voice did not acknowledge timing review');report.voiceRetimingReview=true;
  await run("document.querySelector('button[aria-label=\"Record voice\"]').click()");await wait("document.querySelector('.hadron-v2-visual-preview [role=status]')?.textContent.includes('Starting in')",'retake countdown');
  await run("document.querySelector('button[aria-label=\"Close visual preview\"]').click()");await wait("!document.querySelector('[aria-label=\"Visual preview\"]')",'close recorder');
  if(!await run("window.fixtureVoiceStreams.every(stream=>stream.getTracks().every(track=>track.readyState==='ended'))"))throw Error('Closing preview did not release microphone');
  await run("Array.from(document.querySelectorAll('.hadron-v2-visual-link')).at(-1).click()");await wait("!!document.querySelector('iframe') && !document.querySelector('button[aria-label=\"Save visual\"]').disabled",'reopen voice');
  if((await host.request('fixture-owner',locator,'status')).voice.id!==inherited.voice.id)throw Error('Cancelled retake replaced the previous voice');report.voiceRetakePreserved=true;
  await run("document.querySelector('button[aria-label=\"Record voice\"]').click()");await wait("!!document.querySelector('button[aria-label=\"Stop voice recording\"]')",'partial retake');await pause(1400);await run("document.querySelector('button[aria-label=\"Stop voice recording\"]').click()");await wait("document.querySelector('.hadron-v2-visual-preview [role=status]')?.textContent.includes('Voice saved')",'partial take saved');
  const replacement=await host.request('fixture-owner',locator,'status');if(replacement.voice.id===inherited.voice.id||replacement.voice.seconds<.5||replacement.voice.seconds>2.5)throw Error('The partial retake was not saved as a new take');await fs.access(report.voiceRecorded.file);report.voicePartialRetake={seconds:replacement.voice.seconds,previousTakeRetained:true};
 }
};
