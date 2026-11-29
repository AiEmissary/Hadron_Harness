// Bundled CC0 models live in <runtime>/models and are served or exported only after their catalogue hash matches.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {MODELS} from './models.mjs';

const verified = new Map();
const byFile = new Map(Object.entries(MODELS).map(([name, entry]) => [entry.file, name]));

export const modelsDir = root => path.join(root, 'models');
/** Catalogue name for a requested file name, or null. Only exact catalogue file names are recognised. */
export const modelForFile = file => byFile.get(file) ?? null;

/** Reads a catalogue model and checks size and SHA-256; a missing or altered file is refused. */
export async function readModel(root, name) {
  const entry = MODELS[name];
  if (!entry) throw Error('Unknown model');
  const file = path.join(modelsDir(root), entry.file), info = await fs.stat(file).catch(() => null);
  if (!info) throw Error(`The ${entry.title} model is not installed. Run scripts/fetch-models.mjs in the animation runtime.`);
  const cached = verified.get(file);
  if (cached && cached.mtimeMs === info.mtimeMs && cached.size === info.size) return cached.bytes;
  const bytes = await fs.readFile(file);
  if (bytes.length !== entry.bytes || createHash('sha256').update(bytes).digest('hex') !== entry.sha256) throw Error(`The ${entry.title} model file does not match the catalogue. Run scripts/fetch-models.mjs again.`);
  verified.set(file, {bytes, mtimeMs: info.mtimeMs, size: info.size});
  return bytes;
}
export const sceneModels = scene => [...new Set(scene.nodes.filter(node => node.kind === 'model').map(node => node.model))];
/** Copies the verified models a scene uses into a render job's public folder. */
export async function stageModels(root, scene, publicDir) {
  const names = sceneModels(scene);
  if (!names.length) return;
  await fs.mkdir(path.join(publicDir, 'models'), {recursive: true});
  for (const name of names) await fs.writeFile(path.join(publicDir, 'models', MODELS[name].file), await readModel(root, name));
}
