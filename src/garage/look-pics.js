// ---------------------------------------------------------------- garage look pictures
// Every option in the Garage carries a picture of itself, locked ones too (Joshua 12-23). Since 12-24 they are still
// pictures made beforehand, on matte black cars so only the look stands out: nothing is rendered for them while the
// player browses. garage/look-shots.cjs takes them; run it again after adding or changing a look.
// Only the big speedometer on top of the Speedo page is drawn live (2D, 12 times a second).
{
  const css = document.createElement('style');
  css.textContent = Object.keys(LOOK_SHEETS).map(k => {
    const s = LOOK_SHEETS[k];
    return '.lookpic[data-look^="' + k + ':"]{background-image:url(data:image/webp;base64,' + s.src + ');background-size:' + LOOK_COLS * 100 + '% ' + Math.ceil(s.ids.length / LOOK_COLS) * 100 + '%}';
  }).join('\n');
  document.head.appendChild(css);
}
function lookSlot(key) {
  const [kind, id] = keyParts(key), s = LOOK_SHEETS[kind];
  const i = s.ids.indexOf(kind === 'spoiler' && id === 'stock' && !hasStockSpoiler(carType.id) ? 'none' : id), rows = Math.ceil(s.ids.length / LOOK_COLS);
  const at = i < 0 ? 'background-image:none' : 'background-position:' + i % LOOK_COLS / (LOOK_COLS - 1) * 100 + '% ' + (rows > 1 ? Math.floor(i / LOOK_COLS) / (rows - 1) * 100 : 0) + '%';
  return '<i class="lookpic" data-look="' + key + '" style="' + at + '" aria-hidden="true"></i>';
}
// the Speedo page's big one: the style worn or in the cart
const speedoSlot = () => '<canvas class="lookpic bigspeedo" width="' + SPEEDO_W * 2 + '" height="' + SPEEDO_H * 2 + '" aria-hidden="true"></canvas>';
let bigSpeedo = null, bigSpeedoAt = 0;
function mountSpeedo() { bigSpeedo = $('panel').querySelector('.bigspeedo'); bigSpeedoAt = -1; }
// called every menu frame
function drawBigSpeedo() {
  if (!bigSpeedo || !bigSpeedo.isConnected || bigSpeedoAt >= 0 && (quietMenus.matches || Math.abs(clock - bigSpeedoAt) < 1 / 12)) return;
  bigSpeedoAt = clock;
  drawSpeedo(bigSpeedo.getContext('2d'), worn().speedo, speedoDemo(quietMenus.matches ? 4 : clock), bigSpeedo.width);
}
