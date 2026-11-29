import path from 'node:path';
import fs from 'node:fs/promises';
export const base = path.resolve(process.env.HADRON_ANIMATION_DATA ?? 'D:/Hadron-Video');
export const revisionsRoot = path.join(base, 'projects', 'animation');
export const jobsRoot = path.join(base, 'outputs', 'animation');
export const cacheRoot = path.join(base, 'cache', 'animation');
export const scope = {projectId: 'animation-prototype', chatId: 'editable-demo'};
export async function atomicJson(filename, value) {
  const temp = filename + '.' + process.pid + '.tmp';
  await fs.mkdir(path.dirname(filename), {recursive: true});
  await fs.writeFile(temp, JSON.stringify(value, null, 2));
  for (let i = 0; ; i++) {try {await fs.rename(temp, filename); return;} catch (e) {if (i >= 50 || !['EPERM', 'EACCES', 'EBUSY'].includes(e.code)) throw e; await new Promise(resolve => setTimeout(resolve, 20));}}
}
