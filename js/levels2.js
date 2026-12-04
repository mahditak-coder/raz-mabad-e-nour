// مراحل ۴ و ۵ — تالار انرژی و قلب معبد
import { THREE, mat, mesh, box, cyl, column, brazier, pedestal, crystal, mirror,
  beamMesh, setBeam, dust, water } from './engine.js';
import { newLevel, reg, wall, act, gate, floor, wallBlock, lightShaft, signalDial } from './levels.js';

/* ============================================================
   مرحله ۴ — تالار انرژی
   ============================================================ */
export function level4(ctx) {
  const L = newLevel();
  L.name = 'تالار انرژی';
  L.goal = 9;
  L.spawn = new THREE.Vector3(0, 0, 10);
  ctx.setEnv({ bg: 0x04100f, fog: 0x061613, density: .017, ambient: .5,
    skyColor: 0x9fe2d2, groundColor: 0x1b2b28, sun: 0xa9f0dc, sunPower: 1.4,
    sunPos: [8, 22, 10] });

  floor(L, 28, 28, 0, 0, 'stone', 61);
  reg(L, -12.5, 12.5, -12.5, 12.5, 0);
  wallBlock(L, -13.5, 0, 2, 28, 9, 'dark', 62); wall(L, -14.5, -12.5, -14, 14);
  wallBlock(L, 13.5, 0, 2, 28, 9, 'dark', 63); wall(L, 12.5, 14.5, -14, 14);
  wallBlock(L, -8.5, -13.5, 11, 2, 9, 'dark', 64); wall(L, -14, -3, -14.5, -12.5);
  wallBlock(L, 8.5, -13.5, 11, 2, 9, 'dark', 64); wall(L, 3, 14, -14.5, -12.5);
  columnsRow4(L);
  // دایرهٔ انرژی کف
  const ring = mesh(L.root, new THREE.RingGeometry(7.7, 8.4, 64),
    new THREE.MeshBasicMaterial({ color: 0x4fd6bd, transparent: true, opacity: .3,
      side: THREE.DoubleSide }), 0, .07, 0);
  ring.rotation.x = -Math.PI / 2;
  // رآکتور مرکزی
  const core = new THREE.Group(); L.root.add(core);
  cyl(core, 2.2, 2.6, .8, 10, mat('stone', { seed: 66, repeat: 1 }), 0, .4, 0);
  cyl(core, 1.1, 1.4, 2.6, 8, mat('metal', { seed: 12, repeat: 1 }), 0, 1.9, 0);
  const heart = crystal(core, 0, 4, 0, 0x55c9b8, 1.3);
  const heartLight = new THREE.PointLight(0x64e0cc, 1.2, 18);
  heartLight.position.y = 4; core.add(heartLight);
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const r = mesh(core, new THREE.TorusGeometry(2.6 + i * .7, .07, 6, 48),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0xe4c37e : 0x6de2d0,
        transparent: true, opacity: .55 }), 0, 4, 0);
    r.rotation.set(Math.PI / 2 + i * .5, i * .7, i * .3); rings.push(r);
  }
  // گرهها
  const spots = [[-7, 7], [7, 7], [7, -7], [-7, -7]];
  const order = [1, 3, 0, 2]; // ترتیب درست: ۲، ۴، ۱، ۳
  const nodes = [];
  for (let i = 0; i < 4; i++) {
    const [x, z] = spots[i];
    pedestal(L.root, x, z, false);
    const c = crystal(L.root, x, 2.05, z, 0x3d6a70, .8);
    const beam = beamMesh(L.root);
    nodes.push({ c, beam, on: false, x, z });
    act(L, x, 2.1, z, 2.8, `فعالسازی گرهٔ ${toFa(i + 1)}`, () => activate(i), c);
  }
  // گوی انرژی و لوح ترتیب
  pedestal(L.root, 0, 10.5, false);
  const orb = crystal(L.root, 0, 2.05, 10.5, 0xe8c37a, .75);
  act(L, 0, 2.1, 10.5, 2.6, 'گرفتن گوی انرژی', () => {
    if (L.hasOrb) return;
    L.hasOrb = true; orb.visible = false; ctx.addItem('orb', 'گوی انرژی');
    ctx.play('pick'); ctx.toast('گوی انرژی به دست آمد');
  }, orb);
  const plaque = box(L.root, 5, 2.6, .2,
    mat('glyph', { seed: 72, repeat: 1, mat: { emissive: 0x2a6a5d, emissiveIntensity: .7 } }),
    0, 2.4, 12.85);
  const seqLights = [];
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x24413f }));
    s.position.set(-1.5 + i, 1.35, 13); L.root.add(s); seqLights.push(s);
  }
  // شبکهٔ اتصال: سه واسله باید پس از گرهها هم تراز شوند
  const conduitDefs = [[-4, 4, 1], [4, 4, 2], [0, -4, 1]];
  const conduits = conduitDefs.map(([x, z, target], i) => {
    const d = signalDial(L.root, x, z, i === 1 ? 0xe8c37a : 0x7fe6d4, target, 70 + i);
    act(L, x, .6, z, 2.5, `تنظیم واسلهٔ ${toFa(i + 1)}`, () => {
      if (seq < 4) { ctx.toast('نخست چهار گره را به ترتیب فعال کن', true); ctx.play('error'); return; }
      const ok = d.rotate();
      ctx.play(ok ? 'power' : 'rot');
      if (ok) { ctx.celebrate(); ctx.toast('واسله هم تراز شد'); }
      checkNetwork();
    }, d);
    return d;
  });
  const door = gate(L.root, 0, -12.6, 5, 5, 0x6de2d0);
  const dusts = dust(L.root, 180, { x: 24, y: 9, z: 26, cx: 0, cz: 0 }, 0x7ef0d8, .11);
  const shaft = lightShaft(L.root, 0, 0, 4, 13, 0x8ff0dc, .08);

  L.hasOrb = false; let seq = 0;
  function checkNetwork() {
    const n = conduits.filter(c => c.done).length;
    ctx.setProgress((L.hasOrb ? 1 : 0) + seq + n);
    if (n === 3 && seq === 4) {
      ctx.toast('شبکه کامل شد — دروازه گشوده شد');
      ctx.celebrate(); door.setOpen(true); ctx.play('victory');
      ctx.setObjective('وارد دروازهٔ رآکتور شوید');
    } else if (seq === 4) ctx.setObjective('سه واسله را هم تراز کنید تا شبکه کامل شود');
  }
  L.hints = [
    'گوی انرژی روی سکوی پشت سر شماست.',
    'لوح حکاکی شده ترتیب گرهها را نشان میدهد: ۲، ۴، ۱، ۳.',
    'پس از چهار گره، سه واسلهٔ میانی را هم تراز کن.',
    'واسلهها به ترتیب به جایگاه ۲، ۳ و ۲ برسند.',
    'شبکه کامل شد — از دروازه بگذر.'
  ];
  ctx.setObjective('گوی انرژی را بگیرید و گرهها را به ترتیب لوح فعال کنید');
  ctx.setProgress(0);
  function reset() {
    for (const n of nodes) {
      n.on = false; n.beam.visible = false;
      n.c.userData.core.material.color.setHex(0x3d6a70);
      n.c.userData.core.material.emissive.setHex(0x183a40);
    }
    seq = 0; ctx.setProgress(0);
    for (const s of seqLights) s.material.color.setHex(0x24413f);
    for (const c of conduits) c.setStep(0);
  }
  function activate(i) {
    if (!L.hasOrb) { ctx.toast('ابتدا گوی انرژی را بردارید', true); ctx.play('error'); return; }
    if (nodes[i].on) return;
    if (order[seq] === i) {
      nodes[i].on = true; seq++;
      nodes[i].c.userData.core.material.color.setHex(0x8ff5e2);
      nodes[i].c.userData.core.material.emissive.setHex(0x50e0c8);
      seqLights[seq - 1].material.color.setHex(0xaffbe9);
      ctx.play('power'); ctx.toast(`گرهٔ ${toFa(i + 1)} فعال شد`);
      ctx.celebrate(); checkNetwork();
      if (seq === 4) {
        ctx.toast('چهار گره روشن شد — واسلهها را تنظیم کنید');
        ctx.setObjective('سه واسله را هم تراز کنید تا شبکه کامل شود');
      }
    } else {
      reset(); ctx.toast('ترتیب اشتباه بود — گرهها خاموش شدند', true); ctx.play('error');
      ctx.setObjective('ترتیب لوح: ۲، ۴، ۱، ۳');
    }
  }
  L.update = (dt, t) => {
    dusts.update(dt); heart.spin(t, 1.4); orb.spin(t); shaft.material.opacity = .07 + Math.sin(t * 2) * .02;
    heartLight.intensity = 1.2 + Math.sin(t * 2.4) * .5 + seq * .35;
    for (let i = 0; i < rings.length; i++) {
      rings[i].rotation.z += dt * (.35 + i * .2) * (seq === 4 ? 2.4 : 1);
      rings[i].rotation.x += dt * .12;
    }
    for (const n of nodes) {
      n.c.spin(t, n.on ? 1.4 : .5);
      setBeam(n.beam, new THREE.Vector3(n.x, 2.1, n.z), new THREE.Vector3(0, 4, 0),
        n.on, 0x7ef0d8);
    }
    door.update(dt);
    if (door.open && ctx.player.position.z < -13.2 && !L.done) { L.done = true; ctx.complete(); }
  };
  return L;
}
function columnsRow4(L) {
  for (const x of [-10.5, 10.5]) for (const z of [9, 3, -3, -9])
    column(L.root, x, z, 6.6, 'dark', 80 + z);
}
function toFa(n) { return '۰۱۲۳۴۵۶۷۸۹'[n] || String(n); }

