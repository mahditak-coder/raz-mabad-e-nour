// مراحل ۱ تا ۳ — ورودی معبد، تالار آینهها، پل معلق
import { THREE, mat, mesh, box, cyl, column, brazier, pedestal, crystal, mirror,
  beamMesh, setBeam, dust, water, rng } from './engine.js';

/* -------------------- کمککنندههای مشترک -------------------- */
export function newLevel() {
  return { root: new THREE.Group(), interactables: [], regions: [], walls: [],
    goal: 3, progress: 0, done: false, update: null, name: '' };
}
export function reg(L, x0, x1, z0, z1, y = 0) { L.regions.push({ x0, x1, z0, z1, y }); }
export function wall(L, x0, x1, z0, z1, y0 = 0, y1 = 4.5) {
  L.walls.push({ x0, x1, z0, z1, y0, y1 });
}
export function act(L, x, y, z, radius, label, fn, target = null) {
  const a = { pos: new THREE.Vector3(x, y, z), radius, label, fn, target,
    enabled: true, highlight: target };
  L.interactables.push(a); return a;
}
export function floor(L, w, d, x, z, kind = 'stone', seed = 1, y = -.25) {
  const m = mat(kind, { seed, repeat: Math.max(2, Math.round(w / 4)) });
  const f = box(L.root, w, .5, d, m, x, y, z); f.castShadow = false;
  return f;
}
export function wallBlock(L, x, z, w, d, h, kind = 'stone', seed = 2) {
  const b = box(L.root, w, h, d, mat(kind, { seed, repeat: 2 }), x, h / 2, z);
  return b;
}
export function gate(parent, x, z, w, h, color = 0xc9a15a) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const gild = mat('metal', { seed: 14, repeat: 1, mat: { color } });
  const panelL = box(g, w / 2, h, .42, gild, -w / 4, h / 2, 0);
  const panelR = box(g, w / 2, h, .42, gild, w / 4, h / 2, 0);
  const gm = mat('glyph', { seed: 7, repeat: 1 });
  box(panelL, w / 2 - .18, h - .2, .05, gm, 0, 0, .24);
  box(panelR, w / 2 - .18, h - .2, .05, gm, 0, 0, .24);
  const lintel = box(g, w + 1.6, .7, .9, gild, 0, h + .35, 0);
  box(g, .7, h + .6, .9, gild, -w / 2 - .35, (h + .6) / 2, 0);
  box(g, .7, h + .6, .9, gild, w / 2 + .35, (h + .6) / 2, 0);
  const light = new THREE.PointLight(color, 0, 10); light.position.y = h; g.add(light);
  g.open = false; g.t = 0;
  g.setOpen = (v) => { g.open = v; };
  g.update = (dt) => {
    g.t += (dt) * (g.open ? 1 : -1) * 1.5;
    g.t = THREE.MathUtils.clamp(g.t, 0, 1);
    const o = g.t * (w / 2 + .25);
    panelL.position.x = -w / 4 - o; panelR.position.x = w / 4 + o;
    light.intensity = g.t * 3.5;
  };
  return g;
}
export function lightShaft(parent, x, z, r, height, color = 0xffd9a0, opacity = .09) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * .3, r, height, 20, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
  m.position.set(x, height / 2, z); parent.add(m); return m;
}
function faStep(n) { return '۰۱۲۳۴۵۶۷۸۹'[n] || String(n); }
function columnsRow(L, xs, zs, h, style, seed) {
  for (const x of xs) for (const z of zs) { column(L.root, x, z, h, style, seed + z); }
}

// صفحهٔ نشانه: گوهر رنگین روی حلقه میچرخد و با نشانهٔ جلو همتراز میشود
export function signalDial(parent, x, z, color, target, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  cyl(g, .38, .44, .5, 12, mat('stone', { seed, repeat: 1 }), 0, .25, 0);
  const ring = mesh(g, new THREE.TorusGeometry(.44, .07, 8, 24),
    mat('metal', { seed: seed + 2, repeat: 1 }), 0, .56, 0);
  ring.rotation.x = Math.PI / 2;
  const gem = mesh(g, new THREE.OctahedronGeometry(.17, 0),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .5,
      roughness: .2, metalness: .4 }), 0, .58, .44);
  box(g, .16, .12, .14, mat('metal', { seed: seed + 4, repeat: 1 }), 0, .62, .72);
  g.step = 0; g.target = target; g.done = false; g.gem = gem;
  g.setStep = (s) => {
    g.step = ((s % 4) + 4) % 4;
    const a = g.step * Math.PI / 2;
    gem.position.set(Math.sin(a) * .44, .58, Math.cos(a) * .44);
    g.done = g.step === g.target;
    gem.material.emissiveIntensity = g.done ? 2.6 : .5;
  };
  g.rotate = () => { g.setStep(g.step + 1); return g.done; };
  g.setStep(0);
  return g;
}

