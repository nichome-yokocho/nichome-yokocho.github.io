// 使い方: cd dev/sugoroku && npm install three@0.187.0 esbuild && node build.mjs
// → ../../games/sugoroku/index.html を作り直す
import { build } from 'esbuild';
import fs from 'fs';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync('src/template.html', 'utf8').replace('/*BUNDLE*/', () => js);
fs.mkdirSync('../../games/sugoroku', { recursive: true });
fs.writeFileSync('../../games/sugoroku/index.html', html);
console.log('ok', (html.length / 1024).toFixed(0) + 'KB');
