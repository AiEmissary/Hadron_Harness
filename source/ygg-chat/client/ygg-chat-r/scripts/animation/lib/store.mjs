import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {validateScene, editScene} from './scene.mjs';

export function safeId(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(value)) throw Error('Invalid identifier');
  return value;
}
export function createStore(root) {
  const directory = scope => path.join(root, safeId(scope.projectId), safeId(scope.chatId));
  const filename = (scope, id) => path.join(directory(scope), safeId(id) + '.json');
  const load = async (scope, id) => {
    const data = JSON.parse(await fs.readFile(filename(scope, id), 'utf8'));
    if (data.projectId !== scope.projectId || data.chatId !== scope.chatId || data.id !== id) throw Error('Scene belongs to another chat');
    validateScene(data.scene); return data;
  };
  const save = async (scope, scene, parent = null) => {
    validateScene(scene); await fs.mkdir(directory(scope), {recursive: true});
    const revision = {id: randomUUID(), projectId: scope.projectId, chatId: scope.chatId, parentId: parent?.id ?? null, sceneId: parent?.sceneId ?? randomUUID(), created: new Date().toISOString(), scene};
    // Exclusive immutable files: every edit is a new revision, never an overwrite.
    await fs.writeFile(filename(scope, revision.id), JSON.stringify(revision, null, 2), {flag: 'wx'});
    return revision;
  };
  return {load, create: (scope, scene) => save(scope, validateScene(scene)),
    edit: async (scope, id, changes) => { const parent = await load(scope, id); return save(scope, editScene(parent.scene, changes), parent); },
    list: async scope => {
      let names; try { names = await fs.readdir(directory(scope)); } catch (error) { if (error.code === 'ENOENT') return []; throw error; }
      const revisions = await Promise.all(names.filter(name => /^[\w-]+\.json$/.test(name)).map(name => load(scope, name.slice(0, -5))));
      return revisions.sort((a, b) => a.created.localeCompare(b.created));
    }};
}
