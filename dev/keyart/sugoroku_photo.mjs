// すごろくの「撮影用」ビルド(公開しない)。dev/sugoroku で実行: node ../keyart/sugoroku_photo.mjs
import { build } from 'esbuild';
import fs from 'fs';
const src = fs.readFileSync('src/main.js', 'utf8').replace('PIXF = Math.max(1.5, Math.min(VW, VH) / 260);', 'PIXF = window.__pixf || Math.max(1.5, Math.min(VW, VH) / 260);');
fs.writeFileSync('src/_photo.js', src);
const r = await build({ entryPoints: ['src/_photo.js'], bundle: true, format: 'iife', write: false, target: 'es2020' });
fs.unlinkSync('src/_photo.js');
fs.mkdirSync('/tmp/sphoto', { recursive: true });
fs.writeFileSync('/tmp/sphoto/index.html', fs.readFileSync('src/template.html', 'utf8').replace('/*BUNDLE*/', () => r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')));
console.log('ok');
