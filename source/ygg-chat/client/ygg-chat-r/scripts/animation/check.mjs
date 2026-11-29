// Renders a 2×2 contact sheet (JPEG) of a saved revision so an agent can check its own animation.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {bundle} from '@remotion/bundler';
import {ensureBrowser, selectComposition, renderStill} from '@remotion/renderer';
import {createStore, safeId} from './lib/store.mjs';
import {jobsRoot, revisionsRoot, atomicJson} from './lib/paths.mjs';
import {stageModels} from './lib/model-files.mjs';
import {checkFrames} from './lib/scene.mjs';
const root = path.dirname(fileURLToPath(import.meta.url));
const id = safeId(process.argv[2]), directory = path.join(jobsRoot, id), statusFile = path.join(directory, 'status.json');
try {
  const job = JSON.parse(await fs.readFile(path.join(directory, 'request.json'), 'utf8'));
  const scene = (await createStore(revisionsRoot).load(job.scope, job.revisionId)).scene;
  const publicDir = path.join(directory, 'public'); await fs.mkdir(publicDir, {recursive: true});
  await stageModels(root, scene, publicDir);
  const browser = await ensureBrowser({logLevel: 'warn'});
  const serveUrl = await bundle({entryPoint: path.join(root, 'src', 'render-entry.jsx'), rootDir: root, publicDir, outDir: path.join(directory, 'bundle'), enableCaching: true});
  const inputProps = {scene}, chromiumOptions = {gl: 'angle'}, browserExecutable = browser.path;
  const composition = await selectComposition({serveUrl, id: 'HadronContactSheet', inputProps, browserExecutable, chromiumOptions});
  const output = path.join(directory, 'sheet.jpg');
  await renderStill({serveUrl, composition, inputProps, browserExecutable, chromiumOptions, frame: 0, output, imageFormat: 'jpeg', jpegQuality: 82, timeoutInMilliseconds: 60000});
  await atomicJson(statusFile, {state: 'completed', frames: checkFrames(scene), fps: scene.fps});
} catch (error) {
  await atomicJson(statusFile, {state: 'failed', error: error.message});
  process.exitCode = 1;
}
