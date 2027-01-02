import {
  ACESFilmicToneMapping, SRGBColorSpace, Box3, Vector3, Scene, Color,
  PerspectiveCamera, WebGLRenderer, HemisphereLight, MathUtils, GLTFLoader,
  Octree, Capsule
} from './vendor/engine.js';

const $ = id => document.getElementById(id);
const viewport = $('viewport');
const overlay = $('overlay');
const status = $('status');
const progress = $('progress');
const instructions = $('instructions');
const hint = $('hint');
const toolbar = $('toolbar');
const toolbarToggle = $('toolbar-toggle');
const joystick = $('joystick');
const thumb = joystick.querySelector('.joystick-thumb');
const touchMode = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(hover: hover)').matches);
const speed = 3.2;
const radius = 0.3;
const keys = new Set();
const moveKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
let renderer, scene, camera, octree, spawn, floorBounds, floorY;
let ready = false, started = false, failed = false, yaw = 1.08, pitch = 0;
let moveX = 0, moveY = 0, joyPointer = null, lookPointer = null, lastX = 0, lastY = 0;
let prevTime = 0, needsRender = true, lookLockTime = 0, hintTimer, toolbarTimer;
const capsule = new Capsule(new Vector3(), new Vector3(), radius);
document.body.classList.toggle('touch', touchMode);
joystick.hidden = !touchMode;
// Do not cancel touchstart/pointerdown on the controls: normal taps and drags
// must continue to work. Suppress only selection and long-press context menus.
document.addEventListener('selectstart', e => {
  if (touchMode || matchMedia('(any-pointer: coarse)').matches) e.preventDefault();
});
document.addEventListener('contextmenu', e => {
  if (touchMode || e.pointerType === 'touch') e.preventDefault();
});

function showError(message) {
  failed = true;
  started = false;
  clearInput();
  clearTimeout(hintTimer);
  clearTimeout(toolbarTimer);
  toolbar.hidden = false;
  toolbarToggle.hidden = true;
  hint.classList.remove('is-visible');
  overlay.hidden = false;
  status.hidden = false;
  $('overlay-title').textContent = 'Gallery unavailable';
  status.textContent = message;
  progress.hidden = true;
  instructions.hidden = true;
  $('retry').hidden = false;
  $('hud').hidden = true;
  $('reset').disabled = true;
  $('help').disabled = true;
}

const displayTime = 12000;

function collapseToolbar() {
  if (!started || failed) return;
  if (toolbar.contains(document.activeElement)) renderer.domElement.focus({preventScroll: true});
  toolbar.hidden = true;
  toolbarToggle.hidden = false;
  toolbarToggle.setAttribute('aria-expanded', 'false');
}

function showToolbar() {
  if (!started || failed) return;
  toolbar.hidden = false;
  toolbarToggle.hidden = true;
  toolbarToggle.setAttribute('aria-expanded', 'true');
  renderer.domElement.focus({preventScroll: true});
  clearTimeout(toolbarTimer);
  toolbarTimer = setTimeout(collapseToolbar, displayTime);
}

function showHint() {
  hint.textContent = touchMode
    ? 'Use the joystick to walk. Drag to look around.'
    : 'WASD or ←↑→↓ to walk. Click or drag to look.';
  clearTimeout(hintTimer);
  hint.classList.add('is-visible');
  hintTimer = setTimeout(() => hint.classList.remove('is-visible'), displayTime);
  showToolbar();
}

function showHelp() {
  if (!ready || !started || failed) return;
  showHint();
  renderer.domElement.focus({preventScroll: true});
}

function requestLookLock() {
  if (touchMode || !renderer?.domElement.requestPointerLock ||
      document.pointerLockElement === renderer.domElement) return;
  try {
    lookLockTime = performance.now();
    const result = renderer.domElement.requestPointerLock();
    if (result?.catch) result.catch(() => {});
  } catch {
    // Drag-to-look stays available when pointer lock is not supported.
  }
}

function enter() {
  if (!ready || failed) return;
  overlay.hidden = true;
  $('hud').hidden = false;
  started = true;
  renderer.domElement.focus({preventScroll: true});
  $('help').disabled = false;
  showHint();
  requestLookLock();
}

function clearInput() {
  keys.clear();
  moveX = moveY = 0;
  joyPointer = lookPointer = null;
  thumb.style.transform = '';
}

