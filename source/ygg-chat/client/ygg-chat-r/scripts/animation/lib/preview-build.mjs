import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash, randomUUID} from 'node:crypto';

const message = 'The animation preview needs updating after a runtime change. Rebuild or update the local animation runtime. Your saved scene is unchanged.';
async function hashes(root, directories, initial = []) {
  const files = [...initial];
  const walk = async relative => {
    for (const entry of await fs.readdir(path.join(root, relative), {withFileTypes: true})) {
      const name = relative + '/' + entry.name;
      if (entry.isSymbolicLink()) throw Error(message);
      if (entry.isDirectory()) await walk(name);
      else if (entry.isFile()) files.push(name);
    }
  };
  for (const directory of directories) await walk(directory);
  return Object.fromEntries(await Promise.all(files.sort().map(async name => [name, createHash('sha256').update(await fs.readFile(path.join(root, name))).digest('hex')])));
}
const inputs = root => hashes(root, ['src','lib'], ['package.json','package-lock.json','vite.config.mjs','index.html','embed.html']);
const outputs = root => hashes(path.join(root,'dist'), ['assets'], ['index.html','embed.html']);
/** Stamp the exact renderer/schema/catalogue sources used by Vite, never local paths or account data. */
export async function writePreviewBuild(root) {
  const filename = path.join(root, 'dist', 'preview-build.json'), temp = filename + '.' + randomUUID() + '.tmp';
  await fs.mkdir(path.dirname(filename), {recursive: true});
  await fs.writeFile(temp, JSON.stringify({version: 1, files: await inputs(root), outputs: await outputs(root)}, null, 2));
  await fs.rename(temp, filename);
}
/** Refuse source-only updates instead of sending scenes to an older compiled validator. */
export async function assertPreviewBuild(root) {
  try {
    const saved = JSON.parse(await fs.readFile(path.join(root, 'dist', 'preview-build.json'), 'utf8'));
    if (saved.version !== 1 || JSON.stringify(saved.files) !== JSON.stringify(await inputs(root)) || JSON.stringify(saved.outputs) !== JSON.stringify(await outputs(root))) throw Error(message);
  } catch { throw Error(message); }
}
