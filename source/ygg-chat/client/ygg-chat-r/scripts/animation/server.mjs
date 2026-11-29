import http from 'node:http';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes, randomUUID, timingSafeEqual} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createStore, safeId} from './lib/store.mjs';
import {scope, revisionsRoot, jobsRoot, atomicJson} from './lib/paths.mjs';
import {modelForFile, readModel} from './lib/model-files.mjs';
const root = path.dirname(fileURLToPath(import.meta.url)), dist = path.join(root, 'dist'), store = createStore(revisionsRoot);
const port = Number(process.env.HADRON_ANIMATION_PORT ?? 43128), host = `127.0.0.1:${port}`, origin = `http://${host}`;
const token = randomBytes(32).toString('hex');
const active = new Map();
const terminal = state => ['completed', 'failed', 'stopped'].includes(state);
const matches = candidate => typeof candidate === 'string' && candidate.length === token.length && timingSafeEqual(Buffer.from(candidate), Buffer.from(token));
const json = (response, code, value) => {response.writeHead(code, {'content-type': 'application/json', 'cache-control': 'no-store'}); response.end(JSON.stringify(value));};
const readJob = async id => JSON.parse(await fs.readFile(path.join(jobsRoot, safeId(id), 'status.json'), 'utf8'));
async function body(request) {
  let text = ''; for await (const chunk of request) {text += chunk; if (Buffer.byteLength(text) > 110000) throw Error('Request too large');}
  return JSON.parse(text);
}
const server = http.createServer(async (request, response) => {
  try {
    if (request.headers.host !== host || request.headers.origin && request.headers.origin !== origin) return json(response, 403, {error: 'Local preview only'});
    const url = new URL(request.url, origin), pathname = url.pathname;
    response.setHeader('x-content-type-options', 'nosniff'); response.setHeader('referrer-policy', 'no-referrer');
    response.setHeader('content-security-policy', "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'");
    if (pathname.startsWith('/api/')) {
      if (!matches(request.headers['x-hadron-preview']) && !(pathname.endsWith('/video') && matches(url.searchParams.get('token')))) return json(response, 403, {error: 'Preview session is no longer available. Reload this page.'});
      if (pathname === '/api/revisions' && request.method === 'GET') return json(response, 200, await store.list(scope));
      if (pathname === '/api/render' && request.method === 'POST') {
        if (active.size) return json(response, 409, {error: 'An export is already running. Wait or stop it first.'});
        const {revisionId} = await body(request); await store.load(scope, revisionId);
        const id = randomUUID(), directory = path.join(jobsRoot, id), job = {id, scope, revisionId, state: 'queued', stage: 'Waiting', created: new Date().toISOString()};
        await atomicJson(path.join(directory, 'request.json'), job); await atomicJson(path.join(directory, 'status.json'), job);
        const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/TOKEN|SECRET|PASSWORD|API_KEY|ANTHROPIC|OPENAI/i.test(key)));
        const child = spawn(process.execPath, [path.join(root, 'render.mjs'), id], {cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env}); active.set(id, child);
        const log = await fs.open(path.join(directory, 'worker.log'), 'a');
        child.stdout.on('data', chunk => log.write(chunk).catch(() => {})); child.stderr.on('data', chunk => log.write(chunk).catch(() => {}));
        child.once('error', async error => {await atomicJson(path.join(directory, 'status.json'), {...job, state: 'failed', error: error.message});});
        child.once('close', async () => {try {const saved = await readJob(id); if (!terminal(saved.state)) await atomicJson(path.join(directory, 'status.json'), {...saved, state: 'failed', stage: 'Interrupted', error: 'Export ended before it could be verified. Your scene is saved.'});} finally {active.delete(id); await log.close();}});
        return json(response, 202, job);
      }
      const match = pathname.match(/^\/api\/jobs\/([\w-]+)(?:\/(cancel|video))?$/);
      if (match) {
        const [, id, action] = match, job = await readJob(id);
        if (action === 'cancel' && request.method === 'POST') {if (!terminal(job.state)) await fs.writeFile(path.join(jobsRoot, id, 'cancel.requested'), 'stop'); return json(response, 200, job);}
        if (!action && request.method === 'GET') return json(response, 200, job);
        if (action === 'video' && request.method === 'GET' && job.state === 'completed') {
          const file = path.join(jobsRoot, id, 'video.mp4'), info = await fs.stat(file);
          response.writeHead(200, {'content-type': 'video/mp4', 'content-length': info.size, 'content-disposition': 'attachment; filename="hadron-animation.mp4"'}); createReadStream(file).pipe(response); return;
        }
      }
      return json(response, 404, {error: 'Preview item was not found'});
    }
    if (request.method !== 'GET') return json(response, 405, {error: 'Unsupported request'});
    if (pathname === '/') {response.setHeader('content-type', 'text/html'); response.setHeader('cache-control', 'no-store'); return response.end((await fs.readFile(path.join(dist, 'index.html'), 'utf8')).replace('__PREVIEW_TOKEN__', token));}
    const model = pathname.match(/^\/models\/([a-z0-9-]+\.glb)$/), name = model && modelForFile(model[1]);
    if (name) {const bytes = await readModel(root, name); response.writeHead(200, {'content-type': 'model/gltf-binary', 'content-length': bytes.length}); return response.end(bytes);}
    // Only Vite-generated assets, never an arbitrary filesystem path.
    if (!/^\/assets\/[a-zA-Z0-9_.-]+\.(js|css)$/.test(pathname)) return json(response, 404, {error: 'Not found'});
    const file = path.join(dist, pathname.slice(1)), content = await fs.readFile(file);
    response.setHeader('content-type', pathname.endsWith('.js') ? 'text/javascript' : 'text/css'); response.end(content);
  } catch (error) {if (!response.headersSent) json(response, error.code === 'ENOENT' ? 404 : 400, {error: error.code === 'ENOENT' ? 'Saved scene was not found' : error.message}); else response.end();}
});
server.listen(port, '127.0.0.1', () => console.log(`Hadron animation preview: ${origin}`));
server.on('error', error => {console.error(error.message); process.exitCode = 1;});
async function shutdown() {for (const [id] of active) await fs.writeFile(path.join(jobsRoot, id, 'cancel.requested'), 'stop'); server.close();}
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
