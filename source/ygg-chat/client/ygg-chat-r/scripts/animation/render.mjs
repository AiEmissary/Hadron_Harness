import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {ensureBrowser, selectComposition, renderMedia, getVideoMetadata, makeCancelSignal} from '@remotion/renderer';
import {createStore, safeId} from './lib/store.mjs';
import {jobsRoot, revisionsRoot, atomicJson} from './lib/paths.mjs';
import {base} from './lib/paths.mjs';
import {readVoice} from './lib/voice-files.mjs';
const root = path.dirname(fileURLToPath(import.meta.url));
const id = safeId(process.argv[2]), directory = path.join(jobsRoot, id), statusFile = path.join(directory, 'status.json');
const job = JSON.parse(await fs.readFile(path.join(directory, 'request.json'), 'utf8'));
const {cancel, cancelSignal} = makeCancelSignal();
let stopped = false, status = {...job, workerPid: process.pid, state: 'running', stage: 'Preparing', progress: 0}, lastWrite = 0;
let writeChain = Promise.resolve();
const update = (fields, force = false) => {
  status = {...status, ...fields, updated: new Date().toISOString()};
  if (!force && Date.now() - lastWrite < 600) return writeChain;
  lastWrite = Date.now(); const snapshot = structuredClone(status);
  writeChain = writeChain.then(() => atomicJson(statusFile, snapshot)); return writeChain;
};
const stop = () => {stopped = true; cancel();};
process.on('SIGTERM', stop); process.on('SIGINT', stop);
const timer = setInterval(async () => {try {await fs.access(path.join(directory, 'cancel.requested')); stop();} catch {}}, 200);
let partial = path.join(directory, 'video.partial.mp4');
try {
  const revision = await createStore(revisionsRoot).load(job.scope, job.revisionId), scene = revision.scene;
  await update({stage: 'Preparing'}, true);
  const browser = await ensureBrowser({logLevel: 'warn'});
  if (stopped) throw Error('Export cancelled');
  const publicDir=path.join(directory,'public');await fs.mkdir(publicDir,{recursive:true});
  if(job.voice)await fs.writeFile(path.join(publicDir,'voice.wav'),await readVoice(base,job.voice));
  const serveUrl = await bundle({entryPoint: path.join(root, 'src', 'render-entry.jsx'), rootDir: root, publicDir, outDir: path.join(directory, 'bundle'), enableCaching: true, onProgress: percent => update({stage: 'Preparing scene', progress: percent / 100 * .12})});
  if (stopped) throw Error('Export cancelled');
  const inputProps = {scene,...(job.voice?{narration:'hadron-recorded-voice'}:{})}, chromiumOptions = {gl: 'angle'}, browserExecutable = browser.path;
  const composition = await selectComposition({serveUrl, id: 'HadronAnimation', inputProps, browserExecutable, chromiumOptions});
  await renderMedia({serveUrl, composition, inputProps, browserExecutable, chromiumOptions, codec: 'h264', outputLocation: partial, pixelFormat: 'yuv420p', concurrency: 2, crf: 18, x264Preset: 'fast', cancelSignal, timeoutInMilliseconds: 30000, onProgress: event => update({stage: 'Rendering video', progress: .12 + event.progress * .82})});
  if (stopped) throw Error('Export cancelled');
  await update({stage: 'Checking video', progress: .96}, true);
  const metadata = await getVideoMetadata(partial);
  if (metadata.width !== scene.width || metadata.height !== scene.height || Math.abs(metadata.durationInSeconds - scene.seconds) > 1 / scene.fps + .01 || Math.abs(metadata.fps - scene.fps) > .01) throw Error('Export dimensions or duration did not match the scene');
  if(job.voice&&!metadata.audioCodec)throw Error('The exported video is missing its voice track');
  if (stopped) throw Error('Export cancelled');
  await fs.rename(partial, path.join(directory, 'video.mp4'));
  await update({state: 'completed', stage: 'Verified', progress: 1, metadata, finished: new Date().toISOString()}, true);
} catch (error) {
  await update({state: stopped ? 'stopped' : 'failed', stage: stopped ? 'Cancelled' : 'Export failed', error: stopped ? 'Export stopped. Your scene and earlier versions are saved.' : error.message, finished: new Date().toISOString()}, true);
  process.exitCode = stopped ? 2 : 1;
} finally {clearInterval(timer); await writeChain;}
