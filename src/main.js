import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeStage, bake } from './core/stage.js';
import { makeEnvironment } from './assets/environment.js';
import { makeCar, SENSORS } from './assets/car.js';
import { makePerson } from './assets/characters.js';
import { makeTowTruck } from './assets/towtruck.js';
import { makeCentre } from './assets/centre.js';
import { makeCubes, makeCloud, makeCarFx } from './assets/sky.js';
import { makeNetwork } from './assets/network.js';
import { makeMachine } from './scenario/machine.js';
import { carPoint } from './scenario/actions.js';
import { makeOverlay } from './ui/overlay.js';
import { makePanel } from './ui/panel.js';
import { C } from './core/kit.js';

const $ = id => document.getElementById(id);
function fail(msg) {
  $('loader').hidden = false; $('loader').classList.add('error');
  $('loader').innerHTML = `<b>The 3D scene could not start</b><p>${msg}</p><button class="btn primary" onclick="location.reload()">Reload</button>`;
}

async function boot() {
  try { await Promise.race([Promise.all(['800 40px "Baloo 2"', '700 24px "Nunito"', '800 24px "Nunito"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch { /* fall back to system fonts */ }
  const host = $('stage');
  let stage;
  try { stage = makeStage(host); }
  catch (e) { console.warn(e); return fail('This browser could not create a WebGL context. Try a current version of Chrome, Edge, Firefox or Safari with hardware acceleration switched on.'); }
  const { scene, camera, renderer, view } = stage;

  // one scene graph, shared by both worlds
  const env = makeEnvironment(), car = makeCar(), centre = makeCentre(), tow = makeTowTruck();
  const driver = makePerson({ shirt: C.butter, trousers: 0x4a62b8, hair: C.hair });
  const mech = makePerson({ shirt: 0xfffaf0, trousers: 0x3f7fd6, hair: 0x3b2b2b, hat: C.orange, bib: true, tool: true });
  const cubes = makeCubes(), cloud = makeCloud(), fx = makeCarFx(), net = makeNetwork();
  scene.add(env.root, centre.root, car.root, tow.root, driver.root, mech.root, cubes.root, cloud.root, fx.root, net.root);
  bake(env.still, mergeGeometries);

  let selected = null, started = false, ambient = 3, dirty = true;
  const ui = {
    refresh: () => { panel.stageChanged(); panel.inspect(selected); dirty = true; },
    select(id) { selected = id; panel.inspect(id); dirty = true; },
    dismiss() { started = true; $('intro').hidden = true; }
  };
  const machine = makeMachine(() => ui.refresh());
  const panel = makePanel(machine, ui);
  const overlay = makeOverlay(host, stage, id => ui.select(id));

  function resetView() { view.mode = 'auto'; view.zoom = 1; view.az = 0; document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === 'auto')); }
  function toWorld(w, play = true) {
    ui.dismiss(); selected = null;
    const wipe = $('wipe');
    $('wipeTitle').textContent = w ? 'With digital transformation' : 'Without digital transformation';
    $('wipeNum').textContent = 'World ' + (w + 1);
    $('wipeSub').textContent = w ? 'Same car. Same road. Same breakdown. Now watch the information move.' : 'The breakdown is handled by phone calls and physical inspection.';
    $('end').hidden = true; machine.playing = false;
    wipe.classList.add('show');
    clearTimeout(toWorld.a); clearTimeout(toWorld.b);
    toWorld.a = setTimeout(() => { overlay.clear(); resetView(); machine.setWorld(w); stage.snap(); }, 550);
    toWorld.b = setTimeout(() => { wipe.classList.remove('show'); machine.playing = play; ui.refresh(); }, 2300);
  }

  $('start').onclick = () => { ui.dismiss(); machine.restart(); };
  $('tab0').onclick = () => toWorld(0); $('tab1').onclick = () => toWorld(1);
  $('enter2').onclick = () => toWorld(1); $('again1').onclick = () => { ui.dismiss(); machine.restart(); };
  $('again2').onclick = () => { ui.dismiss(); machine.restart(); }; $('back1').onclick = () => toWorld(0);
  $('play').onclick = () => { ui.dismiss(); machine.toggle(); };
  $('next').onclick = () => { ui.dismiss(); machine.next(); };
  $('prev').onclick = () => { ui.dismiss(); machine.prev(); };
  $('restart').onclick = () => { ui.dismiss(); resetView(); machine.restart(); };
  $('auto').onchange = e => { machine.auto = e.target.checked; };
  $('speed').onchange = e => { machine.speed = +e.target.value; };
  $('sensorBtn').onclick = () => ui.select(selected ? null : 'temp');
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { view.mode = b.dataset.view; view.zoom = 1; view.az = 0; document.querySelectorAll('[data-view]').forEach(o => o.setAttribute('aria-pressed', o === b)); });
  $('zin').onclick = () => view.zoom = Math.min(2.6, view.zoom * 1.25);
  $('zout').onclick = () => view.zoom = Math.max(0.8, view.zoom / 1.25);
  addEventListener('keydown', e => {
    if (e.target.closest('select, input') || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k === ' ' && !e.target.closest('button')) { e.preventDefault(); $('play').click(); }
    else if (k === 'ArrowRight') $('next').click();
    else if (k === 'ArrowLeft') $('prev').click();
    else if (k === 'r' || k === 'R') $('restart').click();
    else if (k === 'Escape') ui.select(null);
  });

  // limited orbit by dragging; click a sensor to inspect it
  const el = renderer.domElement, ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let down = null, latest = null;
  const pick = e => {
    const r = el.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(car.hit, false)[0];
    if (hit) return hit.object.userData.sensor;
    return null;
  };
  el.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, az: view.az, moved: false }; });
  el.addEventListener('pointermove', e => {
    if (!down) { el.style.cursor = pick(e) ? 'pointer' : 'grab'; return; }
    const dx = e.clientX - down.x;
    if (Math.abs(dx) > 5) { down.moved = true; view.az = Math.max(-0.24, Math.min(0.24, down.az - dx * 0.002)); }
  });
  addEventListener('pointerup', e => { if (down && !down.moved && e.target === el) { const id = pick(e); if (id) ui.select(id); } down = null; });
  el.addEventListener('wheel', e => { if (!matchMedia('(min-width: 901px)').matches) return; e.preventDefault(); view.zoom = Math.max(0.8, Math.min(2.6, view.zoom * Math.exp(-e.deltaY * 0.0012))); }, { passive: false });
  el.addEventListener('dblclick', resetView);
  el.addEventListener('webglcontextlost', e => { e.preventDefault(); fail('The graphics context was lost. Reload to continue.'); });

  const hot = new THREE.Vector3();
  function render(dt) {
    machine.tick(dt);
    if (machine.playing || !started) ambient += dt;
    if (!started) { machine.t = 4.5; }
    const s = machine.frame(); latest = s;
    if (selected) { s.car.selected = selected; s.car.xray = Math.max(s.car.xray, 1); s.car.sensors[selected] = 1; for (const id in SENSORS) s.car.sensors[id] = Math.max(s.car.sensors[id] || 0, 0.75); }
    view.car = { x: s.car.x, y: 1.4, z: s.car.z, zoom: 2.4 };
    car.root.position.set(s.car.x, s.car.y + 0.09, s.car.z); car.root.rotation.y = s.car.h; car.root.scale.setScalar(Math.max(0.001, s.car.scale));
    stage.frame(started ? s.focus : null, dt);
    car.root.updateMatrixWorld(true);
    car.update(s.car, ambient, camera);
    driver.update(s.driver, ambient); mech.update(s.mech, ambient); tow.update(s.tow, ambient);
    centre.update(s.centre, ambient); cloud.update(s.cloud, ambient); cubes.update(s, ambient); env.update(ambient);
    hot.copy(carPoint(s, [1.25, 1.35, 0]));
    fx.update(s.heat, hot, ambient);
    net.update(s.flows, s.links, machine.t, ambient, camera);
    renderer.render(scene, camera);
    const tags = !started ? [] : s.tags.slice();
    if (selected) tags.push({ id: 'sel', at: carPoint(s, SENSORS[selected].pos), html: SENSORS[selected].name + ' sensor', kind: 'sensor', color: SENSORS[selected].color, dx: 0, dy: -74 });
    overlay.update(selected ? tags.filter(t => !t.sensor) : tags);
    panel.frame(s);
  }

  let last = performance.now();
  renderer.setAnimationLoop(now => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    try { render(dt); }
    catch (e) { renderer.setAnimationLoop(null); console.error(e); fail('Something went wrong while animating this stage. Reload to start again.'); }
  });
  ui.refresh();
  $('loader').hidden = true;

  // hook used by automated checks and for jumping to a moment while rehearsing
  window.roadsideRescue = {
    machine, renderer, state: () => latest,
    seek(w, i, t, play = false) { ui.dismiss(); $('wipe').classList.remove('show'); if (machine.world !== w) { overlay.clear(); machine.setWorld(w); } machine.go(i, t); machine.playing = play; stage.snap(); ui.refresh(); }
  };
}
boot().catch(e => { console.error(e); fail('Something went wrong while loading. Reload to try again.'); });
