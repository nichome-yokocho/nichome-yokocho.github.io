// 使い方: cd dev/nomase && npm install three@0.187.0 peerjs@1.5.5 esbuild && node build.mjs
// → ../../games/nomase/index.html を作り直す
import { build } from 'esbuild';
import fs from 'fs';
const parts = ['p1_core.js', 'p2a_city.js', 'p2b_park.js', 'p2c_hotels_nav.js', 'p2e_station_stage.js', 'p2f_kabuki_stage.js', 'p2g_gym_stage.js', 'p3_chars.js', 'p3b_fx.js', 'p4_game.js'];
fs.writeFileSync('src/main.js', parts.map((p) => fs.readFileSync('src/' + p, 'utf8')).join('\n'));
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync('src/template.html', 'utf8').replace('/*BUNDLE*/', () => js).replace(/href="\.\.\/\.\.\/"/, 'href="../../index.html"');
fs.writeFileSync('../../games/nomase/index.html', html);
console.log('ok', (html.length / 1024).toFixed(0) + 'KB');
