// A local data interface for a future Hadron tool bridge. Does not send provider requests.
import fs from 'node:fs/promises';
import {createStore, safeId} from '../lib/store.mjs';
import {revisionsRoot} from '../lib/paths.mjs';
const [operation, projectId, chatId, input, revisionId] = process.argv.slice(2);
if (!['create', 'edit', 'list'].includes(operation) || !projectId || !chatId) throw Error('Usage: node scripts/scene-command.mjs create|edit|list PROJECT_ID CHAT_ID [JSON_FILE] [BASE_REVISION_ID]');
const scope = {projectId: safeId(projectId), chatId: safeId(chatId)}, store = createStore(revisionsRoot);
const result = operation === 'list' ? await store.list(scope) : operation === 'create' ? await store.create(scope, JSON.parse(await fs.readFile(input, 'utf8'))) : await store.edit(scope, safeId(revisionId), JSON.parse(await fs.readFile(input, 'utf8')));
console.log(JSON.stringify(result, null, 2));
