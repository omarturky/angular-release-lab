const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { chromium } = require('playwright');
const start = require('../serve.cjs');

let server, browser, url;
before(async () => {
  server = start(0);
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function setup(t, width = 1060) {
  const page = await browser.newPage({ viewport: { width, height: 670 } });
  t.after(() => page.close());
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, []));
  const click = name => page.getByRole('button', { name, exact: true }).click();
  const see = text => page.getByText(text, { exact: true }).waitFor();
  return { page, click, see };
}

test('load Dispatch on demand and roll back without resetting siblings', async t => {
  const { page, click, see } = await setup(t);
  const entries = [];
  page.on('request', req => {
    if (req.url().endsWith('/remoteEntry.js')) entries.push(new URL(req.url()).pathname);
  });
  await page.goto(url);
  await see('Dispatch v1 is live');
  await click('Add request');
  await click('Show month');
  assert.deepEqual(entries.sort(), ['/dispatch1/remoteEntry.js', '/intake/remoteEntry.js', '/reports/remoteEntry.js']);
  await click('Load Dispatch v2');
  await see('Dispatch v2 is live');
  await click('Filter urgent');
  await see('3 urgent');
  await see('8 open');
  await see('88% on time');
  if (process.env.CAPTURE_DEMO) await page.screenshot({ path: 'demo.png', fullPage: true });
  await click('Roll back to v1');
  await see('Dispatch v1 is live');
  await see('Standard queue');
  await see('8 open');
  await see('88% on time');
  assert.equal(entries.length, 4);
  assert.equal(entries[3], '/dispatch2/remoteEntry.js');
});

test('a failed upgrade preserves the current panel and leaves Intake usable', async t => {
  const { page, click, see } = await setup(t);
  await page.route('**/dispatch2/remoteEntry.js', route => route.abort());
  await page.goto(url);
  await click('Load Dispatch v2');
  await see('Update unavailable. The current version is still running. Refresh to retry.');
  await see('Dispatch v1 is live');
  await see('Standard queue');
  await click('Add request');
  await see('8 open');
});

test('a missing initial remote affects only its slot', async t => {
  const { page, click, see } = await setup(t);
  await page.route('**/dispatch1/remoteEntry.js', route => route.abort());
  await page.goto(url);
  await see('dispatch unavailable');
  await click('Show month');
  await see('88% on time');
  assert.equal(await page.getByText('Dispatch v1 is live').count(), 0);
});

test('the version switch fits on a phone', async t => {
  const { page, click, see } = await setup(t, 390);
  await page.goto(url);
  await click('Load Dispatch v2');
  await see('Filter urgent');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
});
