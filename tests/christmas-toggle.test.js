'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const handler = require('../api/handler');

test('Christmas appearance setting gates every festive homepage asset', async t => {
  const appearance = { enabled: true, mode: 'manual', start: '', end: '' };
  handler.configureLocalProduction({ settings: () => appearance, request: async () => [] });
  const server = http.createServer((req, res) => handler(req, res));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = `http://127.0.0.1:${server.address().port}`;

  let response = await fetch(origin + '/');
  let html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /data-season="christmas"/);
  assert.match(html, /\/css\/christmas\.css/);
  assert.match(html, /\/js\/christmas\.js/);
  assert.match(html, /class="flight"/);

  appearance.enabled = false;
  response = await fetch(origin + '/');
  html = await response.text();
  assert.equal(response.status, 200);
  assert.doesNotMatch(html, /data-season="christmas"/);
  assert.doesNotMatch(html, /\/css\/christmas\.css/);
  assert.doesNotMatch(html, /\/js\/christmas\.js/);
  assert.doesNotMatch(html, /class="flight"/);
  assert.match(html, /id="heroMainHeading"/);
  assert.match(html, /id="featuredProducts"/);
});
