// Downloads the catalogue's CC0 models (Quaternius via Poly Pizza) into <runtime>/models, verifying each SHA-256.
// Usage: node scripts/fetch-models.mjs   (existing verified files are kept)
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {MODELS} from '../lib/models.mjs';
import {modelsDir, readModel} from '../lib/model-files.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = modelsDir(root);
await fs.mkdir(dir, {recursive: true});
let fetched = 0, kept = 0;
for (const [name, entry] of Object.entries(MODELS)) {
  try { await readModel(root, name); kept++; continue; } catch {}
  const response = await fetch(entry.download, {headers: {'user-agent': 'Hadron animation model setup'}});
  if (!response.ok) throw Error(`${entry.title}: download failed (${response.status})`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length !== entry.bytes || createHash('sha256').update(bytes).digest('hex') !== entry.sha256) throw Error(`${entry.title}: downloaded file does not match the catalogue`);
  const target = path.join(dir, entry.file), temp = target + '.partial';
  await fs.writeFile(temp, bytes); await fs.rename(temp, target); fetched++;
}
console.log(`Models ready: ${kept} already present, ${fetched} downloaded (${Object.keys(MODELS).length} total, CC0).`);
