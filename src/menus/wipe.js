// One fixed gradient behind ten moving windows. The two halves can wait
// at full coverage without stretching the motion or exposing a loading menu.
let menuWiping = false;
function wipeHalf(canvas, logo, cover, back) {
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
    gradient.addColorStop(0, '#d9c174');
    gradient.addColorStop(.5, '#ffa047');
    gradient.addColorStop(1, '#dc3b77');
    ctx.fillStyle = gradient;
    order.forEach((rank, i) => {
      const right = easeOut((t - rank * 5) / (220 + rank * 7));
      const left = progress((t - 706 - rank * 5) / (195 + rank * 6)) ** 2;
      const y = Math.round(i * h / 10);
      const x = Math.round(left * w);
      ctx.fillRect(x, y, Math.round(right * w) - x, Math.round((i + 1) * h / 10) - y);
    });
    const x = easeOut((t - 83) / 317) - 1 + progress((t - 627) / 180) ** 2;
    logo.style.transform = 'translate(-50%, -50%) translateX(' + (x * 82) + 'vw)';
  }
  return new Promise(resolve => {
    const start = performance.now();
    function tick(now) {
      const elapsed = clamp(now - start, 0, 500);
      const t = (cover ? 0 : 500) + elapsed;
      paint(back ? 1000 - t : t);
      if (elapsed < 500) requestAnimationFrame(tick);
      else resolve();
    }
    tick(start);
  });
}

async function menuWipe(change, back = false, preload = false) {
  if (menuWiping) return;
  if (quietMenus.matches) { change(); return; }
  menuWiping = true;
  const layer = document.createElement('div');
  layer.className = 'menuWipe';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<canvas></canvas><svg viewBox="0 0 640 300"><use href="#sc2-logo"/></svg>';
  document.body.appendChild(layer);
  const [canvas, logo] = layer.children;
  try {
    const covering = wipeHalf(canvas, logo, true, back);
    const ready = preload && audio && loadSongFile(music.song);
    await covering;
    change();
    // Keep a slow or failed audio decoder from trapping the player.
    if (ready) await Promise.race([ready, new Promise(resolve => setTimeout(resolve, 2000))]);
    await wipeHalf(canvas, logo, false, back);
  } finally {
    layer.remove();
    menuWiping = false;
  }
}

function wipeBack() {
  const home = menuStep === 'setup' && mode !== 'test' ||
    menuStep === 'garage' && garageFrom === 'title' && !garageView && !(garageTab === 'look' && garageSub);
  return home || menuStep === 'cups' || (menuStep === 'car' && carFrom !== 'title');
}

// Ignore repeated menu actions, including synthetic gamepad clicks, during the wipe.
for (const type of ['keydown', 'click']) window.addEventListener(type, e => {
  if (!menuWiping) return;
  e.preventDefault();
  e.stopImmediatePropagation();
}, true);
