'use strict';
// Copies KaTeX from node_modules into assets/vendor/katex so pages need no CDN.
const fs = require('fs');
const path = require('path');
const { ROOT } = require('../tts/fish');

const src = path.join(ROOT, 'node_modules', 'katex', 'dist');
const dest = path.join(ROOT, 'assets', 'vendor', 'katex');
fs.mkdirSync(dest, { recursive: true });
fs.copyFileSync(path.join(src, 'katex.min.js'), path.join(dest, 'katex.min.js'));
fs.copyFileSync(path.join(src, 'katex.min.css'), path.join(dest, 'katex.min.css'));
fs.cpSync(path.join(src, 'fonts'), path.join(dest, 'fonts'), { recursive: true });
fs.copyFileSync(path.join(ROOT, 'node_modules', 'katex', 'LICENSE'), path.join(dest, 'LICENSE'));
console.log('KaTeX copied to assets/vendor/katex');