function resetView() {
  if (!spawn) return;
  camera.position.copy(spawn);
  yaw = 1.08;
  pitch = 0;
  clearInput();
  applyLook();
  if (started) renderer.domElement.focus({preventScroll: true});
}

function applyLook() {
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
  needsRender = true;
}

function turn(dx, dy, touch) {
  const scale = touch ? 0.0045 : 0.0025;
  yaw -= dx * scale;
  yaw = MathUtils.euclideanModulo(yaw + Math.PI, 2 * Math.PI) - Math.PI;
  pitch = MathUtils.clamp(pitch - dy * scale, -1.35, 1.35);
  applyLook();
}

// A static collision capsule uses the exported mesh geometry, not approximate wall boxes.
// The walkable floor guard prevents visitors wandering off an unfinished floor edge.
function canStand(x, z) {
  if (!floorBounds.some(b => x >= b.min.x + radius && x <= b.max.x - radius &&
      z >= b.min.z + radius && z <= b.max.z - radius)) return false;
  capsule.start.set(x, floorY + radius + 0.025, z);
  capsule.end.set(x, spawn.y, z);
  const collision = octree.capsuleIntersect(capsule);
  return !collision || collision.depth < 0.0001;
}

function walk(dt) {
  let forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) - moveY;
  let strafe = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + moveX;
  const length = Math.hypot(forward, strafe);
  if (!length) return;
  if (length > 1) { forward /= length; strafe /= length; }
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  const dx = (strafe * cos - forward * sin) * speed * dt;
  const dz = (-strafe * sin - forward * cos) * speed * dt;
  // Resolve each axis separately for wall sliding. Small steps prevent tunneling.
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.075));
  for (let i = 0; i < steps; i++) {
    const pos = camera.position;
    if (dx !== 0 && canStand(pos.x + dx / steps, pos.z)) { pos.x += dx / steps; needsRender = true; }
    if (dz !== 0 && canStand(pos.x, pos.z + dz / steps)) { pos.z += dz / steps; needsRender = true; }
  }
}

function updateJoystick(e) {
  const r = joystick.getBoundingClientRect();
  const max = r.width * 0.30;
  let x = e.clientX - r.left - r.width / 2;
  let y = e.clientY - r.top - r.height / 2;
  const length = Math.hypot(x, y);
  if (length > max) { x *= max / length; y *= max / length; }
  moveX = x / max; moveY = y / max;
  thumb.style.transform = `translate(${x}px,${y}px)`;
}

function bindControls() {
  const canvas = renderer.domElement;
  $('enter').addEventListener('click', enter);
  $('help').addEventListener('click', showHelp);
  toolbarToggle.addEventListener('click', showToolbar);
  $('reset').addEventListener('click', resetView);
  addEventListener('keydown', e => {
    if (!started || !moveKeys.has(e.code) || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest?.('button, a')) return;
    e.preventDefault();
    keys.add(e.code);
  });
  addEventListener('keyup', e => { keys.delete(e.code); });
  addEventListener('blur', clearInput);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearInput(); });
  document.addEventListener('pointerlockchange', () => {
    lookLockTime = performance.now();
    clearInput();
  });
  document.addEventListener('mousemove', e => {
    // Some browsers recenter the cursor on lock, generating an artificial jump.
    if (started && document.pointerLockElement === canvas && performance.now() - lookLockTime > 250 &&
      Math.abs(e.movementX) < 280 && Math.abs(e.movementY) < 280) turn(e.movementX, e.movementY, false);
  });
  canvas.addEventListener('pointerdown', e => {
    if (!started || lookPointer !== null || e.button !== 0) return;
    if (document.pointerLockElement === canvas) return;
    e.preventDefault();
    canvas.focus({preventScroll: true});
    lookPointer = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType === 'mouse') requestLookLock();
  });
  canvas.addEventListener('pointermove', e => {
    if (!started || lookPointer !== e.pointerId || document.pointerLockElement === canvas) return;
    turn(e.clientX - lastX, e.clientY - lastY, e.pointerType === 'touch');
    lastX = e.clientX; lastY = e.clientY;
  });
  const releaseLook = e => { if (lookPointer === e.pointerId) lookPointer = null; };
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(event, releaseLook);
  joystick.addEventListener('pointerdown', e => {
    if (!started || joyPointer !== null) return;
    e.preventDefault();
    joyPointer = e.pointerId;
    joystick.setPointerCapture(e.pointerId);
    updateJoystick(e);
  });
  joystick.addEventListener('pointermove', e => { if (e.pointerId === joyPointer) updateJoystick(e); });
  const releaseJoy = e => {
    if (e.pointerId !== joyPointer) return;
    joyPointer = null; moveX = moveY = 0; thumb.style.transform = '';
  };
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) joystick.addEventListener(event, releaseJoy);
}

