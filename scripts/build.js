// Builds dist/index.html: the whole game in one self-contained file (CSS and JS inlined).
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const root = fileURLToPath(new URL('..', import.meta.url));

const js = await build({ entryPoints: [root + 'src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false });
const css = await build({ entryPoints: [root + 'src/style.css'], bundle: true, minify: true, write: false });
const code = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync(root + 'index.html', 'utf8')
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css.outputFiles[0].text}</style>`)
  .replace(/<script type="module" src="src\/main.js"><\/script>/, () => `<script>${code}</script>`)
  .replace(/href="icons\/icon.svg"/, () => `href="data:image/svg+xml;base64,${readFileSync(root + 'icons/icon.svg').toString('base64')}"`);
mkdirSync(root + 'dist', { recursive: true });
writeFileSync(root + 'dist/index.html', html);
console.log(`dist/index.html  ${(html.length / 1024).toFixed(1)} KB`);
