// فصل اول — بخشهای ۴ و ۵: تالار سکوت و قلب نور
import { THREE, mat, mesh, box, cyl, column, crystal, dust, water } from './engine.js';
import { newLevel, reg, wall, act, scan, floor, wallBlock, gate, lightShaft,
  symbolMarker, symbolDial, valve, eventGear, soundPillar } from './levels.js';
import { FINAL_TRUTH } from './story.js';

/* ============================================================
   بخش ۴ — تالار سکوت: رمز آخرین نگهبان
   ============================================================ */
export function level4(ctx) {
  const L = newLevel();
  L.name = 'تالار سکوت'; L.goal = 6;
  L.spawn = new THREE.Vector3(0, 0, 11);
  ctx.setEnv({ bg: 0x090b14, fog: 0x0b0d18, density: .016, ambient: .5,
    skyColor: 0xb9c8e0, groundColor: 0x25202e, sun: 0xd6c8ff, sunPower: 1.3, sunPos: [8, 22, 8] });
  floor(L, 26, 26, 0, 0, 'stone', 61);
  reg(L, -11.5, 11.5, -11.5, 12, 0);
  wallBlock(L, -12, 0, 2, 26, 8, 'dark', 62); wall(L, -13, -11, -13, 13);
  wallBlock(L, 12, 0, 2, 26, 8, 'dark', 63); wall(L, 11, 13, -13, 13);
  for (const x of [-9.5, 9.5]) for (const z of [7, 1, -5]) column(L.root, x, z, 6.8, 'dark', 66 + z);
  // نگارش دیوار — سرنخ دیداری معادل صدا
  const plaque = box(L.root, 4.4, 2.8, .2,
    mat('glyph', { seed: 72, repeat: 1, mat: { emissive: 0x3d5a64, emissiveIntensity: .7 } }),
    0, 2.6, 12.4);
  symbolMarker(L.root, -1.2, 3.4, 12.53, '☁', 0xe8c37a, .7);
  symbolMarker(L.root, 0, 3.4, 12.53, '⬢', 0xe8c37a, .7);
  symbolMarker(L.root, 1.2, 3.4, 12.53, '☀', 0xe8c37a, .7);
  act(L, 0, 2.4, 12.3, 2.8, 'خواندن نگارش دیوار', () => {
    ctx.addClue('c41'); ctx.play('pick'); ctx.toast('نگارش دیوار: باد، سنگ، آتش');
  }, plaque);
  // چهار ستون صوتی
  const cols = [
    ['⬢', 'سنگ', -6], ['◌', 'سکوت', -2], ['☁', 'باد', 2], ['☀', 'آتش', 6]
  ];
  const pillars = cols.map(([glyph, name, x], i) => {
    const p = soundPillar(L.root, x, 3, glyph, name, 80 + i);
    scan(L, x, 2, 3, 3, 'c42', `اسکن ستون ${name}`);
    act(L, x, 2, 3, 2.7, `نواختن ستون ${name}`, () => playPillar(i), p);
    return p;
  });
  const pattern = [2, 0, 3];
  let seq = [];
  const display = box(L.root, 3.4, .5, .3,
    new THREE.MeshStandardMaterial({ color: 0x10242a, emissive: 0x0a3038, emissiveIntensity: .5 }),
    0, 1.2, -1);
  const door = gate(L.root, 0, -11.4, 5, 5, 0xd6c8ff);
  const dusts = dust(L.root, 170, { x: 22, y: 9, z: 24, cx: 0, cz: 0 }, 0xd6c8ff, .1);
  L.hints = [
    'نگارش دیوار و چهار ستون صوتی را پیدا کن.',
    'دیوار ترتیب را نشان میدهد: باد، سپس سنگ، سپس آتش.',
    'ستونها را به ترتیب ۳ (باد)، ۱ (سنگ)، ۴ (آتش) بنواز.'
  ];
  ctx.setObjective('نگارش دیوار را بخوان و الگوی صوتی را اجرا کن');
  ctx.setProgress(0);
  function playPillar(i) {
    ctx.addClue('c42'); pillars[i].flash();
    ctx.play(['rot','power','pick','power'][i % 4]);
    ctx.toast(`ستون ${cols[i][1]} (${cols[i][0]}) نواخته شد`);
    seq.push(i);
    if (seq.length > 3) seq.shift();
    const ok = seq.length === 3 && seq.every((v, k) => v === pattern[k]);
    if (ok) {
      door.setOpen(true); ctx.addClue('c43'); ctx.addItem('code');
      ctx.celebrate(); ctx.play('victory');
      ctx.toast('پیام نگهبان آشکار شد: رمز ایمنی یافت شد');
      ctx.setObjective('با رمز ایمنی، به قلب نور برو');
    } else if (seq.length === 3) {
      seq = []; ctx.play('error'); ctx.toast('الگو درست نبود — دوباره تلاش کن', true);
    }
    ctx.setProgress((ctx.save().journal.includes('c41') ? 1 : 0) +
      (ctx.save().journal.includes('c43') ? 3 : Math.min(seq.length, 3)) +
      (ctx.save().journal.includes('c42') ? 1 : 0));
  }
  L.update = (dt, t) => {
    dusts.update(dt); door.update(dt);
    for (const p of pillars) p.lamp.intensity += (1 - p.lamp.intensity) * Math.min(1, dt * 3);
    display.material.emissiveIntensity = .4 + Math.sin(t * 3) * .15 + seq.length * .3;
    if (door.open && ctx.player.position.z < -12 && !L.done) { L.done = true; ctx.complete(); }
  };
  return L;
}

