// فصل اول — مکانیکهای معما و بخشهای ۱ تا ۳
import { THREE, mat, mesh, box, cyl, column, brazier, pedestal, crystal, mirror,
  beamMesh, setBeam, dust, water } from './engine.js';
import { SYMBOLS, SYMBOL_GLYPH } from './story.js';

export function newLevel() {
  return { root: new THREE.Group(), interactables: [], scanables: [], regions: [], walls: [],
    goal: 5, progress: 0, done: false, update: null, name: '', hints: [] };
}
export function reg(L, x0, x1, z0, z1, y = 0) { L.regions.push({ x0, x1, z0, z1, y }); }
export function wall(L, x0, x1, z0, z1, y0 = 0, y1 = 4.5) { L.walls.push({ x0, x1, z0, z1, y0, y1 }); }
export function act(L, x, y, z, radius, label, fn, target = null) {
  const a = { pos: new THREE.Vector3(x, y, z), radius, label, fn, target, enabled: true };
  L.interactables.push(a); return a;
}
export function scan(L, x, y, z, radius, clueId, label) {
  const a = { pos: new THREE.Vector3(x, y, z), radius, clueId, label, revealed: false };
  L.scanables.push(a); return a;
}
export function floor(L, w, d, x, z, kind = 'stone', seed = 1) {
  const f = box(L.root, w, .5, d, mat(kind, { seed, repeat: Math.max(2, Math.round(w / 4)) }), x, -.25, z);
  f.castShadow = false; return f;
}
export function wallBlock(L, x, z, w, d, h, kind = 'stone', seed = 2) {
  return box(L.root, w, h, d, mat(kind, { seed, repeat: 2 }), x, h / 2, z);
}
export function gate(parent, x, z, w, h, color = 0xc9a15a) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const gild = mat('metal', { seed: 14, repeat: 1, mat: { color } });
  const L = box(g, w / 2, h, .42, gild, -w / 4, h / 2, 0);
  const Rr = box(g, w / 2, h, .42, gild, w / 4, h / 2, 0);
  box(g, .7, h + .6, .9, gild, -w / 2 - .35, (h + .6) / 2, 0);
  box(g, .7, h + .6, .9, gild, w / 2 + .35, (h + .6) / 2, 0);
  box(g, w + 1.6, .7, .9, gild, 0, h + .35, 0);
  const light = new THREE.PointLight(color, 0, 10); light.position.y = h; g.add(light);
  g.open = false; g.t = 0;
  g.setOpen = v => { g.open = v; };
  g.update = dt => {
    g.t += dt * (g.open ? 1 : -1) * 1.5; g.t = THREE.MathUtils.clamp(g.t, 0, 1);
    L.position.x = -w / 4 - g.t * (w / 2 + .25);
    Rr.position.x = w / 4 + g.t * (w / 2 + .25);
    light.intensity = g.t * 3;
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
  for (const x of xs) for (const z of zs) column(L.root, x, z, h, style, seed + z);
}
// نماد قابلخواندن روی صفحه یا مجسمه (CANVAS محلی — بدون فونت خارجی)
export function symbolMarker(parent, x, y, z, symbol, color = 0xe8c37a, size = .8) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#12110d'; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#' + new THREE.Color(color).getHexString(); g.lineWidth = 5;
  g.strokeRect(6, 6, 116, 116);
  g.fillStyle = '#' + new THREE.Color(color).getHexString();
  g.font = 'bold 76px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(typeof symbol === 'number' ? (SYMBOL_GLYPH[symbol] || '✧') : symbol, 64, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({ map: t, emissive: color, emissiveIntensity: .5,
      roughness: .6, side: THREE.DoubleSide }));
  m.position.set(x, y, z); parent.add(m); return m;
}
// صفحهٔ چهارنماد: با تعامل، نماد بعدی را نشان میدهد
export function symbolDial(parent, x, z, target, seed, initial = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  cyl(g, .42, .5, .5, 12, mat('stone', { seed, repeat: 1 }), 0, .25, 0);
  const ring = mesh(g, new THREE.TorusGeometry(.5, .07, 8, 24), mat('metal', { seed: seed + 1, repeat: 1 }), 0, .6, 0);
  ring.rotation.x = Math.PI / 2;
  const face = symbolMarker(g, 0, 1.15, 0, 0, 0xe8c37a, 1.05);
  g.step = 0; g.target = target; g.done = false; g.face = face;
  g.setStep = s => {
    g.step = ((s % 4) + 4) % 4; g.done = g.step === g.target;
    const canvas = face.material.map.image, ct = canvas.getContext('2d');
    ct.fillStyle = '#12110d'; ct.fillRect(0, 0, 128, 128);
    ct.strokeStyle = g.done ? '#9cf7e8' : '#e8c37a'; ct.lineWidth = 5; ct.strokeRect(6, 6, 116, 116);
    ct.fillStyle = g.done ? '#9cf7e8' : '#e8c37a';
    ct.font = 'bold 76px sans-serif'; ct.textAlign = 'center'; ct.textBaseline = 'middle';
    ct.fillText(SYMBOL_GLYPH[g.step] || '✧', 64, 68);
    face.material.map.needsUpdate = true;
    face.material.emissive.setHex(g.done ? 0x4fd6bd : 0xb08a4e);
  };
  g.rotate = () => { g.setStep(g.step + 1); return g.done; };
  g.setStep(initial); return g;
}
// دریچهٔ آب
export function valve(parent, x, z, color = 0x8fd9cf, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  cyl(g, .3, .36, .7, 10, mat('stone', { seed, repeat: 1 }), 0, .35, 0);
  const wheel = new THREE.Group(); wheel.position.y = .85; g.add(wheel);
  mesh(wheel, new THREE.TorusGeometry(.44, .07, 8, 22), mat('metal', { seed: seed + 1, repeat: 1 }), 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const s = box(wheel, .1, .1, .9, mat('metal', { seed: seed + 2, repeat: 1 }), 0, 0, 0);
    s.rotation.y = i * Math.PI / 4;
  }
  const lamp = mesh(g, new THREE.SphereGeometry(.11, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x34585c, emissive: 0x18454a, emissiveIntensity: .4 }), 0, 1.2, 0);
  g.open = false; g.wheel = wheel; g.lamp = lamp;
  g.toggle = () => {
    g.open = !g.open; wheel.rotation.z = g.open ? Math.PI / 4 : 0;
    lamp.material.color.setHex(g.open ? color : 0x34585c);
    lamp.material.emissive.setHex(g.open ? color : 0x18454a);
    lamp.material.emissiveIntensity = g.open ? 1.8 : .4;
    return g.open;
  };
  return g;
}
// چرخ تقویم با چهار رویداد
export function eventGear(parent, x, z, target, seed = 1, initial = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const metal = mat('metal', { seed, repeat: 1 });
  cyl(g, .34, .42, .5, 10, mat('stone', { seed: seed + 1, repeat: 1 }), 0, .25, 0);
  const wheel = new THREE.Group(); wheel.position.y = .8; g.add(wheel);
  mesh(wheel, new THREE.TorusGeometry(.52, .1, 8, 24), metal, 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const t = box(wheel, .13, .2, .15, metal, Math.cos(a) * .6, Math.sin(a) * .6, 0);
    t.rotation.z = a;
  }
  const face = symbolMarker(g, 0, 1.55, 0, 0, 0xe8c37a, .85);
  g.step = 0; g.target = target; g.done = false; g.face = face;
  g.setStep = s => {
    g.step = ((s % 4) + 4) % 4; g.done = g.step === g.target;
    wheel.rotation.z = -g.step * Math.PI / 2;
    const cv = face.material.map.image, ct = cv.getContext('2d');
    ct.fillStyle = '#12110d'; ct.fillRect(0, 0, 128, 128);
    ct.strokeStyle = g.done ? '#9cf7e8' : '#e8c37a'; ct.lineWidth = 5; ct.strokeRect(6, 6, 116, 116);
    ct.fillStyle = g.done ? '#9cf7e8' : '#e8c37a';
    ct.font = 'bold 76px sans-serif'; ct.textAlign = 'center'; ct.textBaseline = 'middle';
    ct.fillText(SYMBOL_GLYPH[g.step] || '✧', 64, 68);
    face.material.map.needsUpdate = true;
  };
  g.rotate = () => { g.setStep(g.step + 1); return g.done; };
  g.setStep(initial); return g;
}
// ستون صوتی: صدا + نماد دیداری معادل
export function soundPillar(parent, x, z, symbol, name, seed = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  cyl(g, .45, .55, 2.6, 12, mat('stone', { seed, repeat: 1 }), 0, 1.3, 0);
  const ring = mesh(g, new THREE.TorusGeometry(.58, .06, 6, 20), mat('metal', { seed: seed + 1, repeat: 1 }), 0, 2.5, 0);
  ring.rotation.x = Math.PI / 2;
  const face = symbolMarker(g, 0, 1.75, .48, symbol, 0xe8c37a, .72);
  const lamp = new THREE.PointLight(0xe8c37a, .8, 5); lamp.position.set(0, 2.2, .6); g.add(lamp);
  g.symbol = symbol; g.name = name; g.lamp = lamp;
  g.flash = () => { lamp.intensity = 4; };
  return g;
}
/* ============================================================
   بخش ۱ — شهر گمشده: رمز خورشید
   ============================================================ */