// چرخ دندهٔ باستانی: دندانهها و مرکز نشانهدار، چرخش ۹۰ درجهای
export function gearWheel(parent, x, z, color, target, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const metal = mat('metal', { seed, repeat: 1 });
  cyl(g, .34, .4, .45, 10, mat('stone', { seed: seed + 1, repeat: 1 }), 0, .22, 0);
  const wheel = new THREE.Group(); wheel.position.y = .78; g.add(wheel);
  mesh(wheel, new THREE.TorusGeometry(.52, .1, 8, 24), metal, 0, 0, 0);
  cyl(wheel, .14, .14, .18, 10, metal, 0, 0, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const t = box(wheel, .14, .22, .16, metal, Math.cos(a) * .6, Math.sin(a) * .6, 0);
    t.rotation.z = a;
  }
  const mark = mesh(wheel, new THREE.SphereGeometry(.11, 10, 8),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .6 }), .52, 0, .06);
  g.step = 0; g.target = target; g.done = false; g.mark = mark; g.wheel = wheel;
  g.setStep = (s) => {
    g.step = ((s % 4) + 4) % 4;
    wheel.rotation.z = -g.step * Math.PI / 2;
    g.done = g.step === g.target;
    mark.material.emissiveIntensity = g.done ? 2.6 : .6;
  };
  g.rotate = () => { g.setStep(g.step + 1); return g.done; };
  g.setStep(0);
  return g;
}

/* ============================================================
   مرحله ۱ — ورودی معبد
   ============================================================ */
