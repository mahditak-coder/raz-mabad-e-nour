// شخصیتها: کاوشگر اختصاصی و همراه شناور — هندسه و متریال چندبخشی (GLB اختصاصی در محیط موجود نیست)
import { THREE, mat, mesh, box, cyl } from './engine.js';

const M = (color, options = {}) => new THREE.MeshStandardMaterial({ color, roughness: .78, ...options });

/* ============================================================
   کاوشگر جوان — هویت بصری: کاپشن فیروزهای، چرم قهوهای، عینک محافظ،
   کولهپشتی ابزار، دستکش، چکمه و اسکنر دستی با نمایشگر درخشان.
   ============================================================ */
export function createExplorer() {
  const g = new THREE.Group();
  const root = new THREE.Group(); g.add(root); // بصری جدا از فیزیک ریشه
  const jacket = M(0x2f6b70);
  const jacketDark = M(0x21474e);
  const leather = M(0x775033, { roughness: .9 });
  const leatherDark = M(0x4a3221, { roughness: .95 });
  const metal = M(0xd0aa63, { roughness: .3, metalness: .75 });
  const skin = M(0xd9a97f, { roughness: .85 });
  const hair = M(0x2b201b, { roughness: .95 });
  const cloth = M(0xc7a86e, { roughness: .9 });
  const dark = M(0x1a2830);
  const glow = new THREE.MeshBasicMaterial({ color: 0x9ff3e4 });

  // پاها: شلوار، زانوبند، چکمه
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * .21, 1.02, 0); root.add(leg);
    mesh(leg, new THREE.CapsuleGeometry(.135, .48, 4, 10), jacketDark, 0, -.34, 0);
    mesh(leg, new THREE.BoxGeometry(.3, .18, .32), leather, 0, -.62, .02);
    mesh(leg, new THREE.BoxGeometry(.34, .2, .48), leatherDark, 0, -.82, .08);
    mesh(leg, new THREE.BoxGeometry(.36, .07, .5), metal, 0, -.92, .08);
    for (let l = 0; l < 3; l++)
      box(leg, .18, .015, .025, cloth, 0, -.78 + l * .07, .32);
    legs.push(leg);
  }
  // تنه: کاپشن با پنلها، کمربند و بندهای کوله
  const torso = new THREE.Group(); torso.position.y = 1.42; root.add(torso);
  mesh(torso, new THREE.CapsuleGeometry(.33, .52, 5, 12), jacket, 0, 0, 0);
  box(torso, .62, .5, .06, jacketDark, 0, .02, .31);
  box(torso, .12, .72, .1, leather, -.26, 0, .3);
  box(torso, .12, .72, .1, leather, .26, 0, .3);
  mesh(torso, new THREE.TorusGeometry(.33, .045, 6, 16), leatherDark, 0, -.32, 0).rotation.x = Math.PI / 2;
  box(torso, .16, .12, .09, metal, 0, -.32, .34);
  // یقه و روسری
  mesh(torso, new THREE.TorusGeometry(.26, .08, 6, 16), cloth, 0, .36, 0).rotation.x = Math.PI / 2;
  const scarf = box(torso, .22, .44, .07, cloth, .18, .16, .3); scarf.rotation.z = -.22;

  // کولهپشتی با جیبها و تشک rolled
  const pack = new THREE.Group(); pack.position.set(0, .05, -.42); torso.add(pack);
  box(pack, .56, .68, .3, leatherDark, 0, 0, 0);
  box(pack, .42, .22, .1, leather, 0, .18, .19);
  box(pack, .36, .26, .12, leather, 0, -.2, .2);
  const roll = cyl(pack, .12, .12, .58, 10, cloth, 0, .4, -.02); roll.rotation.z = Math.PI / 2;
  cyl(pack, .035, .035, .42, 6, metal, .2, .46, -.02).rotation.z = Math.PI / 2;
  box(pack, .1, .06, .1, new THREE.MeshBasicMaterial({ color: 0x9ff3e4 }), 0, .18, .26);

  // گردن و یقهٔ داخلی
  mesh(torso, new THREE.CylinderGeometry(.13, .15, .22, 10), skin, 0, .52, 0);
  // سر: چهرهٔ قابلتشخیص، مو، ابرو، چشم، بینی، دهان، عینک محافظ
  const head = new THREE.Group(); head.position.set(0, .66, 0); torso.add(head);
  const face = mesh(head, new THREE.SphereGeometry(.285, 18, 16), skin, 0, 0, .02);
  face.scale.set(1, 1.08, .92);
  mesh(head, new THREE.SphereGeometry(.29, 16, 12), hair, 0, .1, -.04).scale.set(1, .72, 1);
  mesh(head, new THREE.BoxGeometry(.5, .1, .18), hair, 0, .19, .19);
  for (const s of [-1, 1]) {
    mesh(head, new THREE.SphereGeometry(.055, 10, 8), M(0xf4f1e6), s * .112, .03, .265);
    const pupil = mesh(head, new THREE.SphereGeometry(.032, 10, 8), M(0x1d2b33), s * .112, .03, .301);
    pupil.userData.pupil = true;
    box(head, .1, .018, .02, hair, s * .115, .105, .278).rotation.z = s * .12;
    mesh(head, new THREE.SphereGeometry(.045, 8, 6), skin, s * .285, -.02, 0);
  }
  mesh(head, new THREE.ConeGeometry(.045, .12, 8), skin, 0, -.055, .29).rotation.x = Math.PI / 2;
  box(head, .1, .018, .02, M(0x8b5540), 0, -.15, .268);
  // عینک روی پیشانی
  const goggles = new THREE.Group(); goggles.position.set(0, .2, .18); head.add(goggles);
  for (const s of [-1, 1]) {
    const lens = mesh(goggles, new THREE.CylinderGeometry(.085, .085, .04, 14), metal, s * .12, 0, 0);
    lens.rotation.x = Math.PI / 2;
    mesh(goggles, new THREE.CircleGeometry(.064, 14), M(0x6fc7c4, { metalness: .4, roughness: .15 }),
      s * .12, 0, .025);
  }
  box(goggles, .1, .035, .03, leather, 0, 0, 0);

  // بازوها: شانه، ساعد، دستکش؛ دست راست اسکنر دارد
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * .41, .34, 0); torso.add(arm);
    mesh(arm, new THREE.CapsuleGeometry(.11, .38, 4, 10), jacket, 0, -.24, 0);
    mesh(arm, new THREE.CapsuleGeometry(.095, .3, 4, 10), leather, 0, -.55, .02);
    mesh(arm, new THREE.SphereGeometry(.115, 10, 8), leatherDark, 0, -.76, .03);
    const palm = new THREE.Group(); palm.position.set(0, -.84, .02); arm.add(palm);
    for (let f = 0; f < 3; f++)
      mesh(palm, new THREE.CapsuleGeometry(.028, .11, 3, 6), leatherDark,
        (f - 1) * .062, -.09, .015);
    arms.push(arm);
  }
  // اسکنر باستانی
  const scanner = new THREE.Group(); scanner.position.set(0, -.86, .06); arms[1].add(scanner);
  box(scanner, .2, .3, .12, metal, 0, 0, 0);
  box(scanner, .14, .13, .02, new THREE.MeshBasicMaterial({ color: 0x9ff3e4 }), 0, .05, .07);
  mesh(scanner, new THREE.CylinderGeometry(.055, .055, .1, 12), M(0x28464b), 0, -.15, 0);
  const scanLight = new THREE.PointLight(0x8fe9dc, 1.3, 6, 2);
  scanLight.position.set(0, .02, .12); scanner.add(scanLight);
  const scanGlow = mesh(scanner, new THREE.SphereGeometry(.05, 8, 8), glow, 0, .18, .02);

  const u = { root, legs, torso, head, arms, scanner, scanLight, scanGlow, phase: 0,
    state: 'idle', stateT: 0, celebrateT: 0 };
  g.userData = u;
  g.setState = (s) => {
    if (u.state === s) return;
    u.state = s; u.stateT = 0;
  };
  g.celebrate = () => { u.celebrateT = 1.7; g.setState('celebrate'); };
  g.setLamp = (v) => { scanLight.intensity = v ? 1.3 : 0; scanGlow.visible = v; };
  g.animate = (dt, speed = 0) => {
    u.phase += dt * (2 + speed * 2.6);
    u.stateT += dt;
    if (u.celebrateT > 0) {
      u.celebrateT -= dt;
      const k = Math.max(0, u.celebrateT / 1.7);
      root.position.y = Math.sin((1 - k) * Math.PI) * .34;
      u.arms[0].rotation.x = -1.7 * k; u.arms[1].rotation.x = -1.9 * k;
      u.arms[0].rotation.z = .4 * k; u.arms[1].rotation.z = -.4 * k;
      scanGlow.scale.setScalar(1 + Math.sin(u.phase * 8) * .5 + (1 - k) * 1.5);
      scanLight.intensity = 1.3 + (1 - k) * 3;
      if (u.celebrateT <= 0) { g.setState('idle'); scanLight.intensity = 1.3; scanGlow.scale.setScalar(1); }
      return;
    }
    root.position.y += (0 - root.position.y) * Math.min(1, dt * 8);
    const walk = Math.min(speed / 4.5, 1);
    if (u.state === 'jump' || u.state === 'fall' || u.state === 'land') {
      const j = u.state === 'jump' ? 1 : u.state === 'fall' ? -.6 : .3;
      u.arms[0].rotation.x += (-1.1 * j - u.arms[0].rotation.x) * Math.min(1, dt * 8);
      u.arms[1].rotation.x += (-1.3 * j - u.arms[1].rotation.x) * Math.min(1, dt * 8);
      u.legs[0].rotation.x += (.5 * j - u.legs[0].rotation.x) * Math.min(1, dt * 8);
      u.legs[1].rotation.x += (-.35 * j - u.legs[1].rotation.x) * Math.min(1, dt * 8);
      root.position.y += ((u.state === 'land' ? -.12 : 0) - root.position.y) * Math.min(1, dt * 9);
      if (u.state === 'land' && u.stateT > .35) g.setState('idle');
      return;
    }
    if (u.state === 'inspect' || u.state === 'interact') {
      const target = u.state === 'inspect' ? -1.15 : -1.45;
      u.arms[1].rotation.x += (target - u.arms[1].rotation.x) * Math.min(1, dt * 7);
      u.arms[0].rotation.x += (-.25 - u.arms[0].rotation.x) * Math.min(1, dt * 7);
      u.head.rotation.x += (.34 - u.head.rotation.x) * Math.min(1, dt * 6);
      u.torso.rotation.x += (.12 - u.torso.rotation.x) * Math.min(1, dt * 6);
      u.legs[0].rotation.x *= .8; u.legs[1].rotation.x *= .8;
      scanGlow.scale.setScalar(1 + Math.sin(u.phase * 3) * .2);
      if (u.stateT > (u.state === 'inspect' ? 1.4 : .7)) g.setState('idle');
      return;
    }
    const run = u.state === 'run' ? 1 : 0;
    const amp = walk * (.5 + run * .3);
    u.legs[0].rotation.x = Math.sin(u.phase) * amp;
    u.legs[1].rotation.x = -Math.sin(u.phase) * amp;
    u.arms[0].rotation.x += (-Math.sin(u.phase) * amp * .8 - u.arms[0].rotation.x) * Math.min(1, dt * 9);
    u.arms[1].rotation.x += (Math.sin(u.phase) * amp * .8 - u.arms[1].rotation.x) * Math.min(1, dt * 9);
    u.torso.rotation.x += ((run ? .18 : .04) - u.torso.rotation.x) * Math.min(1, dt * 6);
    u.head.rotation.x += (0 - u.head.rotation.x) * Math.min(1, dt * 6);
    u.head.rotation.y = Math.sin(u.phase * .35) * .06;
    u.torso.scale.y = 1 + Math.sin(u.phase * 2) * .012;
    scanLight.intensity = 1.2 + Math.sin(u.phase * 2.2) * .25;
    scanGlow.scale.setScalar(1 + Math.sin(u.phase * 2.2) * .12);
  };
  return g;
}