/* ============================================================
   مرحله ۵ — قلب معبد
   ============================================================ */
export function level5(ctx) {
  const L = newLevel();
  L.name = 'قلب معبد';
  L.goal = 8;
  L.spawn = new THREE.Vector3(0, 0, 13);
  ctx.setEnv({ bg: 0x0a0c14, fog: 0x0d101a, density: .013, ambient: .68,
    skyColor: 0xffd9a8, groundColor: 0x3a2a1a, sun: 0xffd6a0, sunPower: 2.4,
    sunPos: [0, 30, 6], sky: [0x243b55, 0x33251d] });

  const stone = mat('stone', { seed: 91, repeat: 4 });
  // تالار دایرهای
  const floorM = new THREE.Mesh(new THREE.CircleGeometry(18, 64), stone);
  floorM.rotation.x = -Math.PI / 2; floorM.receiveShadow = true; L.root.add(floorM);
  reg(L, -17, 17, -17, 17, 0);
  // دیوار دایرهای
  const wallM = new THREE.Mesh(new THREE.CylinderGeometry(18.5, 18.5, 11, 48, 1, true),
    mat('glyph', { seed: 93, repeat: 6, mat: { side: THREE.BackSide } }));
  wallM.position.y = 5.5; L.root.add(wallM);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    column(L.root, Math.cos(a) * 15.5, Math.sin(a) * 15.5, 9.2, 'sand', 100 + i);
    const b = brazier(L.root, Math.cos(a) * 16.6, Math.sin(a) * 16.6,
      { lit: i % 3 === 0, intensity: 1.6, color: 0xffc070 });
    if (i % 3 === 0) b.userData.light.intensity = 1.6;
  }
  // آب دور محراب
  const pool = water(L.root, 13, 13, 0x0e4854); pool.position.y = .06;
  const inner = new THREE.Mesh(new THREE.CircleGeometry(4.6, 48), stone);
  inner.rotation.x = -Math.PI / 2; inner.position.y = .1; inner.receiveShadow = true; L.root.add(inner);
  // محراب و سه جایگاه
  pedestal(L.root, 0, 0, false);
  const altarRing = mesh(L.root, new THREE.TorusGeometry(3.2, .1, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0xe8c37a, transparent: true, opacity: .6 }), 0, .18, 0);
  altarRing.rotation.x = Math.PI / 2;
  const slots = [];
  const slotPos = [[0, 2.7], [2.35, -1.35], [-2.35, -1.35]];
  for (let i = 0; i < 3; i++) {
    const [x, z] = slotPos[i];
    pedestal(L.root, x, z, false);
    const s = crystal(L.root, x, 1.9, z, 0x5a6468, .42);
    slots.push({ s, x, z, placed: false });
    act(L, x, 1.9, z, 2.4, `قرار دادن تکهٔ ${toFa(i + 1)}`, () => place(i), s);
  }
  // تاج محراب: پیش از قرار دادن تکهها باید همتراز شود
  const crown = signalDial(L.root, 0, -4.3, 0xffd79a, 2, 95);
  act(L, 0, .7, -4.3, 2.5, 'همتراز کردن تاج محراب', () => {
    const ok = crown.rotate();
    ctx.play(ok ? 'power' : 'rot');
    if (ok) { ctx.celebrate(); ctx.toast('تاج محراب همتراز شد — جایگاهها آماداند'); }
    else ctx.toast(`جایگاه ${toFa(crown.step + 1)} از چهار`);
  }, crown);
  const placeOrder = [2, 0, 1]; // ترتیب نهایی: ۳، ۱، ۲
  // بلور بزرگ
  const big = crystal(L.root, 0, 9.5, 0, 0xffd79a, 2.9);
  const bigLight = new THREE.PointLight(0xffd8a0, 2.4, 30); bigLight.position.y = 9.5; L.root.add(bigLight);
  const halos = [];
  for (let i = 0; i < 3; i++) {
    const r = mesh(L.root, new THREE.TorusGeometry(5.6 + i * 1.5, .11, 8, 64),
      new THREE.MeshBasicMaterial({ color: i === 1 ? 0x9ce8dc : 0xf0cf8c,
        transparent: true, opacity: .5 }), 0, 9.5, 0);
    r.rotation.set(Math.PI / 2 + i * .4, i * .6, 0); halos.push(r);
  }
  const shafts = [];
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5])
    shafts.push(lightShaft(L.root, Math.cos(a) * 6, Math.sin(a) * 6, 2.6, 14, 0xffe0ae, .07));

  /* --- معمای ۱: آینه --- */
  const em = new THREE.Group(); em.position.set(-14, 0, 9); L.root.add(em);
  cyl(em, .4, .7, 1.5, 10, mat('metal', { seed: 4, repeat: 1 }), 0, .75, 0);
  crystal(em, 0, 1.9, 0, 0xffe0a0, .5);
  const m1 = mirror(L.root, -9, 9, { angle: 0 }); let mStep = { v: 0 };
  act(L, -9, 2.2, 9, 2.7, 'چرخاندن آینهٔ قلب', () => {
    mStep.v = (mStep.v + 1) % 8; m1.setAngle(mStep.v * Math.PI / 4);
    ctx.play('rot'); ctx.toast('آینه چرخید');
  }, m1);
  pedestal(L.root, -9, 2.5, false);
  const frag1 = crystal(L.root, -9, 2, 2.5, 0xffd486, .65); frag1.visible = false;
  act(L, -9, 2, 2.5, 2.5, 'گرفتن تکهٔ نخست نور', () => {
    if (!L.f1ready || L.f1) return;
    L.f1 = true; frag1.visible = false; ctx.addItem('frag1', 'تکهٔ نخست نور');
    ctx.play('pick'); ctx.toast('تکهٔ نخست نور به دست آمد'); count();
  }, frag1);
  const beam = beamMesh(L.root);

  /* --- معمای ۲: گوی و صفحهٔ فشار --- */
  pedestal(L.root, 11, 12, false);
  const heavy = crystal(L.root, 11, 2.05, 12, 0xe8c37a, .7);
  act(L, 11, 2.1, 12, 2.5, 'گرفتن گوی سنگین', () => {
    if (L.hasHeavy) return;
    L.hasHeavy = true; heavy.visible = false; ctx.addItem('heavy', 'گوی سنگین');
    ctx.play('pick'); ctx.toast('گوی سنگین به دست آمد');
  }, heavy);
  const plate = new THREE.Group(); plate.position.set(11, 0, 8); L.root.add(plate);
  box(plate, 2.6, .3, 2.6, mat('metal', { seed: 15, repeat: 1 }), 0, .15, 0);
  const plateRune = mesh(plate, new THREE.RingGeometry(1, 1.2, 24),
    new THREE.MeshBasicMaterial({ color: 0x6de2d0, transparent: true, opacity: .6,
      side: THREE.DoubleSide }), 0, .32, 0);
  plateRune.rotation.x = -Math.PI / 2;
  const frag2 = crystal(L.root, 11, 2, 8, 0xffd486, .65); frag2.visible = false;
  act(L, 11, .4, 8, 2.7, 'قرار دادن گوی روی صفحهٔ فشار', () => {
    if (L.plateOn) return;
    if (!L.hasHeavy) { ctx.toast('گوی سنگین لازم است', true); ctx.play('error'); return; }
    L.plateOn = true; plate.position.y = -.22;
    ctx.play('power'); ctx.toast('صفحهٔ فشار فعال شد');
  }, plate);
  act(L, 11, 2, 8, 2.6, 'گرفتن تکهٔ دوم نور', () => {
    if (!L.f2ready || L.f2) return;
    L.f2 = true; frag2.visible = false; ctx.addItem('frag2', 'تکهٔ دوم نور');
    ctx.play('pick'); ctx.toast('تکهٔ دوم نور به دست آمد'); count();
  }, frag2);

  /* --- معمای ۳: تیغههای چرخان --- */
  const blades = [];
  for (const z of [-8, -11]) {
    const g = new THREE.Group(); g.position.set(0, 1.5, z); L.root.add(g);
    for (let k = 0; k < 3; k++) {
      const arm = new THREE.Group(); arm.rotation.y = k * Math.PI * 2 / 3; g.add(arm);
      box(arm, .22, .35, 3.2,
        new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: .9, roughness: .25 }),
        0, 0, 1.6);
    }
    cyl(g, .45, .45, .7, 10, mat('metal', { seed: 8, repeat: 1 }), 0, 0, 0);
    blades.push(g);
  }
  const frag3 = crystal(L.root, 0, 1.7, -15, 0xffd486, .7);
  act(L, 0, 1.7, -15, 2.6, 'گرفتن تکهٔ سوم نور', () => {
    if (L.f3) return;
    L.f3 = true; frag3.visible = false; ctx.addItem('frag3', 'تکهٔ سوم نور');
    ctx.play('pick'); ctx.toast('تکهٔ سوم نور به دست آمد'); count();
  }, frag3);

  const exit = gate(L.root, 0, -16.6, 5, 5.5, 0xffd79a);
  const dusts = dust(L.root, 260, { x: 34, y: 16, z: 34, cx: 0, cz: 0 }, 0xffdca8, .15);
  const dusts2 = dust(L.root, 120, { x: 12, y: 8, z: 12, cx: 0, cz: 0 }, 0x9ce8dc, .1);

  L.f1 = L.f2 = L.f3 = L.f1ready = L.f2ready = false;
  L.hasHeavy = false; L.plateOn = false; let placed = 0, finale = false; let safe = new THREE.Vector3(0, 0, 12);

  function count() {
    const n = (L.f1 ? 1 : 0) + (L.f2 ? 1 : 0) + (L.f3 ? 1 : 0) + placed + (crown.done ? 1 : 0);
    ctx.setProgress(n);
    if (n >= 3 && placed === 0 && crown.done)
      ctx.setObjective('سه تکه را روی محراب به ترتیب ۳، ۱، ۲ قرار دهید');
  }
  function place(i) {
    const need = placeOrder[placed];
    if (!crown.done) { ctx.toast('نخست تاج محراب را همتراز کنید', true); ctx.play('error'); return; }
    if (!L['f' + (i + 1)]) { ctx.toast('ابتدا تکهٔ مربوط را پیدا کنید', true); ctx.play('error'); return; }
    if (i !== need) { ctx.toast('ترتیب اشتباه است — دوباره تلاش کنید', true); ctx.play('error'); return; }
    slots[i].placed = true;
    slots[i].s.userData.core.material.color.setHex(0xffe1a0);
    slots[i].s.userData.core.material.emissive.setHex(0xffb84d);
    placed++; ctx.play('power'); ctx.celebrate();
    ctx.toast(`تکهٔ ${toFa(i + 1)} در محراب قرار گرفت`); count();
    if (placed === 3) {
      finale = true; exit.setOpen(true); ctx.play('victory'); ctx.celebrate();
      ctx.setObjective('معبد بیدار شد — به سوی نور نهایی بروید');
      ctx.ending('سه مهر در محراب به هم رسیدند. بلور خورشید بالا رفت و تالار پر از نور شد. معبد دوباره زنده است.');
    }
  }
  L.hints = [
    'آینهٔ سمت چپ را سه بار بچرخان تا پرتو به سکوی تکهٔ نخست برسد.',
    'گوی سنگین را از سکوی راست بگیر و روی صفحهٔ فشار بگذار.',
    'از تیغههای چرخان میان تالار بگذر و تکهٔ سوم را بردار.',
    'تاج محراب را دو بار بچرخان تا جایگاهها فعال شوند.',
    'تکهها را به ترتیب ۳، ۱، ۲ در محراب بگذار.',
    'معبد بیدار شد — به سوی دروازهٔ نهایی برو.'
  ];
  ctx.setObjective('سه تکهٔ نور را در تالار پیدا کنید');
  ctx.setProgress(0);

  L.update = (dt, t) => {
    dusts.update(dt); dusts2.update(dt); pool.update(t);
    big.spin(t, finale ? 2.2 : 1); heartSpin(t, bigLight, finale);
    for (let i = 0; i < halos.length; i++) {
      halos[i].rotation.z += dt * (.2 + i * .15) * (finale ? 4 : 1);
      halos[i].rotation.y += dt * .09;
    }
    altarRing.rotation.z += dt * .2;
    for (const s of slots) s.s.spin(t, s.placed ? 1.6 : .4);
    for (const sh of shafts) sh.material.opacity = (finale ? .16 : .06) + Math.sin(t * 1.5) * .015;
    // معمای آینه
    setBeam(beam, new THREE.Vector3(-14, 1.9, 9), new THREE.Vector3(-9, 1.9, 9), true, 0xffe0a0);
    const ang = mStep.v * Math.PI / 4;
    const out = 2 * ang - 0;
    const norm = Math.atan2(Math.sin(out), Math.cos(out));
    const hit = Math.abs(norm - (-Math.PI / 2)) < .12;
    setBeam(beam, new THREE.Vector3(-9, 1.9, 9),
      hit ? new THREE.Vector3(-9, 1.9, 2.5)
          : new THREE.Vector3(-9 + Math.cos(out) * 7, 1.9, 9 + Math.sin(out) * 7), hit, 0xffe0a0);
    if (hit && !L.f1ready) {
      L.f1ready = true; frag1.visible = true; ctx.play('power');
      ctx.toast('پرتو به سکو رسید — تکهٔ نخست ظاهر شد');
    }
    // صفحهٔ فشار
    if (L.plateOn && !L.f2ready) {
      L.f2ready = true; frag2.visible = true; ctx.play('power');
      ctx.toast('تکهٔ دوم ظاهر شد');
    }
    // تیغهها — برخورد تنها با نوک واقعی هر بازو (زمانبندی منصفانه)
    const pl = ctx.player.position;
    for (const g of blades) {
      g.rotation.y = t * 1.5;
      for (let k = 0; k < 3; k++) {
        const a = t * 1.5 + k * Math.PI * 2 / 3;
        const tx = Math.sin(a) * 3.2, tz = g.position.z + Math.cos(a) * 3.2;
        if (Math.abs(pl.x - tx) < 1.1 && Math.abs(pl.z - tz) < 1.1 && pl.y < 2.5) {
          ctx.hurt(safe);
        }
      }
    }
    if (pl.z > 6) safe.set(pl.x, 0, 12);
    if (pl.z < -12) safe.set(0, 0, -14.2);
    exit.update(dt);
    if (finale && exit.open && pl.z < -17 && !L.done) { L.done = true; ctx.victory(); }
  };
  return L;
}
function heartSpin(t, light, finale) {
  light.intensity = (finale ? 6 : 2.2) + Math.sin(t * 2.6) * (finale ? 1.5 : .5);
}
