// One fixed gradient behind ten moving windows. The two halves can wait
// at full coverage without stretching the motion or exposing a loading menu.
let menuWiping = false;
// One background per place (Joshua 12-23, from his slides). The name rides under the logo on the way in only.
const WIPES = {
  race: { name: 'SINGLE RACE', colours: ['#d9c174', '#ffa047', '#dc3b77'] },
  cups: { name: 'CHAMPIONSHIP', colours: ['#b4e5a2', '#8ed973', '#275317'] },
  trial: { name: 'TIME TRIAL', colours: ['#45b0e1', '#104862', '#0b3041'] },
  daily: { name: 'DAILY RACE', colours: ['#ffe08a', '#ff7d95', '#6a2fb5'] },
  garage: { name: 'GARAGE', colours: ['#e49edd', '#78206e', '#501549'] },
  profile: { name: 'MY PROFILE', colours: ['#ecf8fc', '#747474', '#000000'] }
};
function wipeHalf(canvas, logo, cover, colours, back) {
  const ctx = canvas.getContext('2d');
  const order = [4, 0, 7, 2, 8, 3, 6, 1, 9, 5];
  const progress = x => clamp(x, 0, 1);
  const easeOut = x => 1 - (1 - progress(x)) ** 3;
  function paint(t) {
    if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
    }
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    const gradient = ctx.createLinearGradient(0, 0, (w + h) / 2, (w + h) / 2);
    colours.forEach((colour, i) => gradient.addColorStop(i / 2, colour));
    ctx.fillStyle = gradient;
    order.forEach((rank, i) => {
      const right = easeOut((t - rank * 5) / (220 + rank * 7));
      const left = progress((t - 706 - rank * 5) / (195 + rank * 6)) ** 2;
      const y = Math.round(i * h / 10);
      const x = Math.round(left * w), wide = Math.round(right * w) - x;
      ctx.fillRect(back ? w - x - wide : x, y, wide, Math.round((i + 1) * h / 10) - y);
    });
    const x = easeOut((t - 83) / 317) - 1 + progress((t - 627) / 180) ** 2;
    logo.style.transform = 'translate(-50%, -50%) translateX(' + (back ? -x : x) * 82 + 'vw)';
  }
  return new Promise(resolve => {
    const start = performance.now();
    function tick(now) {
      const elapsed = clamp(now - start, 0, 500);
      paint((cover ? 0 : 500) + elapsed);
      if (elapsed < 500) requestAnimationFrame(tick);
      else resolve();
    }
    tick(start);
  });
}

// Same motion and easing both ways (Joshua 12-23): going in runs left to right, coming out is its mirror image, right to left.
async function menuWipe(change, place, { back = false, preload = false } = {}) {
  if (menuWiping) return;
  if (quietMenus.matches) { change(); return; }
  menuWiping = true;
  const { name, colours } = WIPES[place];
  const layer = document.createElement('div');
  layer.className = 'menuWipe';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<canvas></canvas><svg viewBox="0 0 640 300"><use href="#sc2-logo"/>' +
    (back ? '' : '<text x="320" y="352">' + name + '</text>') + '</svg>';
  document.body.appendChild(layer);
  const [canvas, logo] = layer.children;
  try {
    wipeSound(back, false);
    const covering = wipeHalf(canvas, logo, true, colours, back);
    const ready = preload && audio && loadSongFile(music.song);
    await covering;
    change();
    // Keep a slow or failed audio decoder from trapping the player. A song that has to be downloaded goes on behind the menu.
    if (ready) await Promise.race([ready, musicFile.job.far, new Promise(resolve => setTimeout(resolve, 2000))]);
    wipeSound(back, true);
    await wipeHalf(canvas, logo, false, colours, back);
  } finally {
    layer.remove();
    menuWiping = false;
  }
}

// The place the back button is leaving, or null when that step back has no transition.
function wipeBack() {
  if (menuStep === 'setup') return mode === 'test' ? null : mode;
  if (menuStep === 'car') return carFrom === 'title' ? null : carFrom === 'cups' || carFrom === 'daily' ? carFrom : mode;
  if (menuStep === 'garage') return garageFrom === 'title' && !garageView && !(garageTab === 'look' && garageSub) ? 'garage' : null;
  return ['cups', 'daily', 'profile'].includes(menuStep) ? menuStep : null;
}

// Ignore repeated menu actions, including synthetic gamepad clicks, during the wipe.
for (const type of ['keydown', 'click']) window.addEventListener(type, e => {
  if (!menuWiping) return;
  e.preventDefault();
  e.stopImmediatePropagation();
}, true);