export function level1(ctx) {
  const L = newLevel();
  L.name = 'ورودی معبد';
  L.goal = 7;
  L.spawn = new THREE.Vector3(0, 0, 11);
  ctx.setEnv({ bg: 0x0a0e16, fog: 0x0b1018, density: .012, ambient: .6,
    skyColor: 0xbdd4e6, groundColor: 0x4a3520, sun: 0xffd8a0, sunPower: 2.6,
    sunPos: [8, 26, 14], sky: [0x16324a, 0x2a211c] });

  floor(L, 30, 36, 0, 0, 'sand', 2);
  reg(L, -13.5, 13.5, -16, 15, 0);
  // دیوارهای جانبی و پشت
  wallBlock(L, -14.5, 0, 2, 36, 7, 'stone', 3); wall(L, -15.5, -13.5, -18, 18);
  wallBlock(L, 14.5, 0, 2, 36, 7, 'stone', 4); wall(L, 13.5, 15.5, -18, 18);
  wallBlock(L, -9, -17, 12, 2, 9, 'stone', 5); wall(L, -15, -3, -18, -16);
  wallBlock(L, 9, -17, 12, 2, 9, 'stone', 5); wall(L, 3, 15, -18, -16);
  // پلکان ورودی
  for (let i = 0; i < 4; i++) {
    box(L.root, 12, .3 + i * .16, 1.1, mat('stone', { seed: 6, repeat: 2 }),
      0, .15 + i * .08, 13.2 + i * 1.05);
  }
  columnsRow(L, [-8.5, 8.5], [9, 4, -1, -6], 6.4, 'sand', 21);
  // کفپوش مرکزی
  box(L.root, 8.6, .12, 24, mat('stone', { seed: 10, repeat: 2 }), 0, .04, 0).castShadow = false;
  // نقوش دیواری
  const gm = mat('glyph', { seed: 13, repeat: 1 });
  for (const z of [10, 5, 0, -5, -10]) {
    const p1 = mesh(L.root, new THREE.PlaneGeometry(2.6, 3.2), gm, -13.92, 2.2, z);
    p1.rotation.y = Math.PI / 2;
    const p2 = mesh(L.root, new THREE.PlaneGeometry(2.6, 3.2), gm, 13.92, 2.2, z);
    p2.rotation.y = -Math.PI / 2;
  }
  // آتشگاهها
  const fireL = brazier(L.root, -5.5, 3, { lit: false, intensity: 2.8 });
  const fireR = brazier(L.root, 5.5, 3, { lit: false, intensity: 2.8 });
  act(L, -5.5, 1.7, 3, 2.7, 'روشن کردن آتشگاه چپ', () => {
    if (fireL.userData.on) return;
    fireL.setFire(true); ctx.play('fire'); ctx.toast('آتشگاه چپ روشن شد');
    check();
  }, fireL);
  act(L, 5.5, 1.7, 3, 2.7, 'روشن کردن آتشگاه راست', () => {
    if (fireR.userData.on) return;
    fireR.setFire(true); ctx.play('fire'); ctx.toast('آتشگاه راست روشن شد');
    check();
  }, fireR);
  // مهر خورشید روی سکو
  const stand = pedestal(L.root, 0, 0, false);
  const orb = crystal(L.root, 0, 2.05, 0, 0xffc86b, .72);
  act(L, 0, 2, 0, 2.6, 'گرفتن مهر خورشید', () => {
    if (L.hasOrb) return;
    L.hasOrb = true; orb.visible = false; ctx.addItem('sunseal', 'مهر خورشید');
    ctx.play('pick'); ctx.toast('مهر خورشید به دست آمد'); check();
  }, orb);
  // سکوی دروازه
  const gp = pedestal(L.root, 0, -10, true);
  const slot = crystal(L.root, 0, 2.1, -10, 0x6b7a80, .45);
  const door = gate(L.root, 0, -14.6, 5.2, 5.2);
  const sealAct = act(L, 0, 2, -10, 2.6, 'قرار دادن مهر خورشید', () => {
    if (!L.bothFire) { ctx.toast('ابتدا هر دو آتشگاه را روشن کنید', true); ctx.play('error'); return; }
    if (L.sealed) return;
    L.sealed = true; slot.userData.core.material.color.setHex(0xffd27a);
    slot.userData.core.material.emissive.setHex(0xffb040);
    ctx.play('power'); ctx.toast('مهر در جای خود قرار گرفت — دروازه گشوده شد');
    ctx.celebrate(); door.setOpen(true); check();
  }, gp);
  sealAct.enabled = false;
  // مکانیک جدید: سه صفحهٔ نشانه با گوهرهای رنگین — باید با نشانههای دروازه همتراز شوند
  const dialColors = [0xf0c46a, 0x7ed8cf, 0xc59be8];
  const dialTargets = [1, 3, 2];
  const dials = [];
  for (let i = 0; i < 3; i++) {
    const x = -3 + i * 3;
    const d = signalDial(L.root, x, 6.6, dialColors[i], dialTargets[i], 30 + i);
    dials.push(d);
    act(L, x, .7, 6.6, 2.5, `چرخاندن صفحهٔ نشانهٔ ${['یک', 'دو', 'سه'][i]}`, () => {
      const ok = d.rotate();
      ctx.play(ok ? 'power' : 'rot');
      if (ok) { ctx.celebrate(); ctx.toast('نشانه همتراز شد'); }
      else ctx.toast(`جایگاه ${faStep(d.step + 1)} از چهار`);
      check();
    }, d);
  }
  L.hasOrb = false; L.bothFire = false; L.sealed = false;
  L.hints = [
    'آتشگاههای دو سوی حیاط را با ضربهٔ تعامل روشن کن.',
    'مهر خورشید روی سکوی میانی حیاط قرار دارد.',
    'سه صفحهٔ نشانه را بچرخان تا گوهر رنگینشان رو به نشانهٔ جلویی قرار گیرد.',
    'پس از همترازی نشانهها، مهر را در سکوی دروازه بگذار.',
    'دروازه باز شد — به سوی تالار بعدی برو.',
    'دروازه باز شد — به سوی تالار بعدی برو.',
    'دروازه باز شد — به سوی تالار بعدی برو.'
  ];
  const shaft = lightShaft(L.root, 0, -2, 4.2, 12, 0xffd39a, .075);
  const dusts = dust(L.root, 220, { x: 26, y: 10, z: 32, cx: 0, cz: 0 }, 0xffd7a0, .13);
  const pool = water(L.root, 6, 8, 0x123e4a); pool.position.set(-9.5, .06, -3);

  function check() {
    L.bothFire = fireL.userData.on && fireR.userData.on;
    const aligned = dials.filter(d => d.done).length;
    L.progress = (L.bothFire ? 1 : 0) + (fireR.userData.on ? 1 : 0) +
      (L.hasOrb ? 1 : 0) + (L.sealed ? 1 : 0) + aligned;
    sealAct.enabled = L.bothFire && !L.sealed && L.hasOrb && aligned === 3;
    ctx.setProgress(L.progress);
    if (aligned < 3 && L.bothFire && L.hasOrb)
      ctx.setObjective('نشانههای رنگین سه صفحه را با جلویی همتراز کنید');
    if (L.bothFire && L.hasOrb && aligned === 3 && !L.sealed)
      ctx.setObjective('مهر خورشید را در سکوی دروازه قرار دهید');
    if (L.bothFire && L.hasOrb && L.sealed)
      ctx.setObjective('از دروازهٔ گشوده عبور کنید');
  }
  ctx.setObjective('دو آتشگاه را روشن، سه نشانه را همتراز و مهر را بیابید');
  ctx.setProgress(0);

  L.update = (dt, t) => {
    door.update(dt); dusts.update(dt); pool.update(t);
    orb.spin(t, 1); slot.spin(t, .7); shaft.material.opacity = .06 + Math.sin(t * .7) * .015;
    fireL.userData.glow.scale.setScalar(1 + Math.sin(t * 7) * .07);
    fireR.userData.glow.scale.setScalar(1 + Math.sin(t * 6.3) * .07);
    if (door.open && ctx.player.position.z < -15.4 && !L.done) { L.done = true; ctx.complete(); }
  };
  return L;
}