/* ============================================================
   همراه شناور «نورین» — موجود کوچک بالدار با چهره و هویت مستقل.
   ============================================================ */
export function createCompanion() {
  const g = new THREE.Group();
  const shell = M(0xd8b46e, { roughness: .45, metalness: .3 });
  const inner = new THREE.MeshBasicMaterial({ color: 0xa8f6e6, transparent: true, opacity: .92 });
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xbff3e8, transparent: true,
    opacity: .42, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const body = mesh(g, new THREE.IcosahedronGeometry(.3, 1), shell, 0, 0, 0);
  body.scale.set(1, .92, .9);
  const core = mesh(g, new THREE.SphereGeometry(.17, 14, 12), inner, 0, 0, .16);
  // بالها
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * .2, .08, -.05); g.add(w);
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.quadraticCurveTo(s * .42, .28, s * .58, .02);
    sh.quadraticCurveTo(s * .38, -.16, 0, 0);
    const geo = new THREE.ShapeGeometry(sh, 12);
    const m = new THREE.Mesh(geo, wingMat); m.castShadow = false; w.add(m);
    wings.push(w);
  }
  // چشمان expressing
  for (const s of [-1, 1]) {
    mesh(g, new THREE.SphereGeometry(.07, 10, 8), M(0x18323a), s * .115, .06, .27);
    mesh(g, new THREE.SphereGeometry(.022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }),
      s * .1, .085, .325);
  }
  // آنتن و هاله
  cyl(g, .015, .02, .22, 6, shell, 0, .36, 0);
  const tip = mesh(g, new THREE.SphereGeometry(.055, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xaff6e8 }), 0, .49, 0);
  const halo = mesh(g, new THREE.TorusGeometry(.36, .018, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0xe8c37a, transparent: true, opacity: .55 }), 0, 0, 0);
  halo.rotation.x = Math.PI / 2;
  // پرتوی کوتاه جهت سرنخ
  const ray = mesh(g, new THREE.ConeGeometry(.05, 1, 8),
    new THREE.MeshBasicMaterial({ color: 0xa8f6e6, transparent: true, opacity: .5,
      blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0);
  ray.visible = false;
  const light = new THREE.PointLight(0x9ce8dc, 1.1, 5, 2); g.add(light);

  const u = { base: new THREE.Vector3(), target: new THREE.Vector3(), phase: 0,
    reactT: 0, pointT: 0, point: null, light, ray, core, halo, tip, wings, body };
  g.userData = u;
  g.react = (kind) => {
    u.reactT = kind === 'success' ? 1.6 : .9;
    light.color.setHex(kind === 'success' ? 0xffd94a : 0x9ce8dc);
  };
  g.pointTo = (pos) => {
    u.point = pos.clone ? pos.clone() : new THREE.Vector3(pos.x, pos.y || 1.2, pos.z);
    u.pointT = 2.4; ray.visible = true;
  };
  g.snapTo = (pos) => { u.base.copy(pos); g.position.copy(pos); };
  g.update = (dt, t, playerPos) => {
    u.phase += dt;
    const want = new THREE.Vector3(playerPos.x - 1.05, playerPos.y + 2.55, playerPos.z + .55);
    u.base.lerp(want, 1 - Math.pow(.02, dt));
    const hop = u.reactT > 0 ? Math.sin((1 - u.reactT / 1.6) * Math.PI * 3) * .22 : 0;
    g.position.copy(u.base);
    g.position.y += Math.sin(u.phase * 2.1) * .12 + hop;
    const flap = Math.sin(u.phase * (u.reactT > 0 ? 18 : 7));
    wings[0].rotation.z = -.25 - flap * .45;
    wings[1].rotation.z = .25 + flap * .45;
    core.scale.setScalar(1 + Math.sin(u.phase * 3) * .1 + (u.reactT > 0 ? .3 : 0));
    halo.rotation.z += dt * .8;
    tip.scale.setScalar(1 + Math.sin(u.phase * 6) * .25);
    if (u.reactT > 0) { u.reactT -= dt; light.intensity = 2.4; }
    else light.intensity = 1 + Math.sin(u.phase * 2) * .25;
    if (u.pointT > 0) {
      u.pointT -= dt;
      g.lookAt(u.point.x, g.position.y, u.point.z);
      const d = new THREE.Vector3().subVectors(u.point, g.position);
      const len = Math.max(.2, d.length());
      ray.position.copy(d).multiplyScalar(.5);
      ray.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      ray.scale.set(1, Math.min(len, 7), 1);
      ray.material.opacity = .25 + Math.sin(u.phase * 9) * .15;
      if (u.pointT <= 0) ray.visible = false;
    } else g.rotation.y += dt * .25;
  };
  return g;
}
