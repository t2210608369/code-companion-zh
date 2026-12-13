import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

// Run against a local build only. No accounts or external services are used.
const browser = await chromium.launch({
  headless: true,
  channel: process.env.BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'),
});
const page = await browser.newPage({ viewport: { width: 1366, height: 820 } });
page.setDefaultTimeout(4000);
const errors = [],
  network = [];
page.on('pageerror', (err) => errors.push(err.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 160));
});
page.on('request', (r) => {
  if (/^https?:/.test(r.url())) network.push(r.url());
});
const loc = (s) => page.locator(s).first();
const act = (k) => loc('[data-do="' + k + '"]').click();
const read = (sel) => loc(sel).innerText();
const value = (sel) => loc(sel).inputValue();
const fill = (sel, s) => loc(sel).fill(s);
const mobileFits = async () =>
  assert.ok(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    'mobile horizontal overflow',
  );
const url = pathToFileURL(resolve('dist/index.html')).href;
try {
  await page.goto(url);
  assert.match(await read('#note'), /11\.52/);
  assert.equal(await page.locator('.code-line').count(), 7);
  await fill('#demoVal', '250');
  await loc('#demoVal').press('Tab');
  assert.match(await read('.code-line.selected'), /250/);
  assert.match(await read('#note'), /10 秒/);
  await act('play');
  assert.ok((await loc('#play').getAttribute('aria-label')) === '暂停示例');
  await act('play');
  await act('line:4');
  await fill('#demoVal', 'A NEW TITLE');
  assert.equal(await read('#title'), 'A NEW TITLE');
  await act('reset');
  assert.match(await read('#title'), /GOLDEN/);
  await act('learn');
  assert.match(await read('.progress-label'), /1 \/ 7/);
  await act('quiz');
  await act('answer:1');
  assert.match(await read('dialog'), /再想想/);
  await act('answer:0');
  assert.match(await read('dialog'), /答对/);
  await act('close');
  console.log('PASS timing exercise, preview, progress and quiz');
  for (const id of ['video', 'style', 'price', 'discount', 'caption']) {
    await act('examples');
    await act('lesson:' + id);
    const n = await page.locator('.code-line').count();
    for (let i = 0; i < n; i++) {
      await act('line:' + i);
      assert.ok((await read('.ex-body')).length >= 10);
    }
  }
  await act('tab:dict');
  await fill('#dictionary', 'fps');
  assert.match(await read('#terms'), /帧率/);
  await act('tab:diff');
  await act('compare');
  assert.match(await read('#compared'), /38 帧/);
  await act('askDiff');
  assert.match(await value('#draft'), /修改后/);
  await act('close');
  await act('clear:0');
  await act('clear:1');
  await fill('#version0', 'a=2');
  await fill('#version1', 'a=2');
  await act('compare');
  assert.match(await read('#compared'), /一致/);
  console.log('PASS all built-in lines, dictionary and diff');
  await act('import');
  await act('fill');
  await act('confirmInput');
  await act('line:2');
  assert.match(await read('#trace'), /123/);
  await act('symbol:price');
  await loc('.rel-row button').click();
  assert.match(await read('.code-line.selected'), /price = 39/);
  await act('search');
  await fill('#find', '#5');
  await loc('#find').press('Enter');
  assert.match(await read('.code-line.selected'), /const total/);
  await act('edit');
  await fill('#paste', 'const price = 20;');
  await act('confirmInput');
  await act('toDiff');
  await act('compare');
  assert.match(await read('#compared'), /price/);
  console.log('PASS code import, arithmetic, name lookup, line search, edit and compare');
  await act('import');
  const q = String.fromCharCode(96).repeat(3);
  await fill('#paste', q + 'python\npassword = "example-value"\nprint(password)\n' + q);
  await act('confirmInput');
  assert.equal(await page.locator('.code-line').count(), 2);
  assert.match(await read('.filename'), /Python/);
  await act('ask');
  assert.doesNotMatch(await value('#draft'), /example-value/);
  await act('askKind:error');
  assert.match(await value('#draft'), /报错/);
  await act('close');
  await act('import');
  await fill('#paste', '<p>Just text</p>\n<button>Test text</button>');
  await act('confirmInput');
  assert.equal(await page.locator('#codebox p').count(), 0);
  assert.match(await read('#codebox'), /<p>Just text/);
  await act('import');
  await act('input:file');
  await page.setInputFiles('#file', [
    {
      name: 'first.js',
      buffer: Buffer.from('function sum(a,b){return a+b}'),
      mimeType: 'text/javascript',
    },
    { name: 'second.py', buffer: Buffer.from('print(12)'), mimeType: 'text/plain' },
  ]);
  await page.locator('#stage-list').getByText('first.js').waitFor();
  await act('confirmInput');
  await act('file:1');
  assert.match(await read('h1'), /second.py/);
  assert.ok(
    !JSON.stringify(await page.evaluate(() => ({ ...localStorage }))).includes('example-value'),
  );
  console.log('PASS fences, prompt masking, literal text and multi-file reader');
  await page.setViewportSize({ width: 375, height: 780 });
  await mobileFits();
  await act('examples');
  await act('lesson:caption');
  await mobileFits();
  await act('line:3');
  await fill('#demoVal', '100');
  assert.match(await read('#note'), /4 秒/);
  await mobileFits();
  await act('tab:diff');
  await act('sampleDiff');
  await mobileFits();
  await act('tab:dict');
  await mobileFits();
  await act('help');
  await mobileFits();
  await act('close');
  assert.deepEqual(network, []);
  assert.deepEqual(errors, []);
  console.log('PASS narrow layout, no external page requests or runtime errors');
} finally {
  await browser.close();
}
