// ---------------------------------------------------------------- camera
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camOff = new THREE.Vector3(), camOffNow = new THREE.Vector3();
let camHeading = 0;
function snapCamera() {
  camHeading = player.heading;
  const c0 = CAMS[Math.min(camMode, 1)];
  camPos.set(player.x - Math.sin(camHeading) * c0.back, player.y + c0.up, player.z - Math.cos(camHeading) * c0.back);
  camera.position.copy(camPos);
  camOffNow.set(camPos.x - player.x, camPos.y - player.y, camPos.z - player.z);
}
// sense of speed: the view widens by 20 degrees from standstill to 250 km/h
function speedFov(p) { return Math.min(20, Math.abs(p.speed) * 3.6 * 20 / 250); }
// Inside a tunnel the daylight fades (fully about 30 m in) and the car sounds pick up an echo.
let tunnelK = 0;
const MINE_WARM = new THREE.Color(0xffa04a);
function updateTunnel(dt) {
  if (!paused) { updateTrains(dt); updateSki(dt); }
  if (lava && !paused) updateLava(dt);
  if (gorgeFlow.length && !paused) updateGorge(dt);   // Cascade Gorge: running water
  updateShedRoof();                                   // Mountain Hard: no shed roof during the TV start
  const tun = TRACK && TRACK.data.tun;
  if (!tun && !(TRACK && TRACK.data.volc)) { tunnelK = 0; return; }
  let want = 0;
  if (tun && !(TRACK.data.tuns && TRACK.data.tuns.length > 1)) {
    const s = wrap(player.idx - tun.t0);
    if (s <= tun.len && state !== 'menu') want = clamp(Math.min(s, tun.len - s) * SEG / 30, 0, 1);
  } else if (TUN[player.idx] && state !== 'menu') {
    // the volcano's tunnels: how far in from the nearer mouth
    let a = 0, b = 0;
    while (a < 80 && TUN[wrap(player.idx - a - 1)]) a++;
    while (b < 80 && TUN[wrap(player.idx + b + 1)]) b++;
    want = clamp(Math.min(a, b) * SEG / 25, 0, 1);
  }
  tunnelK += (want - tunnelK) * Math.min(1, 3 * dt);
  const th = TRACK.theme;
  const ice = (TRACK.tunnel && TRACK.tunnel.style === 'ice') || (TRACK.data.tuns || []).some(t => t.style === 'ice');      // ice glows: a lighter cave
  hemi.intensity = th.hemi[2] * (1 - (ice ? 0.35 : MINE ? 0.2 : 0.6) * tunnelK);
  if (MINE) hemi.color.setHex(th.hemi[0]).lerp(MINE_WARM, 0.85 * tunnelK);   // the mine shaft: warm lantern light (Joshua 12-13)
  sunLight.intensity = th.light[1] * (1 - (ice ? 0.6 : MINE ? 0.6 : 0.85) * tunnelK);
  // only touch the echo when it changes (an automation event every frame piles up)
  if (audio && audio.echo && Math.abs(tunnelK - (audio.echo.last || 0)) > 0.02) { audio.echo.last = tunnelK; audio.echo.gain.setTargetAtTime(0.55 * tunnelK, audio.ctx.currentTime, 0.1); }
}
