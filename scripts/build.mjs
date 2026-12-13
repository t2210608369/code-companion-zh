// Builds a single self-contained file. No server or package manager is needed to read it.
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const result = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  charset: 'utf8',
  target: ['es2022'],
  metafile: true,
  legalComments: 'none',
});
const modules = [
  ...new Set(
    Object.keys(result.metafile.inputs)
      .filter((k) => k.startsWith('node_modules/'))
      .map((x) =>
        x
          .split('/')
          .slice(1, x.includes('/@lezer/') ? 3 : 2)
          .join('/'),
      ),
  ),
].sort();
const text = async (file) => readFile(file, 'utf8');
const notices = [await text('LICENSE')];
for (const m of modules) {
  const root = resolve('node_modules', m);
  const pkg = JSON.parse(await text(root + '/package.json'));
  const license = await text(root + '/LICENSE');
  notices.push(pkg.name + ' ' + pkg.version + '\n\n' + license.trim());
}
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/\r\n/g, '\n');
const hash = createHash('sha256').update(js).digest('base64');
const css = await text('src/styles.css');
const html =
  '<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8">' +
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'sha256-' +
  hash +
  "'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'\">" +
  '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f5f6fb"><title>代码伴读 · 读懂 AI 写的代码</title>' +
  '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 40 40%22%3E%3Crect width=%2240%22 height=%2240%22 rx=%2210%22 fill=%22%23564be9%22/%3E%3Cpath d=%22M16 13L8 20L16 27M24 13L32 20L24 27%22 fill=%22none%22 stroke=%22white%22 stroke-width=%223%22/%3E%3C/svg%3E">' +
  '<style>' +
  css +
  '</style></head><body><a class="skip" href="#main">跳到正文</a><header id="header"></header><main id="main" tabindex="-1"></main>' +
  '<dialog id="modal" aria-labelledby="mod-title"></dialog><div id="toast" role="status" aria-live="polite"></div>' +
  '<noscript>请在开启 JavaScript 的浏览器中打开此文件。工具不会运行你导入的代码。</noscript>' +
  '<script type="application/json" id="workbook">{}</script>' +
  '<template id="licenses">' +
  escape(notices.join('\n\n--------------------------------\n\n')) +
  '</template>' +
  '<script>' +
  js +
  '</script></body></html>';
await mkdir('dist', { recursive: true });
await writeFile('dist/index.html', html);
console.log(
  'dist/index.html',
  Math.ceil(Buffer.byteLength(html) / 1024),
  'KiB · ' + modules.length + ' dependency licenses embedded',
);
