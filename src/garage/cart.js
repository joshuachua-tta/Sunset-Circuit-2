// ---------------------------------------------------------------- garage cart
// Joshua 12-24: every look you preview goes into the cart and stays on the car, so you can put a whole style
// together and pay for it once. One look of each kind (a second vinyl takes the first one's place; vinyl and
// stripes share a place). While there is something in it, DONE reads CART (X): X counts the looks credits can
// buy now, not the ones held back by a level, an achievement or a prestige. Never saved: it empties on
// leaving the Garage. The cart belongs to the player, not the car: change car and the looks move to that one.
let cart = [];                         // 'kind:id', in the order they were tapped
const keyParts = key => { const i = key.indexOf(':'); return [key.slice(0, i), key.slice(i + 1)]; };
const cartPlace = kind => kind === 'stripes' ? 'vinyl' : kind;
const inCart = kind => cart.find(k => cartPlace(keyParts(k)[0]) === cartPlace(kind));       // the look in that kind's place
function cartDrop(kind) { cart = cart.filter(k => cartPlace(keyParts(k)[0]) !== cartPlace(kind)); }
function cartAdd(key) { if (cart.includes(key)) return; cartDrop(keyParts(key)[0]); cart.push(key); }
// held back by a level, an achievement or a prestige (having too few credits is not a lock)
const cartLocked = key => { const b = peekBuy(...keyParts(key)); return !b.ok && !b.poor; };
const cartReady = () => cart.filter(k => !cartLocked(k));
const cartTotal = () => cartReady().reduce((t, k) => t + lookPrice(...keyParts(k)), 0);
// your saved looks with the cart's on top: what the car is wearing
const worn = () => Object.assign({}, custom, ...cart.map(k => wearing(...keyParts(k))));
// always your own car, also while a locked car is being looked at in its place
function wearLooks() { applyCustom(peekOwn || player.model, worn()); }
function emptyCart() { if (!cart.length) return; cart = []; wearLooks(); }

