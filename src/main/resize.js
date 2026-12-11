// ---------------------------------------------------------------- main loop
function resize() {
  const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

// Rear-view mirror: a second, small render along the top of the screen from
// a camera on your roof looking backwards. The world is flipped left to right
// for that render so it reads like a real mirror. V turns it on and off.
const mirrorCam = new THREE.PerspectiveCamera(50, 3.4, 0.5, 450);
let mirrorOn = store.get('mirror') !== '0';