export function level1(ctx) {
  const L = newLevel();
  L.name = 'شهر گمشده'; L.goal = 7;
  L.spawn = new THREE.Vector3(0, 0, 12);
  ctx.setEnv({ bg: 0x0d1218, fog: 0x0e141a, density: .011, ambient: .65,
    skyColor: 0xc6d9e4, groundColor: 0x4a3c26, sun: 0xffd9a6, sunPower: 2.7,
    sunPos: [10, 26, 16], sky: [0x25445c, 0x3a2e22] });
  floor(L, 34, 38, 0, 0, 'sand', 2);
  reg(L, -15, 15, -16, 17, 0);
  wallBlock(L, -15.5, 0, 2, 38, 7, 'stone', 3); wall(L, -16.5, -14.5, -18, 18);
  wallBlock(L, 15.5, 0, 2, 38, 7, 'stone', 4); wall(L, 14.5, 16.5, -18, 18);
  wallBlock(L, -9, -17, 12, 2, 8, 'stone', 5); wall(L, -15, -3, -18, -16);
  wallBlock(L, 9, -17, 12, 2, 8, 'stone', 5); wall(L, 3, 15, -18, -16);
  columnsRow(L, [-9, 9], [9, 3, -3], 6.2, 'sand', 21);
  // سه مجسمهٔ نمادین
  const statuePos = [[8, 2, 0], [-8, 2, 0], [0, 2, -8]];
  statuePos.forEach(([x, z, sym], i) => {
    pedestal(L.root, x, z, false);
    cyl(L.root, .55, .7, 2.6, 10, mat('stone', { seed: 24 + i, repeat: 1 }), x, 3.1, z);
    symbolMarker(L.root, x, 4.2, z + .55, sym, 0xf0cf8c, .85);
    scan(L, x, 3.4, z, 3, ['c11','c12','c13'][i], `اسکن مجسمهٔ ${['شرق','غرب','شمال'][i]}`);
    act(L, x, 3.2, z, 2.7, `بررسی مجسمهٔ ${['شرق','غرب','شمال'][i]}`, () => {
      ctx.addClue(['c11','c12','c13'][i]); ctx.play('pick');
      ctx.toast(`نماد: ${SYMBOLS[sym]}`);
    });
  });
  // کتیبهها
  [[5, 8, 'c11'], [-5, 8, 'c12'], [0, 10, 'c13']].forEach(([x, z, id], i) => {
    const st = pedestal(L.root, x, z, true);
    act(L, x, 1.4, z, 2.5, `خواندن کتیبهٔ ${faLocal(i + 1)}`, () => {
      ctx.addClue(id); ctx.play('pick'); ctx.toast('سرنخی در دفترچه ثبت شد');
      if (ctx.companion) ctx.companion.react('hint');
    }, st);
  });
  // سه صفحهٔ تنظیم
  const dials = [-2, 0, 2].map((x, i) => {
    const d = symbolDial(L.root, x, -2.5, i, 30 + i, 3);
    act(L, x, 1.1, -2.5, 2.5, `تنظیم صفحهٔ ${faLocal(i + 1)}`, () => {
      const ok = d.rotate();
      ctx.play(ok ? 'power' : 'rot');
      if (ok) { ctx.celebrate(); ctx.toast(`صفحهٔ ${faLocal(i + 1)} درست شد`); }
      check();
    }, d);
    return d;
  });
  const door = gate(L.root, 0, -14.6, 5, 5.2, 0xe8c37a);
  const shaft = lightShaft(L.root, 0, -3, 3.4, 11, 0xffd9a0, .07);
  const dusts = dust(L.root, 200, { x: 28, y: 10, z: 32, cx: 0, cz: 0 }, 0xffd9a8, .13);
  L.hints = [
    'کتیبهها و مجسمههای سهگانه را در میدان پیدا کن.',
    'کتیبهها ترتیب را میگویند: خورشید، ماه، ستاره.',
    'صفحهها را به ترتیب ☀، ☾، ✧ تنظیم کن.'
  ];
  ctx.setObjective('کتیبهها را بخوان و سه صفحه را به ترتیب نمادها تنظیم کن');
  ctx.setProgress(0);
  function check() {
    const n = dials.filter(d => d.done).length;
    ctx.setProgress(n + (ctx.save().journal.includes('c11') ? 1 : 0) +
      (ctx.save().journal.includes('c12') ? 1 : 0) + (ctx.save().journal.includes('c13') ? 1 : 0));
    if (n === 3 && !door.open) {
      door.setOpen(true); ctx.addClue('c14'); ctx.addItem('map');
      ctx.celebrate(); ctx.play('victory');
      ctx.toast('ورودی زیرزمینی گشوده شد — نقشهٔ آریانا به دست آمد');
      ctx.setObjective('وارد ورودی زیرزمینی شو');
    }
  }
  L.update = (dt, t) => {
    door.update(dt); dusts.update(dt); shaft.material.opacity = .06 + Math.sin(t * .8) * .015;
    if (door.open && ctx.player.position.z < -15.4 && !L.done) { L.done = true; ctx.complete(); }
  };
  return L;
}
function faLocal(n) { return '۰۱۲۳۴۵۶۷۸۹'[n] || String(n); }