// The cart window: locked looks first with what they need, then the ones for sale, then the money and three buttons.
// Nothing can be paid for while a locked look is in the cart: PAY shakes the locked rows instead (Joshua 12-24).
// Esc, gamepad B or a tap outside closes it and changes nothing.
let cartOpen = false, cartBusy = false;
const cartName = key => { const [kind, id] = keyParts(key); return '<b>' + itemName(kind, id) + '</b><small>' + KIND_NAMES[kind].replace(/^./, c => c.toUpperCase()) + '</small>'; };
function cartHTML() {
  const locked = cart.filter(cartLocked), ready = cartReady(), total = cartTotal(), left = profile.credits - total, n = v => coin + Math.round(v).toLocaleString('en-US');
  const cross = key => '<button type="button" class="cartx" data-uncart="' + key + '" aria-label="Remove ' + itemName(...keyParts(key)) + ' from the cart">' + mi('close') + '</button>';
  return '<div class="bacard cartcard" role="dialog" aria-modal="true" aria-labelledby="carthead"><div class="bahead" id="carthead">YOUR CART</div><div class="cartlist">' +
      (locked.length ? '<h3>LOCKED</h3>' + locked.map(k => '<div class="cartrow lock">' + mi('lock') + '<span>' + cartName(k) + '<em>' + peekBuy(...keyParts(k)).why + '</em></span>' + cross(k) + '</div>').join('') : '') +
      (ready.length ? '<h3>READY TO BUY</h3>' + ready.map(k => '<div class="cartrow"><span>' + cartName(k) + '</span><strong>' + n(lookPrice(...keyParts(k))) + '</strong>' + cross(k) + '</div>').join('') : '') + '</div>' +
    '<div class="barows cartsum"><div><span>Your credits</span><b>' + n(profile.credits) + '</b></div><div><span>Total</span><b>' + n(total) + '</b></div>' +
      (left < 0 ? '<div class="short"><span>You need</span><b>' + n(-left) + ' more</b></div>' : '<div class="bal"><span>After purchase</span><b>' + n(left) + '</b></div>') + '</div>' +
    '<div class="babtns cartbtns"><button type="button" class="mbtn small hot" id="cartpay"' + (locked.length ? ' aria-disabled="true"' : left < 0 ? ' disabled' : '') + '>' +
        (locked.length ? 'REMOVE LOCKED LOOKS TO PAY' : 'PAY ' + total.toLocaleString('en-US') + ' cr') + '</button>' +
      '<button type="button" class="mbtn small" id="cartmore">BACK TO COSMETICS</button><button type="button" class="mbtn small ghostb" id="cartleave">LEAVE WITHOUT BUYING</button></div></div>';
}
function openCart() {
  if (!cart.length || cartOpen) return;
  cartOpen = true;
  document.body.insertAdjacentHTML('beforeend', '<div id="cartwin" class="buyask"></div>');
  $('cartwin').addEventListener('click', e => { if (e.target.id === 'cartwin') closeCart(true); });
  drawCart();
  ($('cartpay').disabled ? $('cartmore') : $('cartpay')).focus();
}
function drawCart() {
  const list = $('cartwin').querySelector('.cartlist'), top = list ? list.scrollTop : 0;
  $('cartwin').innerHTML = cartHTML();
  $('cartwin').querySelector('.cartlist').scrollTop = top;
  $('cartwin').querySelectorAll('[data-uncart]').forEach((b, i) => b.addEventListener('click', () => cartRemove(b.dataset.uncart, i)));
  $('cartpay').addEventListener('click', () => cart.some(cartLocked) ? shakeLocked() : payCart());
  $('cartmore').addEventListener('click', backToLooks);
  $('cartleave').addEventListener('click', () => { closeCart(); leaveGarage(); });
}
// the locked rows shake and their crosses turn red, to show what has to go
function shakeLocked() {
  const rows = $('cartwin').querySelectorAll('.cartrow.lock');
  menuTap('no');
  rows[0].scrollIntoView({ block: 'nearest' });
  rows.forEach(r => { r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); });
}
// BACK TO COSMETICS: the page you were on, at the look you tapped last (Joshua 12-24). From anywhere else in the
// Garage, the page of the last look in the cart.
function backToLooks() {
  const stay = garageTab === 'look' && garageSub, peek = garagePeek, here = k => KIND_PAGE[keyParts(k)[0]] === garageSub;
  closeCart();
  if (!stay) { garageTab = 'look'; openPage(KIND_PAGE[keyParts(cart[cart.length - 1])[0]]); }
  const key = cart.includes(peek) && here(peek) ? peek : cart.filter(here).pop(), [kind, id] = key ? keyParts(key) : [];
  const el = key && $('panel').querySelector('[data-' + kind + '="' + id + '"]');
  if (!el) { $('done').focus(); return; }             // nothing from this page in the cart: it stays as it was
  el.focus({ preventScroll: true }); el.scrollIntoView({ block: stay ? 'nearest' : 'center' });
}
function closeCart(refocus) {
  if (!cartOpen || cartBusy) return;
  cartOpen = false; $('cartwin').remove();
  if (refocus) focusSel('#done');
}
function cartRemove(key, i) {
  if (cartBusy) return;
  cartDrop(keyParts(key)[0]);
  if (garagePeek === key) garagePeek = null;
  menuTap('down');
  showMenu('garage');                    // the car, the page and CART (X) behind the window
  if (!cart.length) { closeCart(true); return; }
  drawCart();
  const rest = $('cartwin').querySelectorAll('[data-uncart]');
  rest[Math.min(i, rest.length - 1)].focus();
}
// pays for everything in the cart and saves it on the car you are driving
function payCart() {
  const buys = cartReady(), total = cartTotal();
  if (cartBusy || !buys.length || cart.some(cartLocked) || profile.credits < total) return;
  cartBusy = true;
  $('cartwin').innerHTML = '<div class="bacard"><div class="baspin" aria-hidden="true"></div><div class="bawait">Processing purchase...</div></div>';
  setTimeout(() => {
    cartBusy = false; closeCart();
    profile.credits -= total; profile.cos.push(...buys); saveProfile();
    cart = []; garagePeek = null;
    setCustom(Object.assign({}, ...buys.map(k => wearing(...keyParts(k)))));
    showMenu('garage'); focusSel('#done');
    buyFlash(buys.length === 1 ? itemName(...keyParts(buys[0])) : buys.length + ' new looks');
  }, 500);
}
// out of the Garage from any page, without the cart
function leaveGarage() { emptyCart(); endPeek(); garageSub = null; garageView = false; menuBack(); }
