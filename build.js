#!/usr/bin/env node
// Sunset Circuit 2 build: joins src/ and assets/ back into ONE offline index.html.
//
//   node build.js          rebuild index.html from src/ and assets/
//   node build.js --check  exit with an error if index.html is out of date
//
// How it works (no npm packages needed):
//   * src/index.html is the page skeleton. Every line of the form
//       // @include src/physics/player.js      (or /* @include ... */)
//     is replaced by that file's contents, exactly as they are on disk.
//   * Inside any included file, @asset(fonts/orbitron-500.woff2) is replaced by
//     the base64 of assets/fonts/orbitron-500.woff2 (fonts, icons, sounds).
//   * Nothing is minified or reordered, so the output is the same bytes you
//     would get by pasting the files together by hand.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SHELL = 'src/index.html';
const OUT = 'index.html';
const INCLUDE = /^[ \t]*(?:\/\/|\/\*|<!--)[ \t]*@include[ \t]+(\S+?)[ \t]*(?:\*\/|-->)?[ \t]*\r?\n?$/;
const ASSET = /@asset\(([^)\s]+)\)/g;

function read(rel, enc) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) throw new Error('missing file: ' + rel);
  return fs.readFileSync(file, enc);
}

function build() {
  const used = [];
  const lines = read(SHELL, 'utf8').split(/(?<=\n)/);
  const parts = lines.map(line => {
    const m = line.match(INCLUDE);
    if (!m) return line;
    used.push(m[1]);
    return read(m[1], 'utf8').replace(ASSET, (_, a) => read(path.join('assets', a)).toString('base64'));
  });
  return { html: parts.join(''), used };
}

try {
  const { html, used } = build();
  const kb = n => (n / 1024).toFixed(0) + ' KB';
  if (process.argv.includes('--check')) {
    const now = fs.existsSync(path.join(ROOT, OUT)) ? fs.readFileSync(path.join(ROOT, OUT), 'utf8') : '';
    if (now !== html) { console.error(OUT + ' is out of date (or was edited directly). Run: node build.js'); process.exit(1); }
    console.log(OUT + ' is up to date (' + used.length + ' files, ' + kb(Buffer.byteLength(html)) + ').');
  } else {
    fs.writeFileSync(path.join(ROOT, OUT), html);
    console.log('Built ' + OUT + ' from ' + used.length + ' files (' + kb(Buffer.byteLength(html)) + ').');
    // Time Trial medals: warn when a track or the physics changed after its times were made.
    require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'src/ai/medal-runs.cjs'), '--check'], { stdio: 'inherit' });
  }
} catch (e) {
  console.error('Build failed: ' + e.message);
  process.exit(1);
}
