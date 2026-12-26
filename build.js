#!/usr/bin/env node
// Sunset Circuit 2 build: joins src/ and assets/ into the game, twice.
//
//   node build.js          rebuild both versions from src/ and assets/
//   node build.js --check  exit with an error if index.html is out of date
//
//   index.html                                 the online game (GitHub Pages). Songs stay separate files in
//                                              assets/music/ and are downloaded when they play. Committed.
//   offline/sunset-circuit-2-offline.html      one file with the songs inside, for playing without internet and for
//                                              testing by double-click. Not committed (.gitignore): it is too big.
//
// How it works (no npm packages needed):
//   * src/index.html is the page skeleton. Every line of the form
//       // @include src/physics/player.js      (or /* @include ... */)
//     is replaced by that file's contents, exactly as they are on disk.
//     @online instead of @include leaves the file out of the offline version.
//   * Inside any included file, @asset(fonts/orbitron-500.woff2) is replaced by
//     the base64 of assets/fonts/orbitron-500.woff2 (fonts, icons, sounds).
//   * @song(name.ogg) is assets/music/name.ogg: its address online, the song itself offline. The address
//     ends in a code made from the file, so browsers fetch a song again after it was replaced.
//   * @build is a code for this build. index.html uses it to recognise its own offline version.
//   * Nothing is minified or reordered.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const SHELL = 'src/index.html';
const OUT = 'index.html';
const OFFLINE = 'offline/sunset-circuit-2-offline.html';
const OFFLINE_ID = 'offline/build-id.js';
const MUSIC = 'assets/music';
const GITHUB_MAX = 100 * 1024 * 1024;      // GitHub refuses a push with a bigger file
const INCLUDE = /^[ \t]*(?:\/\/|\/\*|<!--)[ \t]*@(include|online)[ \t]+(\S+?)[ \t]*(?:\*\/|-->)?[ \t]*\r?\n?$/;
const ASSET = /@asset\(([^)\s]+)\)/g;
const SONG = /@song\(([^)\s]+)\)/g;

const hash = data => crypto.createHash('sha1').update(data).digest('hex').slice(0, 10);
const mb = n => (n / 1024 / 1024).toFixed(1) + ' MB';

function read(rel, enc) {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) throw new Error('missing file: ' + rel);
  return fs.readFileSync(file, enc);
}

const songNames = fs.readdirSync(path.join(ROOT, MUSIC));
function song(name, offline) {
  // GitHub Pages tells capitals from small letters, Windows does not
  if (!songNames.includes(name)) throw new Error('no song file ' + MUSIC + '/' + name + ' (check the spelling and the capitals)');
  const data = read(MUSIC + '/' + name);
  if (data.length >= GITHUB_MAX) throw new Error(name + ' is over the 100 MB GitHub allows for one file');
  return offline ? 'data:audio/ogg;base64,' + data.toString('base64') : MUSIC + '/' + name + '?v=' + hash(data);
}

function build(offline) {
  const used = [];
  const lines = read(SHELL, 'utf8').split(/(?<=\n)/);
  const parts = lines.map(line => {
    const m = line.match(INCLUDE);
    if (!m) return line;
    if (m[1] === 'online' && offline) return '';
    used.push(m[2]);
    return read(m[2], 'utf8').replace(ASSET, (all, a) => {
      if (a.startsWith('music/')) throw new Error(m[2] + ': write @song(' + a.slice(6) + ') instead of ' + all + ', so the song stays out of index.html');
      return read(path.join('assets', a)).toString('base64');
    }).replace(SONG, (_, name) => song(name, offline));
  });
  return { html: parts.join(''), used };
}

try {
  const online = build(false), id = hash(online.html), size = Buffer.byteLength(online.html);
  const html = online.html.replaceAll('@build', () => id);
  if (size >= GITHUB_MAX) throw new Error(OUT + ' would be ' + mb(size) + ', and GitHub refuses files over 100 MB');
  if (process.argv.includes('--check')) {
    const now = fs.existsSync(path.join(ROOT, OUT)) ? fs.readFileSync(path.join(ROOT, OUT), 'utf8') : '';
    if (now !== html) { console.error(OUT + ' is out of date (or was edited directly). Run: node build.js'); process.exit(1); }
    console.log(OUT + ' is up to date (' + online.used.length + ' files, ' + mb(size) + ').');
    const mine = path.join(ROOT, OFFLINE_ID);
    if (!fs.existsSync(mine) || !fs.readFileSync(mine, 'utf8').includes(id)) console.log('The offline version is missing or older. Run node build.js before sharing it.');
  } else {
    const offline = build(true).html, big = Buffer.byteLength(offline);
    fs.mkdirSync(path.join(ROOT, 'offline'), { recursive: true });
    fs.writeFileSync(path.join(ROOT, OUT), html);
    fs.writeFileSync(path.join(ROOT, OFFLINE), offline);
    fs.writeFileSync(path.join(ROOT, OFFLINE_ID), "window.SC2_OFFLINE = '" + id + "';\n");
    console.log('Built ' + OUT + ' from ' + online.used.length + ' files (' + mb(size) + ', songs separate).');
    console.log('Built ' + OFFLINE + ' (' + mb(big) + ', songs inside, not committed).');
    if (big >= GITHUB_MAX) console.warn('WARNING: the offline version is over 100 MB. It can never go into the repository; share it as a GitHub release or through Google Drive.');
    // Time Trial medals: warn when a track or the physics changed after its times were made.
    require('child_process').spawnSync(process.execPath, [path.join(ROOT, 'src/ai/medal-runs.cjs'), '--check'], { stdio: 'inherit' });
  }
} catch (e) {
  console.error('Build failed: ' + e.message);
  process.exit(1);
}
