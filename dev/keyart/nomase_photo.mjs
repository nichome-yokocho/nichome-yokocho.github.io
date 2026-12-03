// 呑ませバトルの「撮影用」ビルド(公開しない)。dev/nomase で実行: node ../keyart/nomase_photo.mjs
import { build } from 'esbuild';
import fs from 'fs';
const parts = ['p1_core.js', 'p2a_city.js', 'p2b_park.js', 'p2c_hotels_nav.js', 'p3_chars.js', 'p3b_fx.js', 'p4_game.js'];
const hook = `
window.__ph = { G, camera, scene, renderer, THREE, throwDrink, throwRocket, surfaceAt, startMatch };
const __uc = updateCamera; updateCamera = function (dt, f) { if (window.__camFix) { const [p, l] = window.__camFix; camera.position.set(p[0], p[1], p[2]); camera.lookAt(l[0], l[1], l[2]); } else __uc(dt, f); };
const __ap = addProj; addProj = function (p) { __ap(p); if (p.mesh) p.mesh.scale.multiplyScalar(window.__pscale || 1); };
const __up = updateProjectiles; updateProjectiles = function (dt) { if (!window.__pfreeze) __up(dt); }; window.__ph.stepProj = (dt) => __up(dt);
const __ua = updateAI; updateAI = function (f, dt) { if (!window.__freeze) __ua(f, dt); };
`;
fs.writeFileSync('src/_photo.js', parts.map((p) => fs.readFileSync('src/' + p, 'utf8')).join('\n') + hook);
const r = await build({ entryPoints: ['src/_photo.js'], bundle: true, format: 'iife', write: false, target: 'es2020' });
fs.unlinkSync('src/_photo.js');
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
fs.writeFileSync('/tmp/nphoto/index.html', fs.readFileSync('src/template.html', 'utf8').replace('/*BUNDLE*/', () => js));
console.log('ok');
