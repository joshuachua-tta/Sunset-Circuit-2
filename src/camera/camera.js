// ---------------------------------------------------------------- camera
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camOff = new THREE.Vector3(), camOffNow = new THREE.Vector3();
let camHeading = 0;
// Close chase: standing still, the car looks as far away as it once did at CAM_IDLE km/h. With speed and nitro it draws
// away by CAM_PULL of what the widening view alone would give (Joshua 12-24). The camera makes up the difference: further
// back while the view is narrow, closer in when it is wide. Worked out from the view itself, so the two always move
// together. The height, the angle and the other cameras are not touched.
const CAM_IDLE = 150, CAM_REAR = 1.9;            // CAM_REAR: from the car's centre to just inside its tail, m, the part kept the same size
const CAM_PULL = 0.5;                            // 0: the car always looks as far away as at idle, 1: the full pull-away
function camBack(cam, widen, boost = 0) {        // widen: degrees the view is wider than at a standstill (speedFov); boost: the nitro's extra degrees
  if (cam !== CAMS[1]) return cam.back;
  // the distances are the ones Joshua settled on with the full widening; fovFx only changes the zoom, not how far the car looks
  const full = clamp(widen / cam.fovFx, 0, 20), kmh = full * 250 / 20, top = Math.min(250, VMAX * carType.topSpeed * speedScale() * 3.6), idle = Math.min(CAM_IDLE, top);
  const looks = Math.max(kmh, idle + (top - idle) * kmh / top), half = wider => Math.tan((cam.fov + wider) * Math.PI / 360);
  return CAM_REAR + (cam.back - CAM_REAR) * lerp(half(idle * 20 / 250), half(looks * 20 / 250 + boost / cam.fovFx), CAM_PULL) / half(full * cam.fovFx + boost);
}
function snapCamera() {
  camHeading = player.heading;
  const c0 = CAMS[Math.min(camMode, 1)], back = camBack(c0, speedFov(player) * c0.fovFx);
  camPos.set(player.x - Math.sin(camHeading) * back, player.y + camUp(c0), player.z - Math.cos(camHeading) * back);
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
