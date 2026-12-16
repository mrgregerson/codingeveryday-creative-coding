import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

test('About uses a modal and the preview footer has no duplicate publishing help', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const js = await readFile(new URL('../studio.js', import.meta.url), 'utf8');
  assert.match(html, /<dialog id="about-web" aria-labelledby="about-web-title">/);
  assert.doesNotMatch(html, /<details id="about-web"/);
  assert.doesNotMatch(html, /<summary>Finish and publish<\/summary>/);
  for (const id of ['save', 'download-project', 'open', 'export', 'preview-note']) assert.match(html, new RegExp('id="' + id + '"'));
  assert.match(html, /id="runtimePanel"/);
  assert.match(html, /Stop cannot interrupt a synchronous infinite loop/);
  const handler = js.split('\n').find(line => line.startsWith("$('show-about').onclick="));
  assert.match(handler, /showModal\(\)/);
  assert.doesNotMatch(handler, /setView|scrollIntoView/);
});
