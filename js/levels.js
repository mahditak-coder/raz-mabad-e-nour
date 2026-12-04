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
function columnsRow(L, xs, zs, h, style, seed) {
  for (const x of xs) for (const z of zs) { column(L.root, x, z, h, style, seed + z); }
}

/* ============================================================
   مرحله ۱ — ورودی معبد
   ============================================================ */
export function level1(ctx) {
  const L = newLevel();
  L.name = 'ورودی معبد';
  L.goal = 4;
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
    door.setOpen(true); check();
  }, gp);
  sealAct.enabled = false;
  L.hasOrb = false; L.bothFire = false; L.sealed = false;
  const shaft = lightShaft(L.root, 0, -2, 4.2, 12, 0xffd39a, .075);
  const dusts = dust(L.root, 220, { x: 26, y: 10, z: 32, cx: 0, cz: 0 }, 0xffd7a0, .13);
  const pool = water(L.root, 6, 8, 0x123e4a); pool.position.set(-9.5, .06, -3);

  function check() {
    L.bothFire = fireL.userData.on && fireR.userData.on;
    L.progress = (L.bothFire ? 1 : 0) + (fireR.userData.on ? 1 : 0) +
      (L.hasOrb ? 1 : 0) + (L.sealed ? 1 : 0);
    sealAct.enabled = L.bothFire && !L.sealed && L.hasOrb;
    ctx.setProgress(L.progress);
    if (L.bothFire && L.hasOrb && L.sealed)
      ctx.setObjective('از دروازهٔ گشوده عبور کنید');
  }
  ctx.setObjective('دو آتشگاه را روشن و مهر خورشید را پیدا کنید');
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
  L.goal = 3;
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
  // گیرنده
  const rec = pedestal(L.root, -8, -4);
  const recCore = crystal(L.root, -8, 2.1, -4, 0x46606a, .6);
  const door = gate(L.root, 0, -12.6, 5, 5, 0x8fd9d2);
  const beams = [beamMesh(L.root), beamMesh(L.root), beamMesh(L.root), beamMesh(L.root)];
  const dusts = dust(L.root, 160, { x: 22, y: 7, z: 24, cx: 0, cz: 0 }, 0x9ee9e0, .1);

  const mirrors = [
    { p: { x: 2, z: 8 }, step: () => stepsA.v },
    { p: { x: 2, z: -4 }, step: () => stepsB.v },
  ];
  let solved = false;
  function trace() {
    let p = { x: -8, z: 8 }, d = { x: 1, z: 0 };
    const segs = [];
    for (let i = 0; i < 5; i++) {
      let best = null, bestT = 99;
      for (const m of mirrors) {
        const vx = m.p.x - p.x, vz = m.p.z - p.z;
        const t = vx * d.x + vz * d.z;
        if (t <= .2) continue;
        const perp = Math.abs(vx * d.z - vz * d.x);
        if (perp < .85 && t < bestT) { bestT = t; best = { m, t, perp }; }
      }
      // گیرنده
      const rvx = -8 - p.x, rvz = -4 - p.z, rt = rvx * d.x + rvz * d.z;
      const rperp = Math.abs(rvx * d.z - rvz * d.x);
      if (rt > .2 && rperp < 1.15 && (best === null || rt < bestT)) {
        segs.push([{ ...p }, { x: -8, z: -4 }]);
        return { segs, hit: true };
      }
      if (best) {
        const hp = { x: p.x + d.x * best.t, z: p.z + d.z * best.t };
        segs.push([{ ...p }, hp]);
        const th = best.m.step() * Math.PI / 4;
        const ang = Math.atan2(d.z, d.x), out = 2 * th - ang;
        d = { x: Math.cos(out), z: Math.sin(out) };
        p = hp;
      } else {
        segs.push([{ ...p }, { x: p.x + d.x * 16, z: p.z + d.z * 16 }]);
        break;
      }
    }
    return { segs, hit: false };
  }
  ctx.setObjective('آینهها را بچرخانید تا نور به گیرنده برسد');
  ctx.setProgress(0);

  L.update = (dt, t) => {
    dusts.update(dt);
    emitCore.spin(t); recCore.spin(t);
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
        ctx.play('power'); ctx.toast('پرتو به گیرنده رسید — دروازه گشوده شد');
        recCore.userData.core.material.color.setHex(0x9cf7e8);
        recCore.userData.core.material.emissive.setHex(0x50e0cc);
        door.setOpen(true); ctx.setProgress(2);
        ctx.setObjective('از دروازهٔ تالار آینهها عبور کنید');
      } else {
        ctx.setProgress(1); ctx.setObjective('آینهها را بچرخانید تا نور به گیرنده برسد');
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
  L.goal = 1;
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
    pulled = true; lever.rotation.z = .5; exitDoor.setOpen(true);
    ctx.play('power'); ctx.toast('اهرم کشیده شد — مسیر نهایی گشوده شد');
  }, lever);
  ctx.setObjective('با سکوهای متحرک از پرتگاه بگذرید و اهرم را بکشید');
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
