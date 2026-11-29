import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {ensureBrowser} from '@remotion/renderer';
import {base} from '../lib/paths.mjs';
const browserInfo = await ensureBrowser({logLevel: 'warn'});
const output = path.join(base, 'outputs', 'animation-validation'); await fs.mkdir(output, {recursive: true});
const browser = await chromium.launch({executablePath: browserInfo.path, headless: true, args: ['--use-gl=angle'], env: {...process.env, TEMP: path.join(base, 'temp'), TMP: path.join(base, 'temp')}});
const page = await browser.newPage({viewport: {width: 1180, height: 880}}), errors = [];
page.on('pageerror', e => errors.push(e.message));
const results = [];
try {
  await page.goto('http://127.0.0.1:43128');
  await page.waitForFunction(() => document.querySelectorAll('#revision option').length === 4);
  const token = await page.locator('meta[name="hadron-preview-token"]').getAttribute('content');
  const api = async (route, data) => {const response = await fetch('http://127.0.0.1:43128/api/' + route, {headers: {'x-hadron-preview': token, 'content-type': 'application/json'}, ...(data ? {method: 'POST', body: JSON.stringify(data)} : {})}); return {code: response.status, body: await response.json()};};
  const revisions = (await api('revisions')).body;
  const unauthorized = await fetch('http://127.0.0.1:43128/api/revisions'); assert.equal(unauthorized.status, 403);
  const crossOrigin = await fetch('http://127.0.0.1:43128/api/revisions', {headers: {origin: 'https://example.com', 'x-hadron-preview': token}}); assert.equal(crossOrigin.status, 403);
  await page.locator('main svg').first().waitFor();
  await page.screenshot({path: path.join(output, 'preview-2d.png'), fullPage: true});
  // The same saved data feeds preview and export. Exercise original and both revisions.
  for (let index = 0; index < revisions.length; index++) {
    const revision = revisions[index];
    await page.selectOption('#revision', revision.id);
    if (revision.scene.dimension === '3d') {await page.locator('canvas').waitFor(); await page.waitForTimeout(2000); await page.screenshot({path: path.join(output, 'preview-3d.png'), fullPage: true});}
    await page.getByRole('button', {name: 'Export MP4', exact: true}).click();
    await page.waitForFunction(() => document.querySelector('.status')?.textContent.includes('Exporting'), undefined, {timeout: 10000});
    const busy = await api('render', {revisionId: revision.id}); assert.equal(busy.code, 409);
    await page.waitForFunction(() => /MP4 ready|Not finished/.test(document.querySelector('.status')?.textContent ?? ''), undefined, {timeout: 240000});
    const status = await page.locator('.status').innerText();
    assert.ok(status.startsWith('MP4 ready'), await page.locator('main').innerText());
    // No provider requests involved. Download a verified MP4 through the UI.
    const downloadEvent = page.waitForEvent('download'); await page.getByRole('button', {name: 'Save MP4', exact: true}).click();
    const download = await downloadEvent; const filename = path.join(output, `scene-${index + 1}.mp4`); await download.saveAs(filename);
    results.push({revisionId: revision.id, dimension: revision.scene.dimension, file: filename, bytes: (await fs.stat(filename)).size});
    console.log(`Verified preview/export ${index + 1}: ${revision.scene.dimension}`);
  }
  // Start another export then stop it. A cancelled file must never be downloadable.
  const created = await api('render', {revisionId: revisions[0].id}); assert.equal(created.code, 202);
  await api(`jobs/${created.body.id}/cancel`, {});
  let cancelled;
  for (let n = 0; n < 100; n++) {cancelled = (await api(`jobs/${created.body.id}`)).body; if (['stopped', 'failed', 'completed'].includes(cancelled.state)) break; await new Promise(r => setTimeout(r, 300));}
  assert.equal(cancelled.state, 'stopped');
  assert.equal((await fetch(`http://127.0.0.1:43128/api/jobs/${created.body.id}/video?token=${token}`)).status, 404);
  await page.reload(); await page.waitForFunction(() => document.querySelectorAll('#revision option').length === 4);
  assert.equal(await page.getByRole('button', {name: 'Export MP4', exact: true}).count(), 1);
  assert.deepEqual(errors, []);
  await fs.writeFile(path.join(output, 'checks.json'), JSON.stringify({success: true, results, cancellation: cancelled.state, browserErrors: errors, testedAt: new Date().toISOString()}, null, 2));
  console.log('Preview, saved revisions, MP4 downloads, cancellation and request isolation passed.');
} finally {await browser.close();}