/* ============================================================
   بخش ۲ — شهر زیر آب: مهندسی جریان آب
   ============================================================ */
export function level2(ctx) {
  const L = newLevel();
  L.name = 'شهر زیر آب'; L.goal = 6;
  L.spawn = new THREE.Vector3(0, 0, 12);
  ctx.setEnv({ bg: 0x05131b, fog: 0x071a24, density: .017, ambient: .5,
    skyColor: 0x9dd8e8, groundColor: 0x162b33, sun: 0x9fd9ff, sunPower: 1.3, sunPos: [-10, 20, -6] });
  floor(L, 28, 30, 0, 0, 'stone', 31);
  reg(L, -12, 12, -13, 14, 0);
  wallBlock(L, -12.5, 0, 2, 30, 8, 'stone', 32); wall(L, -13.5, -11.5, -14, 15);
  wallBlock(L, 12.5, 0, 2, 30, 8, 'stone', 33); wall(L, 11.5, 13.5, -14, 15);
  wallBlock(L, -8, -13.5, 10, 2, 8, 'stone', 34); wall(L, -13, -3, -14.5, -12.5);
  wallBlock(L, 8, -13.5, 10, 2, 8, 'stone', 34); wall(L, 3, 13, -14.5, -12.5);
  const pool = water(L.root, 22, 24, 0x0d4a58); pool.position.y = -.9;
  const valves = [-6, 0, 6].map((x, i) => {
    const v = valve(L.root, x, 6, 0x8fd9cf, 40 + i);
    act(L, x, 1, 6, 2.7, `دریچهٔ ${['الف','ب','ج'][i]}`, () => {
      v.toggle(); ctx.play('rot'); ctx.toast(`دریچهٔ ${['الف','ب','ج'][i]} ${v.open ? 'باز' : 'بسته'} شد`); check();
    }, v);
    return v;
  });
  pedestal(L.root, 0, 10, true);
  act(L, 0, 1.4, 10, 2.6, 'خواندن لوح مخزن', () => {
    ctx.addClue('c21'); ctx.play('pick'); ctx.toast('لوح مخزن در دفترچه ثبت شد');
  });
  scan(L, 0, 1.5, 0, 3, 'c21', 'اسکن اتصال مجراها');
  act(L, -7, 1, -4, 2.6, 'خواندن یادداشت مهندس', () => {
    ctx.addClue('c22'); ctx.play('pick'); ctx.toast('یادداشت مهندس ثبت شد');
  });
  const platform = box(L.root, 5, .5, 6, mat('stone', { seed: 37, repeat: 1 }), 0, -1.4, -5);
  const door = gate(L.root, 0, -12.4, 5, 5, 0x8fd9cf);
  const dusts = dust(L.root, 140, { x: 24, y: 7, z: 26, cx: 0, cz: 0 }, 0x9ee9e0, .1);
  L.hints = [
    'سه دریچه و لوح مخزن را پیدا کن.',
    'لوح میگوید: مجرای الف باز باشد، سپس یکی از ب یا ج.',
    'دریچهٔ الف و ج را باز بگذار و ب را ببند.'
  ];
  ctx.setObjective('لوح مخزن را بخوان و سطح آب را تنظیم کن');
  ctx.setProgress(0);
  let level = 0;
  function check() {
    level = (valves[0].open ? 1 : 0) + (valves[1].open ? 1 : 0) + (valves[2].open && valves[0].open ? 1 : 0);
    const y = -1.5 + level * .85;
    pool.position.y = y; platform.position.y = y + .25;
    ctx.setProgress(level + (ctx.save().journal.includes('c21') ? 1 : 0) +
      (ctx.save().journal.includes('c22') ? 1 : 0));
    if (level === 2 && !door.open) {
      door.setOpen(true); ctx.addClue('c23'); ctx.addItem('doc');
      reg(L, -2.4, 2.4, -8, -2, .55); // سکوی بالاآمده قابل عبور
      ctx.celebrate(); ctx.play('victory');
      ctx.toast('سکوی آرشیو نمایان شد — سند خاموشی یافت شد');
      ctx.setObjective('وارد آرشیو پنهان شو');
    } else if (door.open) ctx.setObjective('وارد آرشیو پنهان شو');
  }
  check();
  L.update = (dt, t) => {
    dusts.update(dt); pool.update(t); door.update(dt);
    if (door.open && ctx.player.position.z < -13.1 && !L.done) { L.done = true; ctx.complete(); }
  };
  return L;
}