function resize() {
  if (!renderer) return;
  const {clientWidth: width, clientHeight: height} = viewport;
  if (!width || !height) return;
  camera.aspect = width / height;
  // A wider vertical FOV on portrait phones preserves a useful horizontal view.
  camera.fov = Math.max(62, Math.min(95, MathUtils.radToDeg(2 * Math.atan(Math.tan(MathUtils.degToRad(31)) / camera.aspect))));
  camera.updateProjectionMatrix();
  const maxDpr = touchMode ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr, Math.sqrt(2300000 / (width * height))));
  renderer.setSize(width, height, false);
  needsRender = true;
}

function frame(time) {
  const dt = prevTime ? Math.min((time - prevTime) / 1000, 0.15) : 0;
  prevTime = time;
  if (started && !failed) walk(dt);
  if (ready && !failed && needsRender) {
    renderer.render(scene, camera);
    needsRender = false;
  }
}

async function init() {
  try {
    renderer = new WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.tabIndex = 0;
    renderer.domElement.setAttribute('aria-label', '3D museum view. Use WASD or arrows to walk; drag to look.');
    viewport.append(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      showError('The graphics context was lost. Reload the gallery to continue.');
    });
    scene = new Scene();
    scene.background = new Color(0x9b9b9b);
    camera = new PerspectiveCamera(62, 1, 0.05, 150);
    // Retain the Blender lamps' positions and colors while adapting their intensity for
    // real-time web rendering. Fill illumination keeps artwork readable without shadows.
    scene.add(new HemisphereLight(0xfffaf3, 0xe7e2db, 1.4));
    resize();
    new ResizeObserver(resize).observe(viewport);
    addEventListener('orientationchange', resize);
    const gltf = await new GLTFLoader().loadAsync('./museum.glb', e => {
      if (e.lengthComputable && e.total) {
        const pct = Math.min(100, Math.round(100 * e.loaded / e.total));
        progress.value = pct;
        status.textContent = pct === 100 ? 'Preparing the museum…' : `Loading museum… ${pct}%`;
      }
    });
    const museum = gltf.scene;
    scene.add(museum);
    museum.updateMatrixWorld(true);
    const cone = museum.getObjectByName('Cone');
    const floor = museum.getObjectByName('Cube');
    if (!cone || !floor) throw new Error('The model is missing its marker or floor.');
    const coneBox = new Box3().setFromObject(cone, true);
    const center = coneBox.getCenter(new Vector3());
    spawn = new Vector3(center.x, coneBox.max.y, center.z);
    const mainFloor = new Box3().setFromObject(floor, true);
    floorY = mainFloor.max.y;
    floorBounds = [mainFloor];
    const otherFloor = museum.getObjectByName('Cube.012');
    if (otherFloor) floorBounds.push(new Box3().setFromObject(otherFloor, true));
    // Remove only the runtime marker; the source Blender file and exported model stay intact.
    cone.removeFromParent();
    museum.traverse(o => {
      if (o.isLight) o.intensity *= 0.0018;
    });
    museum.updateMatrixWorld(true);
    octree = new Octree().fromGraphNode(museum);
    if (!canStand(spawn.x, spawn.z)) throw new Error('The spawn point intersects the gallery geometry.');
    resetView();
    ready = true;
    bindControls();
    renderer.render(scene, camera);
    renderer.setAnimationLoop(frame);
    $('overlay-title').textContent = 'Welcome to my gallery';
    status.hidden = true;
    progress.hidden = true;
    instructions.hidden = false;
    $('reset').disabled = false;
  } catch (error) {
    console.error('Gallery initialization failed', error);
    showError('The 3D museum could not be loaded. Check your connection or try a browser that supports WebGL 2.');
  }
}
$('retry').addEventListener('click', () => location.reload());
init();