/* ============================================================
   مرحله ۲ — تالار آینهها
   ============================================================ */
export function level2(ctx) {
  const L = newLevel();
  L.name = 'تالار آینهها';
  L.goal = 5;
  L.spawn = new THREE.Vector3(-7, 0, 10);
  ctx.setEnv({ bg: 0x060c14, fog: 0x07101a, density: .018, ambient: .42,
    skyColor: 0x9dd8e8, groundColor: 0x1c2230, sun: 0x9fd9ff, sunPower: 1.15,
    sunPos: [-10, 20, -6] });

  floor(L, 26, 28, 0, 0, 'stone', 31);
  reg(L, -12, 12, -13, 13, 0);
  const glossy = box(L.root, 20, .06, 22,
    new THREE.MeshStandardMaterial({ color: 0x18242c, metalness: .82, roughness: .18,
      envMapIntensity: 1 }), 0, .06, 0);
  glossy.castShadow = false;
  wallBlock(L, -12.5, 0, 2, 28, 8, 'stone', 32); wall(L, -13.5, -11.5, -14, 14);
  wallBlock(L, 12.5, 0, 2, 28, 8, 'stone', 33); wall(L, 11.5, 13.5, -14, 14);
  wallBlock(L, -8, -13.5, 10, 2, 8, 'stone', 34); wall(L, -13, -3, -14.5, -12.5);
  wallBlock(L, 8, -13.5, 10, 2, 8, 'stone', 34); wall(L, 3, 13, -14.5, -12.5);
  columnsRow(L, [-9.5, 9.5], [9, 3, -3, -9], 6.2, 'dark', 41);
  // آینههای تزئینی
  for (const x of [-11.6, 11.6]) for (const z of [6, 0, -6]) {
    const m = mirror(L.root, x, z, { angle: x < 0 ? Math.PI / 2 : -Math.PI / 2 });
    m.scale.setScalar(.8);
  }
  // فانوسهای بلوری
  for (const x of [-5, 5]) for (const z of [6, -4]) {
    const c = crystal(L.root, x, 5.4, z, 0x8ce4dd, .7);
    c.userData.light = new THREE.PointLight(0x74d6d0, 1.5, 12);
    c.add(c.userData.light);
  }
  // فرستنده
  const emitter = new THREE.Group(); emitter.position.set(-8, 0, 8); L.root.add(emitter);
  cyl(emitter, .5, .8, 1.6, 12, mat('metal', { seed: 4, repeat: 1 }), 0, .8, 0);
  const emitCore = crystal(emitter, 0, 2, 0, 0xffdca0, .55);
  const eLight = new THREE.PointLight(0xffd9a0, 2.2, 8); eLight.position.y = 2; emitter.add(eLight);
  // آینههای معما
  const mA = mirror(L.root, 2, 8, { angle: 0 });
  const mB = mirror(L.root, 2, -4, { angle: Math.PI * 5 / 4 });
  const stepsA = { v: 0 }, stepsB = { v: 5 };
  act(L, 2, 2.2, 8, 2.8, 'چرخاندن آینهٔ نخست', () => {
    stepsA.v = (stepsA.v + 1) % 8; mA.setAngle(stepsA.v * Math.PI / 4);
    ctx.play('rot'); ctx.toast('آینهٔ نخست چرخید');
  }, mA);
  act(L, 2, 2.2, -4, 2.8, 'چرخاندن آینهٔ دوم', () => {
    stepsB.v = (stepsB.v + 1) % 8; mB.setAngle(stepsB.v * Math.PI / 4);
    ctx.play('rot'); ctx.toast('آینهٔ دوم چرخید');
  }, mB);
  // گیرندهها: نور از گیرندهٔ نخست میگذرد و به دومی میرسد
  pedestal(L.root, 2, 2, false);
  const recA = crystal(L.root, 2, 2.1, 2, 0x46606a, .55);
  pedestal(L.root, -8, -4, false);
  const recCore = crystal(L.root, -8, 2.1, -4, 0x46606a, .6);
  const receivers = [{ x: 2, z: 2, core: recA, lit: false },
    { x: -8, z: -4, core: recCore, lit: false }];
  // دریچهٔ سنگی متحرک — مسیر نور را تا چرخش درست میبندد
  const shutter = new THREE.Group(); shutter.position.set(-4, 0, -4); L.root.add(shutter);
  cyl(shutter, .34, .4, .45, 10, mat('stone', { seed: 47, repeat: 1 }), 0, .22, 0);
  const slab = box(shutter, .16, 2.2, 1.5,
    mat('metal', { seed: 48, repeat: 1, mat: { color: 0x7d8b8a } }), 0, 1.4, 0);
  shutter.step = 0;
  const shutterAct = act(L, -4, 1.4, -4, 2.5, 'چرخاندن دریچهٔ سنگی', () => {
    shutter.step = (shutter.step + 1) % 4;
    slab.rotation.y = shutter.step * Math.PI / 4;
    const open = shutter.step === 2;
    ctx.play(open ? 'power' : 'rot');
    ctx.toast(open ? 'دریچه کنار رفت — مسیر نور آزاد شد' : 'دریچه چرخید');
  }, shutter);
  const door = gate(L.root, 0, -12.6, 5, 5, 0x8fd9d2);
  const beams = [beamMesh(L.root), beamMesh(L.root), beamMesh(L.root), beamMesh(L.root),
    beamMesh(L.root), beamMesh(L.root)];
  const dusts = dust(L.root, 160, { x: 22, y: 7, z: 24, cx: 0, cz: 0 }, 0x9ee9e0, .1);

  const mirrors = [
    { p: { x: 2, z: 8 }, step: () => stepsA.v },
    { p: { x: 2, z: -4 }, step: () => stepsB.v },
  ];
  let solved = false;
  function trace() {
    let p = { x: -8, z: 8 }, d = { x: 1, z: 0 };
    const segs = [];
    receivers.forEach(r => { r.lit = false; });
    for (let i = 0; i < 7; i++) {
      let best = null, bestT = 99;
      for (const m of mirrors) {
        const vx = m.p.x - p.x, vz = m.p.z - p.z;
        const t = vx * d.x + vz * d.z;
        if (t <= .2) continue;
        const perp = Math.abs(vx * d.z - vz * d.x);
        if (perp < .85 && t < bestT) { bestT = t; best = { kind: 'mirror', m, t }; }
      }
      for (const r of receivers) {
        if (r.lit) continue;
        const vx = r.x - p.x, vz = r.z - p.z, t = vx * d.x + vz * d.z;
        const perp = Math.abs(vx * d.z - vz * d.x);
        if (t > .2 && perp < 1.0 && t < bestT) { bestT = t; best = { kind: 'receiver', r, t }; }
      }
      if (shutter.step !== 2) {
        const vx = -4 - p.x, vz = -4 - p.z, t = vx * d.x + vz * d.z;
        const perp = Math.abs(vx * d.z - vz * d.x);
        if (t > .2 && perp < .8 && t < bestT) { bestT = t; best = { kind: 'shutter', t }; }
      }
      if (best && best.kind === 'receiver') {
        segs.push([{ ...p }, { x: best.r.x, z: best.r.z }]);
        best.r.lit = true; p = { x: best.r.x, z: best.r.z };
        continue;
      }
      if (best && best.kind === 'shutter') {
        segs.push([{ ...p }, { x: p.x + d.x * best.t, z: p.z + d.z * best.t }]);
        break;
      }
      if (best && best.kind === 'mirror') {
        const hp = { x: p.x + d.x * best.t, z: p.z + d.z * best.t };
        segs.push([{ ...p }, hp]);
        const th = best.m.step() * Math.PI / 4;
        const ang = Math.atan2(d.z, d.x), out = 2 * th - ang;
        d = { x: Math.cos(out), z: Math.sin(out) }; p = hp;
      } else {
        segs.push([{ ...p }, { x: p.x + d.x * 16, z: p.z + d.z * 16 }]);
        break;
      }
    }
    return { segs, hit: receivers.every(r => r.lit) };
  }
  L.hints = [
    'نور از فرستندهٔ سمت چپ میتابد؛ آینهها را با ترتیب بچرخان.',
    'آینهٔ نخست را سه بار بچرخان تا پرتو به سمت گیرندهٔ میانی بتابد.',
    'گیرندهٔ میانی نور را عبور میدهد؛ آینهٔ دوم را چهار بار بچرخان.',
    'دریچهٔ سنگی مسیر را بسته است — آن را دو بار بچرخان تا کنار رود.',
    'هر دو گیرنده روشن شدند؛ از دروازه بگذر.',
    'هر دو گیرنده روشن شدند؛ از دروازه بگذر.'
  ];
  ctx.setObjective('آینهها و دریچه را تنظیم کنید تا نور به دو گیرنده برسد');
  ctx.setProgress(0);

  L.update = (dt, t) => {
    dusts.update(dt);
    emitCore.spin(t); recCore.spin(t); recA.spin(t);
    eLight.intensity = 2 + Math.sin(t * 3) * .3;
    const r = trace();
    for (let i = 0; i < beams.length; i++) {
      const s = r.segs[i];
      if (!s) { beams[i].visible = false; continue; }
      setBeam(beams[i], new THREE.Vector3(s[0].x, 2.12, s[0].z),
        new THREE.Vector3(s[1].x, 2.12, s[1].z), true, 0xaef6ee);
    }
    if (r.hit !== solved) {
      solved = r.hit;
      if (solved) {
        ctx.play('power'); ctx.toast('هر دو گیرنده روشن شد — دروازه گشوده شد');
        for (const rc of [recA, recCore]) {
          rc.userData.core.material.color.setHex(0x9cf7e8);
          rc.userData.core.material.emissive.setHex(0x50e0cc);
        }
        ctx.celebrate();
        door.setOpen(true); ctx.setProgress(4);
        ctx.setObjective('از دروازهٔ تالار آینهها عبور کنید');
      } else {
        ctx.setProgress(receivers.filter(x => x.lit).length + (shutter.step === 2 ? 1 : 0));
        ctx.setObjective('آینهها و دریچه را تنظیم کنید تا نور به دو گیرنده برسد');
      }
    }
    door.update(dt);
    if (door.open && ctx.player.position.z < -13.1 && !L.done) { L.done = true; ctx.complete(); }
  };
  return L;
}