/* ============================================================
   بخش ۵ — قلب نور: آزمون نهایی
   ============================================================ */
export function level5(ctx) {
  const L = newLevel();
  L.name = 'قلب نور'; L.goal = 9;
  L.spawn = new THREE.Vector3(0, 0, 14);
  ctx.setEnv({ bg: 0x0b0c14, fog: 0x0e111c, density: .012, ambient: .7,
    skyColor: 0xffd9a8, groundColor: 0x35271a, sun: 0xffd6a0, sunPower: 2.5,
    sunPos: [0, 30, 8], sky: [0x27415b, 0x35261c] });
  const stone = mat('stone', { seed: 91, repeat: 4 });
  const fl = new THREE.Mesh(new THREE.CircleGeometry(17, 64), stone);
  fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; L.root.add(fl);
  reg(L, -16, 16, -16, 16, 0);
  const wallM = new THREE.Mesh(new THREE.CylinderGeometry(17.4, 17.4, 11, 48, 1, true),
    mat('glyph', { seed: 93, repeat: 6, mat: { side: THREE.BackSide } }));
  wallM.position.y = 5.5; L.root.add(wallM);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    column(L.root, Math.cos(a) * 14, Math.sin(a) * 14, 8.5, 'sand', 100 + i);
  }
  const pool = water(L.root, 12, 12, 0x0e4854); pool.position.y = .06;
  act(L, 0, 1.4, 11, 2.8, 'مرور دفترچهٔ کاوشگر', () => {
    ctx.addClue('c51'); ctx.openJournal(); ctx.toast('دانش پنج بخش در دفترچه موجود است');
  });
  // ۱) خورشید
  const sunDial = symbolDial(L.root, -8, 6, 0, 110, 3);
  act(L, -8, 1.1, 6, 2.6, 'تنظیم بخش خورشید', () => {
    const ok = sunDial.rotate(); ctx.play(ok ? 'power' : 'rot'); check();
  }, sunDial);
  // ۲) جریان آب — الف و ج
  const vals = [-3, 3].map((x, i) => valve(L.root, x, 9, 0x8fd9cf, 115 + i));
  vals.forEach((v, i) => act(L, [-3, 3][i], 1, 9, 2.6, `دریچهٔ ${['الف','ج'][i]}`, () => {
    v.toggle(); ctx.play('rot'); check();
  }, v));
  // ۳) ترتیب حادثه
  const gears = [-3, 0, 3].map((x, i) => eventGear(L.root, x, -2, i, 120 + i, 3));
  gears.forEach((g, i) => act(L, xPos(i), 1.2, -2, 2.6, `چرخ حادثهٔ ${i + 1}`, () => {
    const ok = g.rotate(); ctx.play(ok ? 'power' : 'rot'); check();
  }, g));
  // ۴) رمز صوتی
  const cols = [['⬢','سنگ',-7], ['◌','سکوت',0], ['☁','باد',7]];
  const pillars = cols.map(([glyph, name, x], i) => soundPillar(L.root, x, -8, glyph, name, 130 + i));
  pillars.forEach((p, i) => act(L, cols[i][2], 2, -8, 2.6, `ستون ${cols[i][1]}`, () => {
    p.flash(); ctx.play('power'); ctx.toast(`ستون ${cols[i][1]} (${cols[i][0]})`);
    soundSeq.push(i); if (soundSeq.length > 3) soundSeq.shift(); check();
  }, p));
  // ۵) هسته
  const heart = crystal(L.root, 0, 8, 0, 0xffd79a, 2.6);
  const heartLight = new THREE.PointLight(0xffd8a0, 1.5, 26); heartLight.position.y = 8; L.root.add(heartLight);
  const rings = [0,1,2].map(i => {
    const r = mesh(L.root, new THREE.TorusGeometry(4.4 + i * 1.3, .1, 8, 64),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0x9ce8dc : 0xf0cf8c, transparent: true, opacity: .5 }), 0, 8, 0);
    r.rotation.set(Math.PI / 2 + i * .4, i * .6, 0); return r;
  });
  const shaft = lightShaft(L.root, 0, 0, 4, 14, 0xffe0ae, .07);
  const dusts = dust(L.root, 240, { x: 32, y: 15, z: 32, cx: 0, cz: 0 }, 0xffdca8, .14);
  const seal = crystal(L.root, 0, 1.8, 8.5, 0x5a6468, .55);
  const coreAct = act(L, 0, 1.8, 8.5, 2.8, 'فعال کردن ایمن قلب نور', () => activateCore(), seal);
  coreAct.enabled = false;
  L.hints = [
    'دفترچه را مرور کن و پنج بخش دستگاه را پیدا کن.',
    'هر بخش همان مکانیک مرحلهٔ مربوط را دارد.',
    'خورشید → الف و ج → ☀،◈،◌ → باد،سنگ،آتش → هسته.'
  ];
  ctx.setObjective('دانش چهار مرحلهٔ پیشین را در دستگاه به کار بگیر');
  ctx.setProgress(0);
  const soundSeq = [];
  let finale = false;
  function xPos(i) { return -3 + i * 3; }
  function check() {
    const a = sunDial.done ? 1 : 0;
    const b = vals[0].open && vals[1].open ? 1 : 0;
    const c = gears.filter(g => g.done).length === 3 ? 1 : 0;
    const d = soundSeq.length === 3 && soundSeq[0] === 2 && soundSeq[1] === 0 && soundSeq[2] === 1 ? 1 : 0;
    ctx.setProgress(a + b + c + d + (finale ? 1 : 0));
    coreAct.enabled = a + b + c + d === 4;
    if (coreAct.enabled && !finale) ctx.setObjective('همهٔ بخشها آمادهاند — هسته را فعال کن');
  }
  function activateCore() {
    if (finale) return;
    finale = true; ctx.addClue('c52'); ctx.addItem('seal');
    ctx.celebrate(); ctx.play('victory'); ctx.setProgress(9);
    ctx.toast('قلب نور بهطور ایمن بیدار شد');
    ctx.ending(FINAL_TRUTH);
    ctx.setObjective('حقیقت آریانا آشکار شد');
  }
  L.update = (dt, t) => {
    dusts.update(dt); pool.update(t); heart.spin(t, finale ? 2.2 : 1);
    heartLight.intensity = (finale ? 6 : 1.5) + Math.sin(t * 2.4) * (finale ? 1.5 : .4);
    rings.forEach((r, i) => { r.rotation.z += dt * (.2 + i * .15) * (finale ? 4 : 1); });
    shaft.material.opacity = (finale ? .16 : .06) + Math.sin(t * 1.5) * .015;
    for (const p of pillars) p.lamp.intensity += (1 - p.lamp.intensity) * Math.min(1, dt * 3);
  };
  return L;
}
