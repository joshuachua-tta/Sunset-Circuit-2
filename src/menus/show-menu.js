function showMenu(step, back) {
  step = step || 'title';
  const moved = step !== menuStep || state !== 'menu' || back !== undefined;
  if (step !== 'car') carPeek = null;
  if (step !== 'profile') profileRename = false;
  menuStep = step;
  state = 'menu'; paused = false;
  document.body.classList.add('inmenu');
  if (music.hold) restartMusic();          // back to the menu: the track preview plays again
  LAPS = TRACK.laps;
  $('laps').textContent = ' / ' + LAPS;
  $('loading').classList.add('hidden');
  chooseField();
  gridReset();
  const trial = mode === 'trial', test = mode === 'test';
  $('testbtn').classList.toggle('hidden', step !== 'title' || !devTools);
  let html = '', cls = 'scr s-' + step;
  if (step === 'title') {
    const anyLine = ALL_TRACKS.some(savedLine);
    const make = MAKES.find(m => m.id === carType.make);
    html = topBar('title') +
      '<svg class="mlogo" viewBox="0 0 640 300" role="img" aria-label="Sunset Circuit 2"><use href="#sc2-logo"/></svg>' +
      '<span class="mver">v' + SC2_VERSION.num + ' ' + SC2_VERSION.name + ' update</span>' +
      '<div class="mcarplate mpop"><svg class="mmk" viewBox="0 0 260 150" aria-hidden="true"><use href="#logo-' + make.id + '"/></svg>' +
        '<div><b>' + carType.name + '</b><small>' + carType.makeName + ' · Tier ' + carType.tier + '</small></div>' +
        '<button type="button" class="mbtn cool small" id="changecar">CHANGE</button></div>' +
      '<div class="mdock">' +
        '<button type="button" class="mbtn mplay mpop" data-mode="race">' + mi('play', 'fill') + 'PLAY</button>' +
        '<div class="mtwo">' +
          '<button type="button" class="mtile mpop" data-mode="trial">' + mi('watch') + 'TIME TRIAL<small>Beat the clock</small></button>' +
          '<button type="button" class="mtile hot mpop" id="garage">' + mi('wrench') + 'GARAGE<small>Paint &amp; rims</small></button>' +
        '</div></div>' +
      (devTools ? '<div class="mfiles">' + (anyLine ? '<button id="export" class="ghost small" type="button">Save my lines (.json)</button>' : '') +
        '<button id="import" class="ghost small" type="button">Load lines (.json)</button></div>' : '');
  } else if (step === 'setup') {
    const openF = menuFolder || folderOf(TRACK);
    const tabs = FOLDERS.map(([id, name, icon]) => {
      const count = TRACKS.filter(d => folderOf(d) === id).length, on = id === openF;
      return '<button type="button" class="mtab' + (on ? ' on' : '') + '" data-folder="' + id + '" aria-pressed="' + on + '">' +
        '<i style="--icon:url(' + icon + ')"></i>' + name.toUpperCase() + '<small>' + count + '</small></button>';
    }).join('');
    const laps = test ? 'laps until Esc' : trial ? 'endless laps' : RACE_LAPS[difficulty] + ' laps';
    let k = 0;
    const cards = TRACKS.map((def, i) => {
      if (folderOf(def) !== openF) return '';
      const best = parseFloat(store.get(bestKey(def)));
      const here = def === TRACK.base;
      const lv = def.level || 'Medium';
      return '<button type="button" class="mtc mpop' + (here ? ' on' : '') + '" style="--d:' + (k++ * 40) + 'ms" data-track="' + i + '" aria-pressed="' + here + '">' +
        '<span class="art" style="background:linear-gradient(160deg,' + (BIOME_ART[openF] || BIOME_ART.forest) + ')"><span class="mlv ' + lv + '">' + lv.toUpperCase() + '</span>' +
        (best > 0 ? '<span class="mbest">' + mi('watch') + fmt(best) + '</span>' : '') + '<img src="' + MINI[i] + '" alt=""></span>' +
        '<span class="meta"><b>' + def.name + '</b><small>' + (def.data.len / 1000).toFixed(1) + ' km · ' + laps + (def.grip < 1 ? ' · low grip' : '') + '</small></span></button>';
    }).join('');
    const line = savedLine(TRACK);
    const lineText = line
      ? 'Rivals follow <b>your</b> line from a ' + fmt(line.t) + ' lap here.'
      : BAKED_LINES[TRACK.id]
        ? 'Rivals follow the recorded line (a ' + fmt(BAKED_LINES[TRACK.id].lapTime) + ' lap). Drive a clean lap in Track Test and they copy yours.'
        : 'Rivals use the built-in racing line. Drive a clean lap in Track Test and they copy yours.';
    const base = TRACK.base || TRACK;
    const diffs = (trial ? TRIAL_DIFFS : Object.keys(DIFFICULTY)).map(d => [d, '<i class="mdot ' + d + '"></i>' + d.toUpperCase()]);
    html = topBar('setup', test ? 'TRACK TEST' : trial ? 'TIME TRIAL' : 'RACE', crumbs('setup')) +
      '<div class="mtabs">' + tabs + '</div>' +
      '<div class="mbody' + (trial ? ' withlb' : '') + '"><div class="mcards">' + cards + '</div>' +
        (trial ? '<div id="lbsetup" class="lbsetup mside"></div>' : '') + '</div>' +
      (test ? '<p class="mnote">Track Test: the Pegasus at Hard speed, no nitro, no handbrake, rolling start, lap until you press Esc. Your fastest clean lap becomes the rivals\' line.</p>' : '') +
      (devTools ? '<p class="mnote">' + lineText + (line ? ' <button type="button" class="link" id="forget">Forget it</button>' : '') + '</p>' : '') +
      '<div class="mbar">' +
        (test ? '' : '<div><div class="mlab">Difficulty</div>' + seg(diffs, difficulty, 'diff') + '</div>') +
        '<div><div class="mlab">Time of day</div>' + seg([['fwd', mi(nightOf(base, false) ? 'moon' : 'sun') + 'NORMAL'], ['rev', mi(nightOf(base, true) ? 'moon' : 'sun') + 'REVERSE']], reverseOn ? 'rev' : 'fwd', 'dir') + '</div>' +
        '<button id="go" type="button" class="mbtn">' + (test ? 'START' : 'NEXT') + mi('next') + '</button>' +
      '</div>';
  } else if (step === 'car') {
    const list = CAR_TYPES.filter(c => c.make === menuMake);
    const show = carPeek && carPeek.make === menuMake ? carPeek : carType.make === menuMake ? carType : list.find(owns) || list[0];
    const mk = MAKES.find(m => m.id === menuMake);
    let buy = '';
    if (!owns(show) && !show.soon) {
      const b = canBuy(show);
      buy = '<div class="mbuy"><span class="mprice">' + coin + CAR_PRICES[show.id].toLocaleString('en-US') + '</span>' +
        (b.ok ? '<button type="button" class="mbtn small" data-buy="' + show.id + '">BUY</button>' : '<span class="mwhy">' + mi('lock') + b.why + '</span>') + '</div>';
    }
    html = topBar('car', 'YOUR CAR', carFrom === 'title' ? '' : crumbs('car')) +
      '<div class="mmakes">' + MAKES.map(m => '<button type="button" class="mmake' + (m.id === menuMake ? ' on' : '') + '" data-make="' + m.id + '" aria-pressed="' + (m.id === menuMake) + '" aria-label="' + m.name + '">' +
        '<svg viewBox="0 0 260 150" aria-hidden="true"><use href="#logo-' + m.id + '"/></svg></button>').join('') + '</div>' +
      '<div class="mstats mpop"><h2>' + show.name + '<span class="mtier">TIER ' + show.tier + '</span></h2>' +
        '<p class="msub">' + (show.blurb || mk.blurb) + '</p>' +
        STAT_KEYS.map(([key, label]) => '<div class="mst"><span>' + label + '</span><s><u style="width:' + show.stats[key] * 10 + '%"></u></s><em>' + show.stats[key] + '</em></div>').join('') +
        buy + '</div>' +
      '<div class="mcarrow">' + list.map(c => {
        const own = owns(c), on = c === show;
        if (c.soon) return '<button type="button" class="mcc soon" disabled>' + c.name + '<small>coming soon</small></button>';
        return '<button type="button" class="mcc' + (on ? ' on' : '') + (own ? '' : ' lock') + '" ' + (own ? 'data-car="' : 'data-peek="') + c.id + '" aria-pressed="' + (c === carType) + '">' +
          (own ? '' : mi('lock', 'lk')) + (c === carType ? mi('check', 'lk ok') : '') + c.name + '<small>Tier ' + c.tier + '</small>' +
          (own ? '' : '<span class="mprice">' + coin + CAR_PRICES[c.id].toLocaleString('en-US') + '</span>') + '</button>';
      }).join('') + '</div>' +
      '<div class="mgo"><button id="togarage" class="mround big" type="button" aria-label="Garage">' + mi('wrench') + '<span class="mtip">GARAGE</span></button>' +
        (carFrom === 'title' ? '<button id="done" type="button" class="mbtn">' + mi('check') + 'DONE</button>'
          : '<button id="go" type="button" class="mbtn hot mrace">' + mi('flag', 'fill') + (trial ? 'START' : 'RACE!') + '</button>') + '</div>';
  } else if (step === 'garage') {
    cls = 'wide mgarage';
    html = garageHTML();
  } else if (step === 'settings') {
    const cur = currentPreset();
    html = topBar('settings', 'SETTINGS') +
      '<div class="msheet' + (moved ? ' rise' : '') + '"><div class="mgrab"></div>' +
      '<div class="mlab">Sound</div>' +
      '<div class="mrow">' + mi('music') + '<div class="mgrow"><b>Music</b><small>The track preview plays in the menus</small></div><input type="range" class="vol" id="musicvol" min="0" max="100" step="5" value="' + Math.round(music.volume * 100) + '" aria-label="Music volume"></div>' +
      '<div class="mrow">' + mi('car') + '<div class="mgrow"><b>Car sounds</b><small>Engine, tyres and nitro</small></div><input type="range" class="vol" id="sfxvol" min="0" max="100" step="5" value="' + Math.round(sfxVolume * 100) + '" aria-label="Car sounds volume"></div>' +
      '<div class="mlab">Race</div>' +
      '<div class="mrow">' + mi('people') + '<div class="mgrow"><b>Crowd</b><small>Grandstands by the track</small></div>' + sw(crowdOn, 'crowd', crowdOn ? 'off' : 'on', 'Crowd') + '</div>' +
      '<div class="mlab">Graphics</div>' +
      '<div class="mrow">' + mi('eye') + '<div class="mgrow"><b>Quality</b><small>Low suits school laptops. Max adds real-time shadows.</small></div>' +
        seg(Object.keys(GFX_PRESETS).map(n => [n, n.toUpperCase()]).concat(cur === 'Custom' ? [['Custom', 'CUSTOM']] : []), cur, 'preset') + '</div>' +
      GFX_OPTS.map(([key, name, about]) => '<div class="mrow">' + mi('sparkle') + '<div class="mgrow"><b>' + name + '</b><small>' + about + '</small></div>' + sw(gfx[key], 'gfx', key, name) + '</div>').join('') +
      '<div class="mnav"><button id="allfx" class="ghost small" type="button">All effects on</button><button id="nofx" class="ghost small" type="button">All effects off</button></div>' +
      '</div>';
  } else if (step === 'profile') {
    const st = profile.stats, need = xpToNext(profile.level), pct = Math.round(100 * profile.xp / need);
    const nu = UNLOCKS.find(u => u[0] > profile.level);
    const ft = favOf(st.byTrack, k => k.replace(/-rev$/, '')), fc = favOf(st.byCar);
    const fti = ft ? TRACKS.findIndex(d => d.id === ft[0]) : -1, fcar = fc ? CAR_TYPES.find(c => c.id === fc[0]) : null;
    const tile = (icon, val, label, c) => '<div class="msx mpop' + (c ? ' ' + c : '') + '">' + mi(icon) + '<b>' + val + '</b><span>' + label + '</span></div>';
    const n = v => Math.round(v || 0).toLocaleString('en-US');
    const hrs = Math.floor((st.time || 0) / 3600), mins = Math.floor((st.time || 0) % 3600 / 60);
    html = topBar('profile', 'YOUR PROFILE') +
      '<div class="mprof"><div class="mme mpop">' +
        '<div class="mbigring" style="--p:' + pct + '%"><div><small>LEVEL</small>' + profile.level + '</div></div>' +
        (profileRename
          ? '<div class="mname"><input id="pname" maxlength="14" placeholder="Your driver name" autocomplete="off" value="' + lbEsc(lbName()) + '"><button type="button" class="mbtn small" id="psave">SAVE</button></div><small class="mhint" id="phint">2 to 14 letters. This name shows on the leaderboard.</small>'
          : '<h2>' + lbEsc(lbName() || 'Driver') + '</h2><button type="button" class="mlink" id="prename">' + mi('pen') + (lbName() ? 'CHANGE NAME' : 'PICK A NAME') + '</button>') +
        '<div class="mxpbar"><u style="width:' + pct + '%"></u></div><div class="msub">' + n(profile.xp) + ' / ' + n(need) + ' XP to level ' + (profile.level + 1) + '</div>' +
        (nu ? '<div class="mnext">' + mi('wrench') + '<div><b>NEXT LOOK · LEVEL ' + nu[0] + '</b>' + itemName(nu[1], nu[2]) + ' ' + KIND_NAMES[nu[1]] + '</div></div>' : '') +
      '</div><div class="mgrid">' +
        tile('flag', n(st.races), 'Races finished') + tile('medal', n(st.wins), 'First places', 'gold') + tile('podium', n(st.podiums), 'Podiums') + tile('pass', n(st.overtakes), 'Cars overtaken', 'hot') +
        tile('road', n((st.distance || 0) / 1000) + '<small> km</small>', 'Distance driven') + tile('watch', n(st.trialLaps), 'Time Trial laps') +
        tile('bolt', n(st.topSpeed) + '<small> km/h</small>', 'Top speed') + tile('clock', hrs + '<small>h</small> ' + mins + '<small>m</small>', 'Time driving') +
        '<div class="msx mfav mpop">' + (fti >= 0 ? '<img src="' + MINI[fti] + '" alt="" style="background:linear-gradient(160deg,' + (BIOME_ART[folderOf(TRACKS[fti])] || BIOME_ART.forest) + ')">' : '<span class="mnone">' + mi('flag') + '</span>') +
          '<div><span>Favourite track</span><b>' + (fti >= 0 ? TRACKS[fti].name : 'Not yet') + '</b><small>' + (ft ? n(ft[1]) + (ft[1] === 1 ? ' race' : ' races') : 'Finish a race to find out') + '</small></div></div>' +
        '<div class="msx mfav mpop">' + (fcar ? '<svg class="mmk" viewBox="0 0 260 150" aria-hidden="true"><use href="#logo-' + fcar.make + '"/></svg>' : '<span class="mnone">' + mi('car') + '</span>') +
          '<div><span>Favourite car</span><b>' + (fcar ? fcar.makeName + ' ' + fcar.name : 'Not yet') + '</b><small>' + (fc ? n(fc[1]) + (fc[1] === 1 ? ' race' : ' races') : 'Finish a race to find out') + '</small></div></div>' +
      '</div></div>';
  }
  $('panel').className = cls;
  document.body.classList.toggle('mblur', step === 'setup' || step === 'settings' || step === 'profile');
  $('panel').innerHTML = '<div class="step' + (moved ? '' : ' still') + (back ? ' back' : '') + '">' + html + '</div>';
  if (!moved) $('panel').firstChild.style.animation = 'none';
  const on = (sel, fn) => $('panel').querySelectorAll(sel).forEach(b => b.addEventListener('click', () => fn(b)));
  on('[data-mode]', b => { startAudio(); setMode(b.dataset.mode); menuFolder = null; showMenu('setup'); focusSel('#go'); });
  on('[data-folder]', b => { menuFolder = b.dataset.folder; showMenu('setup'); focusSel('[data-folder="' + menuFolder + '"]'); });
  on('[data-track]', b => { loadTrack(TRACKS[+b.dataset.track]); showMenu('setup'); focusSel('[data-track="' + b.dataset.track + '"]'); });
  on('[data-dir]', b => { reverseOn = b.dataset.dir === 'rev'; store.set('reverse', reverseOn ? 1 : 0); loadTrack(TRACK); showMenu('setup'); focusSel('[data-dir="' + b.dataset.dir + '"]'); });
  on('[data-crowd]', b => { crowdOn = b.dataset.crowd === 'on'; store.set('crowd', crowdOn ? 1 : 0); buildWorld(); fitMap(); showMenu(menuStep); focusSel('[data-crowd]'); });
  on('[data-diff]', b => { difficulty = b.dataset.diff; diffBeforeTrial = null; store.set('difficulty', difficulty); refreshBest(); showMenu('setup'); focusSel('[data-diff="' + difficulty + '"]'); });
  on('[data-car]', b => { setCarType(CAR_TYPES.find(c => c.id === b.dataset.car)); carPeek = null; refreshBest(); showMenu('car'); focusSel('[data-car="' + carType.id + '"]'); });
  on('[data-peek]', b => { carPeek = CAR_TYPES.find(c => c.id === b.dataset.peek); showMenu('car'); focusSel('[data-peek="' + carPeek.id + '"]'); });
  on('[data-make]', b => { menuMake = b.dataset.make; carPeek = null; showMenu('car'); focusSel('[data-make="' + menuMake + '"]'); });
  on('#forget', () => { store.set('line-' + TRACK.id, ''); showMenu('setup'); focusSel('#go'); });
  on('#export', exportLines);
  on('#import', importLines);
  on('#back', menuBack);
  if ($('musicvol')) $('musicvol').addEventListener('input', e => { startAudio(); setMusicVolume(e.target.value / 100); });
  if ($('sfxvol')) $('sfxvol').addEventListener('input', e => { startAudio(); setSfxVolume(e.target.value / 100); });
  if (step === 'garage') setupGarage();
  on('#garage', () => { garageFrom = 'title'; garageSec = 'vinyl'; garagePart = 'vinylc'; showMenu('garage'); focusSel('[data-part]'); });
  on('#settings', () => { startAudio(); showMenu('settings'); focusSel('#musicvol'); });
  on('#profilebtn', () => { showMenu('profile'); focusSel('#back'); });
  on('#lbbtn', () => { ranks = null; ranksOpen(); });
  on('#changecar', () => { carFrom = 'title'; menuMake = carType.make; showMenu('car'); focusSel('#done'); });
  on('#done', menuBack);
  on('#prename', () => { profileRename = true; showMenu('profile'); focusSel('#pname'); });
  on('#psave', () => {
    const v = lbCleanName($('pname').value);
    if (v.length < 2) { $('pname').focus(); return; }
    if (lbBad(v)) { $('pname').value = ''; $('pname').placeholder = 'Please pick a different name'; $('pname').focus(); return; }
    setDriverName(v); profileRename = false; showMenu('profile'); focusSel('#prename');
  });
  if ($('pname')) $('pname').addEventListener('keydown', e => { if (e.code === 'Enter') $('psave').click(); });
  on('[data-gfx]', b => { setGfx(b.dataset.gfx, !gfx[b.dataset.gfx]); showMenu('settings'); focusSel('[data-gfx="' + b.dataset.gfx + '"]'); });
  on('[data-preset]', b => { if (b.dataset.preset === 'Custom') return; const keys = presetKeys(b.dataset.preset); GFX_OPTS.forEach(([k]) => { if (gfx[k] !== keys.includes(k)) setGfx(k, keys.includes(k)); }); showMenu('settings'); focusSel('[data-preset="' + b.dataset.preset + '"]'); });
  on('#allfx', () => { GFX_OPTS.forEach(([k]) => { if (!gfx[k]) setGfx(k, true); }); showMenu('settings'); focusSel('#allfx'); });
  on('#nofx', () => { GFX_OPTS.forEach(([k]) => { if (gfx[k]) setGfx(k, false); }); showMenu('settings'); focusSel('#nofx'); });
  if ($('lbsetup')) lbFill($('lbsetup'), lbBoard(), 'Leaderboard · ' + lbEsc(TRACK.name) + ' · ' + difficulty + ' · top ' + LB.top);
  on('#togarage', () => { garageFrom = 'car'; garageSec = 'vinyl'; garagePart = 'vinylc'; showMenu('garage'); focusSel('[data-part]'); });
  on('[data-buy]', b => {
    const c = CAR_TYPES.find(t => t.id === b.dataset.buy);
    if (!canBuy(c).ok) return;
    profile.credits -= CAR_PRICES[c.id]; profile.owned.push(c.id); saveProfile();
    const na = checkAch();
    setCarType(c); carPeek = null; refreshBest(); toast = c.makeName + ' ' + c.name + ' is yours!' + (na.length ? ' Achievement: ' + na.map(a => a.name).join(', ') + '!' : ''); toastTime = na.length ? 4 : 2.5;
    showMenu('car'); focusSel('[data-car="' + c.id + '"]');
  });
  on('#go', () => { startAudio(); if (step === 'setup' && !test) { carFrom = 'setup'; menuMake = carType.make; showMenu('car'); focusSel('#go'); } else showLoading(); });
  const sel = $('panel').querySelector('.mtc.on');
  if (sel && moved) sel.scrollIntoView({ block: 'nearest', inline: 'center' });
}