/* ============================================================
   مرحله ۳ — پل معلق
   ============================================================ */
export function level3(ctx) {
  const L = newLevel();
  L.name = 'پل معلق';
  L.goal = 5;
  L.spawn = new THREE.Vector3(0, 0, 12);
  ctx.setEnv({ bg: 0x050a12, fog: 0x07101c, density: .016, ambient: .48,
    skyColor: 0x8fb6d8, groundColor: 0x1a1a22, sun: 0xa9c7ff, sunPower: 1.6,
    sunPos: [-12, 22, -10], sky: [0x0d1c33, 0x16151f] });

  const rock = mat('stone', { seed: 51, repeat: 3, mat: { color: 0x77756e } });
  const plank = mat('stone', { seed: 55, repeat: 1, mat: { color: 0x6b5335 } });
  // سکّوهای آغاز و پایان
  box(L.root, 12, 2, 9, rock, 0, -1, 12); reg(L, -5.5, 5.5, 8, 16, 0);
  box(L.root, 14, 2, 10, rock, 0, -1, -11); reg(L, -6.5, 6.5, -15.5, -6.5, 0);
  // دیوارههای دره
  for (const x of [-11, 11]) {
    for (let i = 0; i < 7; i++) {
      const h = 8 + Math.sin(i * 2.1) * 3;
      box(L.root, 5, h, 6, rock, x + Math.sin(i) * .7, h / 2 - 5, 10 - i * 4.2);
    }
    wall(L, x - 2.5, x + 2.5, -17, 17, -6, 12);
  }
  // سکوهای متحرک
  const platforms = [];
  const defs = [
    { x: -4, z: 5, ax: 'x', amp: 3.2, speed: .9, phase: 0 },
    { x: 3, z: 0, ax: 'z', amp: 2.6, speed: 1.05, phase: 1.4 },
    { x: -2, z: -5, ax: 'x', amp: 3, speed: .8, phase: 2.6 },
  ];
  for (const d of defs) {
    const g = new THREE.Group(); L.root.add(g);
    box(g, 3.4, .5, 3.4, plank, 0, -.25, 0);
    const rune = mesh(g, new THREE.RingGeometry(1.1, 1.3, 24),
      new THREE.MeshBasicMaterial({ color: 0x7fd9cf, transparent: true, opacity: .55,
        side: THREE.DoubleSide }), 0, .02, 0);
    rune.rotation.x = -Math.PI / 2;
    const lp = new THREE.PointLight(0x71c9c0, 1.1, 6); lp.position.y = 1; g.add(lp);
    for (const sx of [-1.3, 1.3]) for (const sz of [-1.3, 1.3])
      cyl(g, .06, .06, 1.4, 6, mat('metal', { seed: 2, repeat: 1 }), sx, .7, sz);
    const p = { ...d, g, baseX: d.x, baseZ: d.z, rect: { x0: 0, x1: 0, z0: 0, z1: 0, y: 0 } };
    platforms.push(p); L.regions.push(p.rect);
  }
  // طنابها و پلهای شکسته
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x5c4630, roughness: 1 });
  for (const x of [-3.4, 3.4]) {
    for (let i = 0; i < 5; i++) {
      const r = cyl(L.root, .045, .045, 2.4, 6, ropeMat, x, 3.4 - i * .1, 7 - i * 2.6);
      r.rotation.z = .06;
    }
  }
  // آونگهای تله
  const pendulums = [];
  for (const p of [[0, 3, 1.2], [0, -2, 2.3], [0, -7, 1.7]]) {
    const g = new THREE.Group(); g.position.set(p[0], 7.5, p[1]); L.root.add(g);
    cyl(g, .05, .05, 6.5, 6, ropeMat, 0, -3.25, 0);
    const blade = mesh(g, new THREE.SphereGeometry(.78, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x9b9b9b, metalness: .9, roughness: .25 }),
      0, -6.4, 0);
    blade.scale.set(1, 1.4, .35);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(.3, .8, 8),
      new THREE.MeshStandardMaterial({ color: 0xcfd4d8, metalness: .9, roughness: .2 }));
    spike.position.y = -7.5; g.add(spike);
    pendulums.push({ g, phase: p[2], blade });
  }
  const dusts = dust(L.root, 150, { x: 20, y: 14, z: 30, cx: 0, cz: 0 }, 0xa9c6e8, .12);
  const fogPool = mesh(L.root, new THREE.PlaneGeometry(24, 34),
    new THREE.MeshBasicMaterial({ color: 0x0a1626, transparent: true, opacity: .75 }), 0, -11, 0);
  fogPool.rotation.x = -Math.PI / 2;

  // ماشین باستانی: سه چرخ دندهٔ تنظیمکنندهٔ پل
  const gearColors = [0xe8c37a, 0x8fd9cf, 0xb99ae8];
  const gearTargets = [2, 1, 3];
  const gears = [];
  for (let i = 0; i < 3; i++) {
    const x = -3 + i * 3;
    const gw = gearWheel(L.root, x, 9.4, gearColors[i], gearTargets[i], 60 + i);
    gears.push(gw);
    act(L, x, .9, 9.4, 2.6, `تنظیم چرخ دندهٔ ${['یک', 'دو', 'سه'][i]}`, () => {
      const ok = gw.rotate();
      ctx.play(ok ? 'power' : 'rot');
      if (ok) { ctx.celebrate(); ctx.toast('چرخ دنده قفل شد'); }
      else ctx.toast(`جایگاه ${faStep(gw.step + 1)} از چهار`);
      checkGears();
    }, gw);
  }
  const bridge = box(L.root, 3.4, .45, 13, plank, 0, -.24, .5);
  bridge.visible = false;
  const bridgeRegion = { x0: -1.7, x1: 1.7, z0: -6, z1: 7, y: 0, dx: 0, dz: 0 };
  let gearsOK = false;
  function checkGears() {
    const n = gears.filter(g => g.done).length;
    ctx.setProgress(n);
    if (n === 3 && !gearsOK) {
      gearsOK = true; bridge.visible = true;
      L.regions.push(bridgeRegion);
      ctx.play('power'); ctx.celebrate();
      ctx.toast('ماشین باستانی تنظیم شد — پل گشوده شد');
      ctx.setObjective('از پل و سکوها بگذرید و اهرم را بکشید');
    }
  }
  // اهرم در سکوی پایان
  const leverBase = pedestal(L.root, 0, -12.5, false);
  const lever = new THREE.Group(); lever.position.set(0, 1.6, -12.5); L.root.add(lever);
  cyl(lever, .1, .12, 1.5, 8, mat('metal', { seed: 9, repeat: 1 }), 0, .75, 0);
  const knob = mesh(lever, new THREE.SphereGeometry(.27, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xd6a850, metalness: .7, roughness: .3 }), 0, 1.5, 0);
  lever.rotation.z = -.5;
  const exitDoor = gate(L.root, 0, -15.2, 4.6, 4.6, 0x9ec8ff);
  let pulled = false;
  act(L, 0, 2.2, -12.5, 2.6, 'کشیدن اهرم و باز کردن راه', () => {
    if (pulled) return;
    if (!gearsOK) { ctx.toast('نخست سه چرخ دنده را تنظیم کنید', true); ctx.play('error'); return; }
    pulled = true; lever.rotation.z = .5; exitDoor.setOpen(true);
    ctx.play('power'); ctx.celebrate(); ctx.setProgress(4);
    ctx.toast('اهرم کشیده شد — مسیر نهایی گشوده شد');
  }, lever);
  L.hints = [
    'سه چرخ دندهٔ کنار پرتگاه را بچرخان تا نشانهها قفل شوند.',
    'چرخ دندهها به ترتیب به جایگاههای ۳، ۲ و ۴ برسند.',
    'پل سنگی باز شد؛ از روی آن و سکوهای متحرک بگذر.',
    'از آونگها دوری کن و به سکوی دور برس.',
    'اهرم سکوی دور را بکش تا دروازه باز شود.',
    'دروازه باز شد — به مرحلهٔ بعد برو.'
  ];
  ctx.setObjective('سه چرخ دنده را تنظیم کنید تا پل باستانی گشوده شود');
  ctx.setProgress(0);
  let safe = new THREE.Vector3(0, 0, 11);

  L.update = (dt, t) => {
    dusts.update(dt);
    for (const p of platforms) {
      const o = Math.sin(t * p.speed + p.phase) * p.amp;
      p.g.position.set(p.baseX + (p.ax === 'x' ? o : 0), 0, p.baseZ + (p.ax === 'z' ? o : 0));
      Object.assign(p.rect, {
        x0: p.g.position.x - 1.7, x1: p.g.position.x + 1.7,
        z0: p.g.position.z - 1.7, z1: p.g.position.z + 1.7, y: 0,
        dx: (p.ax === 'x' ? Math.cos(t * p.speed + p.phase) * p.amp * p.speed * dt : 0),
        dz: (p.ax === 'z' ? Math.cos(t * p.speed + p.phase) * p.amp * p.speed * dt : 0)
      });
    }
    for (const p of pendulums) {
      p.g.rotation.x = Math.sin(t * 1.25 + p.phase) * .62;
      const wp = new THREE.Vector3(); p.blade.getWorldPosition(wp);
      const pl = ctx.player.position;
      if (Math.abs(wp.x - pl.x) < 1.25 && Math.abs(wp.z - pl.z) < 1.25 &&
          wp.y < pl.y + 2 && wp.y > pl.y - 1) {
        ctx.hurt(safe); ctx.play('error');
      }
    }
    if (ctx.player.position.z > 8) safe.set(ctx.player.position.x, 0, 11);
    if (ctx.player.position.z < -7 && ctx.player.position.z > -14) safe.set(0, 0, -10);
    exitDoor.update(dt);
    if (pulled && ctx.player.position.z < -15.6 && !L.done) { L.done = true; ctx.complete(); }
  };
  L.platforms = platforms;
  return L;
}
