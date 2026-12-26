// ---------------------------------------------------------------- the Title & Banner page (from your profile)
let titleTab = 'banner', titleGroup = 'all';
// each picture becomes one CSS class the first time it is needed, so long lists stay light
const banStyle = document.createElement('style'), banMade = new Set();
document.head.appendChild(banStyle);
function banClass(code) {
  const name = 'bn-' + code.replace(':', '-');
  if (!banMade.has(name)) { banMade.add(name); banStyle.append('.' + name + '{--ban:' + bannerUrl(code) + ';--bany:' + bannerY(code) + '%}\n'); }
  return name;
}
// Measure at the normal responsive size, then shrink only the name that overflows.
function fitBannerName() {
  const name = document.querySelector('.pban h2');
  if (!name || !name.clientWidth) return;
  name.style.fontSize = '';
  const width = name.scrollWidth;
  if (width > name.clientWidth) {
    const size = parseFloat(getComputedStyle(name).fontSize);
    name.style.fontSize = Math.floor(size * (name.clientWidth - 2) / width * 10) / 10 + 'px';
  }
}
const bannerSize = new ResizeObserver(fitBannerName);
document.fonts.addEventListener('loadingdone', fitBannerName);
function bindBannerName() {
  bannerSize.disconnect();
  const banner = document.querySelector('.pban');
  if (banner) {
    fitBannerName();
    bannerSize.observe(banner);
  }
}
const myBanner = (inner, cls = '') => '<div class="pban ' + banClass(wornBanner()) + ' ' + cls + '">' + inner + '</div>';
function wearTitle(id) { profile.title = id; saveProfile(); }
function wearBanner(id) { profile.banner = id; saveProfile(); }
const titleBar = (n, goal) => '<s><u style="width:' + Math.round(100 * clamp(n / goal, 0, 1)) + '%"></u></s>';
function titleCard(t) {
  const n = t.count() || 0, rank = profile.titles[t.id] || 0, on = profile.title === t.id, num = v => Math.floor(v / (t.unit || 1)).toLocaleString('en-US');
  const next = t.steps[rank], secret = t.group === 'secret' && !rank;
  const how = secret ? 'Keep driving to find out' : !t.ladder ? t.how + (rank || t.steps[0] === 1 || t.group === 'level' ? '' : ' · ' + num(Math.min(n, t.steps[0])) + ' / ' + num(t.steps[0]) + (t.unit > 1 ? ' min' : ''))
    : ladderText(t, next || n, num(n) + (next ? ' / ' + num(next) : '')) + (next ? '<br>Next: ' + RANKS[rank] : '<br>Top rank');
  return '<button type="button" class="tcard' + (on ? ' on' : '') + (rank ? '' : ' lock') + '" data-title="' + t.id + '" aria-pressed="' + on + '"' + (rank ? '' : ' aria-disabled="true"') + '>' +
    (profile.freshT.includes('t:' + t.id) ? '<i class="tnew">NEW</i>' : '') + (rank ? titleHTML(t.id + ':' + rank) : '<b>' + mi('lock') + (secret ? '???' : t.name) + '</b>') +
    '<small>' + how + '</small>' + (secret || (rank && !next) || (next === 1 && !t.ladder) ? '' : titleBar(n, next)) + '</button>';
}
function bannerCard(b) {
  const n = b.count() || 0, got = !!profile.banners[b.id], on = readBanner(wornBanner()).split(':')[0] === b.id, secret = b.hidden && !got;
  return '<button type="button" class="bcard' + (on ? ' on' : '') + (got ? '' : ' lock') + (secret ? '' : ' ' + banClass(bannerCode(b.id))) + '" data-banner="' + b.id + '" aria-pressed="' + on + '"' + (got ? '' : ' aria-disabled="true"') + '><i class="bpic"></i>' +
    (profile.freshT.includes('b:' + b.id) ? '<i class="tnew">NEW</i>' : '') + '<b>' + (got ? '' : mi('lock')) + (secret ? '???' : b.name) + '</b><small>' + (secret ? 'Keep driving to find out' : b.how + (got || b.goal < 2 || b.group === 'level' ? '' : ' · ' + Math.min(n, b.goal) + ' / ' + b.goal)) + '</small></button>';
}
function titlesHTML() {
  const banner = titleTab === 'banner', groups = banner ? BANNER_GROUPS : TITLE_GROUPS, all = banner ? BANNERS : TITLES;
  const have = list => list.filter(x => (banner ? profile.banners : profile.titles)[x.id]).length;
  const tab = (id, icon, list, own) => '<button type="button" class="' + (titleTab === id ? 'on' : '') + '" data-ttab="' + id + '" aria-pressed="' + (titleTab === id) + '">' + mi(icon) + id.toUpperCase() + 'S <em>' + list.filter(x => own[x.id]).length + ' / ' + list.length + '</em></button>';
  const none = '<button type="button" class="tcard' + (wornTitle() ? '' : ' on') + '" data-title="" aria-pressed="' + !wornTitle() + '"><b>No title</b><small>Show only your name</small></button>';
  return topBar('titles', 'TITLE &amp; BANNER') + '<div class="tpage"><div class="tlook">' + myBanner('<h2>' + lbEsc(lbName() || 'Driver') + '</h2>' + titleHTML(wornTitle())) +
      '<p>On the leaderboard</p>' + lbTable({ list: [{ name: lbName() || 'Driver', lap: 92.46, car: carType.name, title: wornTitle(), banner: wornBanner() }] }) + '</div>' +
    '<div class="tlist"><div class="mseg ttabs">' + tab('banner', 'brush', BANNERS, profile.banners) + tab('title', 'medal', TITLES, profile.titles) + '</div>' +
      '<div class="tgroups">' + [['all', 'All']].concat(groups).map(([id, name]) => '<button type="button" class="chip' + (titleGroup === id ? ' on' : '') + '" data-tgroup="' + id + '" aria-pressed="' + (titleGroup === id) + '">' + name + '</button>').join('') + '</div>' +
      '<div class="tscroll">' + groups.filter(([id]) => titleGroup === 'all' || id === titleGroup).map(([id, name], i) => { const list = all.filter(x => x.group === id);
        return '<div class="mlab">' + name + ' <em>' + have(list) + ' / ' + list.length + '</em></div><div class="' + (banner ? 'bgrid' : 'tgrid') + '">' + (!banner && !i ? none : '') + list.map(banner ? bannerCard : titleCard).join('') + '</div>'; }).join('') + '</div></div></div>';
}
function bindTitles(on) {
  const again = sel => { showMenu('titles'); focusSel(sel); };
  on('[data-ttab]', b => { titleTab = b.dataset.ttab; titleGroup = 'all'; again('[data-ttab="' + titleTab + '"]'); document.querySelector('.tscroll').scrollTop = 0; });
  on('[data-tgroup]', b => { titleGroup = b.dataset.tgroup; again('[data-tgroup="' + titleGroup + '"]'); document.querySelector('.tscroll').scrollTop = 0; });
  const pick = (kind, own, wear) => b => {
    const id = b.dataset[kind];
    if (id && !own()[id]) { menuTap('no'); return; }
    wear(id);
    again('[data-' + kind + '="' + id + '"]');
  };
  on('[data-title]', pick('title', () => profile.titles, wearTitle));
  on('[data-banner]', pick('banner', () => profile.banners, wearBanner));
}
// leaving the page: nothing is new any more, and your leaderboard rows get the new look
function leaveTitles() {
  if (profile.freshT.length) { profile.freshT = []; saveProfile(); }
  lbBadgeSync();
}