/* ============================================================
   بخش ۳ — رصدخانه: بازسازی حادثه
   ============================================================ */
export function level3(ctx) {
  const L = newLevel();
  L.name = 'رصدخانه باستانی'; L.goal = 7;
  L.spawn = new THREE.Vector3(0, 0, 11);
  ctx.setEnv({ bg: 0x070c18, fog: 0x0a1020, density: .014, ambient: .55,
    skyColor: 0xa8c8e8, groundColor: 0x20202c, sun: 0xb9d2ff, sunPower: 1.5, sunPos: [-12, 24, -10] });
  floor(L, 28, 28, 0, 0, 'stone', 51);
  reg(L, -12, 12, -12, 12, 0);
  wallBlock(L, -12.5, 0, 2, 28, 9, 'dark', 52); wall(L, -13.5, -11.5, -14, 14);
  wallBlock(L, 12.5, 0, 2, 28, 9, 'dark', 53); wall(L, 11.5, 13.5, -14, 14);
  for (const x of [-10, 10]) for (const z of [8, 2, -4, -10]) column(L.root, x, z, 7, 'dark', 60 + z);
  // اسناد زمانی
  [[-7, 6, 'c31', 'نخست: چرخش آغاز شد'], [0, -7, 'c32', 'سپس: فشار بالا رفت'],
    [7, 6, 'c33', 'سرانجام: خاموشی عمدی']].forEach(([x, z, id, label], i) => {
    pedestal(L.root, x, z, true);
    act(L, x, 1.4, z, 2.7, label, () => {
      ctx.addClue(id); ctx.play('pick'); ctx.toast('سند زمانی ثبت شد'); check();
    });
  });
  scan(L, 0, 2, -2, 3.2, 'c34', 'اسکن نقشهٔ ستارگان');
  // تقویم مکانیکی: سه چرخ رویداد
  const gears = [-3, 0, 3].map((x, i) => {
    const g = eventGear(L.root, x, -2, i, 70 + i, 3);
    act(L, x, 1.2, -2, 2.6, `تنظیم چرخ ${faLocal(i + 1)}`, () => {
      const ok = g.rotate();
      ctx.play(ok ? 'power' : 'rot');
      if (ok) { ctx.celebrate(); ctx.toast(`چرخ ${faLocal(i + 1)} در جایگاه درست`); }
      check();
    }, g);
    return g;
  });
  const projection = lightShaft(L.root, 0, -2, 3.5, 12, 0xbdd8ff, 0);
  const door = gate(L.root, 0, -12.4, 5, 5, 0xb9d2ff);
  const dusts = dust(L.root, 180, { x: 24, y: 10, z: 26, cx: 0, cz: 0 }, 0xbdd8ff, .11);
  L.hints = [
    'سه سند زمانی و نقشهٔ ستارگان را بررسی کن.',
    'اسناد ترتیب حوادث را میگویند: چرخش، فشار، خاموشی.',
    'چرخها را به ترتیب ☀، ◈، ◌ تنظیم کن.'
  ];
  ctx.setObjective('اسناد حادثه را بخوان و تقویم مکانیکی را بازسازی کن');
  ctx.setProgress(0);
  function check() {
    const n = gears.filter(g => g.done).length;
    const clues = ctx.save().journal;
    ctx.setProgress(n + ['c31','c32','c33'].filter(id => clues.includes(id)).length +
      (clues.includes('c34') ? 1 : 0));
    const ready = n === 3 && ['c31','c32','c33'].every(id => clues.includes(id));
    if (ready && !door.open) {
      door.setOpen(true); ctx.addClue('c34'); ctx.addItem('shard');
      ctx.celebrate(); ctx.play('victory');
      ctx.toast('بازسازی حادثه کامل شد — خاموشی عمدی بود');
      ctx.setObjective('با درک حقیقت، به بخش بعد برو');
    }
  }
  L.update = (dt, t) => {
    dusts.update(dt); door.update(dt);
    const on = door.open;
    projection.material.opacity += ((on ? .12 : 0) - projection.material.opacity) * Math.min(1, dt * 2);
    if (on) projection.rotation.y = t * .2;
    if (on && ctx.player.position.z < -13.1 && !L.done) { L.done = true; ctx.complete(); }
  };
  return L;
}
