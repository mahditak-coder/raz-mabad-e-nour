// راز معبد نور — موتور سهبعدی مشترک (Three.js محلی، بدون وابستگی آنلاین)
import * as THREE from '../vendor/three/three.module.js';
export { THREE };

/* -------------------- ابزارهای تصادفی و بافت -------------------- */
export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const _texCache = new Map();
export function texture(kind, seed = 1, size = 256) {
  const key = kind + ':' + seed + ':' + size;
  if (_texCache.has(key)) return _texCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), r = rng(seed * 7919 + 13);
  const fill = (col) => { g.fillStyle = col; g.fillRect(0, 0, size, size); };
  const speck = (n, colors, max) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = colors[(r() * colors.length) | 0];
      const s = 1 + r() * max, x = r() * size, y = r() * size;
      g.globalAlpha = 0.25 + r() * 0.5; g.fillRect(x, y, s, s);
    }
    g.globalAlpha = 1;
  };
  if (kind === 'stone' || kind === 'sand') {
    fill(kind === 'stone' ? '#4b4438' : '#6b5a3b');
    const rows = kind === 'stone' ? 5 : 8;
    for (let y = 0; y < rows; y++) {
      const h = size / rows, off = (y % 2) * h * 0.5;
      for (let x = -h; x < size; x += h * 1.8) {
        const v = 0.78 + r() * 0.35;
        const col = kind === 'stone'
          ? `rgb(${(78 * v) | 0},${(71 * v) | 0},${(58 * v) | 0})`
          : `rgb(${(112 * v) | 0},${(95 * v) | 0},${(64 * v) | 0})`;
        g.fillStyle = col; g.fillRect(x + off + 2, y * h + 2, h * 1.8 - 4, h - 4);
        g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
        g.strokeRect(x + off + 2, y * h + 2, h * 1.8 - 4, h - 4);
      }
    }
    speck(kind === 'stone' ? 900 : 1300,
      ['#2a251d', '#8d8268', '#b3a485', '#393227'], 3);
    if (kind === 'sand') {
      g.strokeStyle = 'rgba(255,236,190,.09)'; g.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        g.beginPath();
        for (let x = 0; x <= size; x += 8) g.lineTo(x, i * 16 + Math.sin(x * .05 + i) * 4);
        g.stroke();
      }
    }
  } else if (kind === 'glyph') {
    fill('#171510');
    g.strokeStyle = '#c8a35e'; g.lineWidth = 3; g.globalAlpha = .85;
    for (let i = 0; i < 22; i++) {
      const x = 12 + (i % 5) * 48, y = 12 + ((i / 5) | 0) * 52;
      g.beginPath();
      const t = (r() * 4) | 0;
      if (t === 0) { g.arc(x + 14, y + 16, 12, 0, Math.PI * 2); }
      else if (t === 1) { g.moveTo(x, y + 30); g.lineTo(x + 14, y + 2); g.lineTo(x + 28, y + 30); g.closePath(); }
      else if (t === 2) { g.rect(x + 2, y + 4, 24, 26); }
      else { g.moveTo(x + 2, y + 26); g.lineTo(x + 26, y + 26); g.moveTo(x + 14, y + 4); g.lineTo(x + 14, y + 30); }
      g.stroke();
    }
    g.globalAlpha = 1;
  } else if (kind === 'metal') {
    fill('#7a6134');
    speck(1200, ['#c8a45e', '#3d3019', '#e0c283', '#6b532b'], 2);
    g.strokeStyle = 'rgba(255,235,180,.12)';
    for (let i = 0; i < size; i += 6) { g.beginPath(); g.moveTo(0, i); g.lineTo(size, i + 3); g.stroke(); }
  } else if (kind === 'crystal') {
    fill('#0d2b33');
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = `rgba(140,235,225,${.05 + r() * .25})`; g.lineWidth = 1 + r() * 2;
      g.beginPath(); const x = r() * size, y = r() * size;
      g.moveTo(x, y); g.lineTo(x + (r() - .5) * 60, y + (r() - .5) * 60); g.stroke();
    }
  } else if (kind === 'spark') {
    g.clearRect(0, 0, size, size);
    const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(.25, 'rgba(255,236,190,.75)');
    gr.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (kind !== 'spark') t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  _texCache.set(key, t);
  return t;
}
export function mat(kind, opts = {}) {
  const o = Object.assign({}, opts);
  const s = (o.seed || 1), rep = o.repeat || 2;
  const tx = texture(kind, s); const t = tx.clone(); t.needsUpdate = true;
  t.repeat.set(rep, rep);
  const base = { map: t, roughness: .92, metalness: .04 };
  if (kind === 'metal') Object.assign(base, { roughness: .42, metalness: .72 });
  if (kind === 'crystal') Object.assign(base, { roughness: .22, metalness: .35,
    emissive: new THREE.Color(o.emissive || 0x0a3d44), emissiveIntensity: .55 });
  if (kind === 'glyph') Object.assign(base, { roughness: .8, metalness: .1,
    emissive: new THREE.Color(o.emissive || 0x4a3511), emissiveIntensity: .3 });
  Object.assign(base, o.mat || {});
  return new THREE.MeshStandardMaterial(base);
}

/* -------------------- هندسههای قابلاستفاده -------------------- */
export function mesh(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
}
export function box(parent, w, h, d, material, x, y, z) {
  return mesh(parent, new THREE.BoxGeometry(w, h, d), material, x, y, z);
}
export function cyl(parent, rt, rb, h, seg, material, x, y, z) {
  return mesh(parent, new THREE.CylinderGeometry(rt, rb, h, seg || 16), material, x, y, z);
}
export function column(parent, x, z, h, style = 'sand', seed = 1) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const body = style === 'dark' ? mat('stone', { seed, mat: { color: 0x6c6a75 } })
                                : mat(style, { seed, repeat: 1 });
  box(g, 1.5, .45, 1.5, body, 0, .22, 0);
  box(g, 1.25, .25, 1.25, body, 0, .57, 0);
  const shaft = cyl(g, .48, .56, h - 1.5, 14, body, 0, .7 + (h - 1.5) / 2, 0);
  shaft.geometry.computeVertexNormals();
  box(g, 1.35, .3, 1.35, body, 0, h - .45, 0);
  box(g, 1.6, .35, 1.6, body, 0, h - .12, 0);
  const gold = mat('metal', { seed: seed + 3, repeat: 1 });
  for (let i = 0; i < 3; i++) {
    const ring = mesh(g, new THREE.TorusGeometry(.52, .05, 6, 18), gold, 0, 1 + i * (h - 2.2) / 3, 0);
    ring.rotation.x = Math.PI / 2;
  }
  return g;
}
export function brazier(parent, x, z, opts = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const bronze = mat('metal', { seed: 5, mat: { color: 0xb08a4e }, repeat: 1 });
  cyl(g, .16, .24, 1.25, 10, bronze, 0, .65, 0);
  cyl(g, .62, .28, .42, 12, bronze, 0, 1.42, 0);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(.34, 12, 10),
    new THREE.MeshBasicMaterial({ color: opts.color || 0xffb14d, transparent: true, opacity: .92 }));
  glow.position.y = 1.72; glow.scale.y = 1.5; g.add(glow);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(.26, .9, 9),
    new THREE.MeshBasicMaterial({ color: opts.core || 0xfff0c0, transparent: true, opacity: .85 }));
  flame.position.y = 2.05; g.add(flame);
  const light = new THREE.PointLight(opts.color || 0xffa03c, opts.intensity || 2.4, 14, 2);
  light.position.y = 2; g.add(light);
  g.userData = { glow, flame, light, on: false };
  g.setFire = (on) => {
    g.userData.on = on;
    glow.visible = flame.visible = on; light.intensity = on ? (opts.intensity || 2.4) : 0;
  };
  g.setFire(!!opts.lit);
  return g;
}
export function pedestal(parent, x, z, glyph = true) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const stoneM = mat('stone', { seed: 8, repeat: 1 });
  box(g, 1.6, .35, 1.6, stoneM, 0, .18, 0);
  box(g, 1.15, 1.15, 1.15, stoneM, 0, .92, 0);
  box(g, 1.5, .28, 1.5, stoneM, 0, 1.62, 0);
  if (glyph) {
    const gm = mat('glyph', { seed: 3, repeat: 1,
      mat: { emissive: new THREE.Color(0x6b4a12), emissiveIntensity: .6 } });
    const face = mesh(g, new THREE.PlaneGeometry(.95, .95), gm, 0, .95, .581);
    face.receiveShadow = false;
  }
  return g;
}
export function crystal(parent, x, y, z, color = 0x79d5c8, scale = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  const m = new THREE.MeshStandardMaterial({ color, emissive: new THREE.Color(color),
    emissiveIntensity: 1.6, roughness: .12, metalness: .25, transparent: true, opacity: .92 });
  const core = mesh(g, new THREE.OctahedronGeometry(.55 * scale, 0), m, 0, 0, 0);
  core.castShadow = false;
  const halo = new THREE.Mesh(new THREE.SphereGeometry(.8 * scale, 12, 10),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .13,
      blending: THREE.AdditiveBlending, depthWrite: false }));
  g.add(halo);
  g.userData = { core, halo, base: y };
  g.spin = (t, pulse = 1) => {
    core.rotation.y = t * .7; core.rotation.z = Math.sin(t * .5) * .18;
    halo.scale.setScalar(1 + Math.sin(t * 2.2) * .08 * pulse);
    g.position.y = y + Math.sin(t * 1.3) * .12 * scale;
  };
  return g;
}
export function mirror(parent, x, z, opts = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
  const gold = mat('metal', { seed: 11, repeat: 1 });
  box(g, .55, 2.8, .55, mat('stone', { seed: 9, repeat: 1 }), 0, 1.4, 0);
  const frame = new THREE.Group(); frame.position.y = 2.5; g.add(frame);
  box(frame, .18, 2.5, 2.1, gold, 0, 0, 0);
  const face = mesh(frame, new THREE.PlaneGeometry(1.86, 2.3),
    new THREE.MeshStandardMaterial({ color: 0xd8eaee, metalness: 1, roughness: .045,
      emissive: 0x12353c, emissiveIntensity: .15, side: THREE.DoubleSide }), .1, 0, 0);
  face.rotation.y = Math.PI / 2; face.castShadow = false;
  g.userData = { frame, face, angle: opts.angle || 0 };
  g.setAngle = (a) => { g.userData.angle = a; frame.rotation.y = a; };
  g.setAngle(g.userData.angle);
  return g;
}
export function beamMesh(parent) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1, 8),
    new THREE.MeshBasicMaterial({ color: 0xbff9f0, transparent: true, opacity: .8,
      blending: THREE.AdditiveBlending, depthWrite: false }));
  m.visible = false; parent.add(m);
  return m;
}
export function setBeam(m, a, b, on, color = 0xbff9f0) {
  if (!on) { m.visible = false; return; }
  m.visible = true; m.material.color.setHex(color);
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  m.position.copy(a).addScaledVector(d, .5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.scale.set(1, len, 1);
}
export function dust(parent, count, area, color = 0xffdca0, size = .14) {
  const pos = new Float32Array(count * 3), vel = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - .5) * area.x + area.cx;
    pos[i * 3 + 1] = Math.random() * area.y;
    pos[i * 3 + 2] = (Math.random() - .5) * area.z + area.cz;
    vel[i * 3] = (Math.random() - .5) * .12;
    vel[i * 3 + 1] = .08 + Math.random() * .22;
    vel[i * 3 + 2] = (Math.random() - .5) * .12;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size,
    map: texture('spark'), transparent: true, opacity: .55,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  parent.add(pts);
  pts.update = (dt) => {
    const p = geo.attributes.position.array;
    for (let i = 0; i < count; i++) {
      p[i * 3] += vel[i * 3] * dt; p[i * 3 + 1] += vel[i * 3 + 1] * dt;
      p[i * 3 + 2] += vel[i * 3 + 2] * dt;
      if (p[i * 3 + 1] > area.y) p[i * 3 + 1] = 0;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}
export function water(parent, w, d, color = 0x0c4a58) {
  const geo = new THREE.PlaneGeometry(w, d, 32, 32);
  const m = new THREE.ShaderMaterial({
    transparent: true, uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: `uniform float uTime; varying float vH; varying vec2 vUv;
      void main(){ vUv=uv; vec3 p=position;
        float h=sin(p.x*.55+uTime*1.1)*.09 + cos(p.y*.7+uTime*.8)*.07;
        p.z+=h; vH=h; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0); }`,
    fragmentShader: `uniform float uTime; uniform vec3 uColor; varying float vH; varying vec2 vUv;
      void main(){ float sh=smoothstep(.02,.16,vH);
        vec3 c=mix(uColor*.35,uColor,sh);
        float glint=pow(max(0.0,sin(vUv.x*38.0+uTime*2.0)*sin(vUv.y*26.0-uTime*1.6)),14.0);
        c+=vec3(.55,.85,.8)*glint*.7;
        gl_FragColor=vec4(c,.82); }`
  });
  const msh = new THREE.Mesh(geo, m); msh.rotation.x = -Math.PI / 2;
  msh.receiveShadow = false; parent.add(msh);
  msh.update = (t) => { m.uniforms.uTime.value = t; };
  return msh;
}

/* -------------------- وروردی لمسی -------------------- */
export class Input {
  constructor(canvas, joyZone, joyKnob, sensitivity) {
    this.canvas = canvas; this.zone = joyZone; this.knob = joyKnob;
    this.sens = sensitivity || 1; this.enabled = true;
    this.move = { x: 0, y: 0 }; this.yaw = 0; this.pitch = .34;
    this.tap = null; this.keys = {}; this.joyId = null; this.camId = null;
    this._down = null;
    this.actions = { jump: false, interact: false, inspect: false, scan: false };
    this.invertY = false; this.speedScale = 1; this.joyMode = 'fixed';
    const stage = (el, handler) => {
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); handler('down', e); }, { passive: false });
      el.addEventListener('pointermove', (e) => { e.preventDefault(); handler('move', e); }, { passive: false });
      const up = (e) => { e.preventDefault(); handler('up', e); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    };
    // جویاستیک: دایرهٔ واقعی، دسته داخل پایه، مستقل از دوربین
    const joyMove = (e) => {
      const r = joyZone.getBoundingClientRect();
      const base = joyZone.querySelector('.joy-base') || joyZone;
      const br = base.getBoundingClientRect();
      const max = Math.max(8, br.width / 2 - (this.knob.offsetWidth || br.width * .38) / 2 - 1);
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy);
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      this.move.x = dx / max; this.move.y = -dy / max;
      this.knob.style.transform = `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px))`;
    };
    this._releaseJoy = () => {
      this.resetJoy(); this.joyId = null;
      if (this.joyMode === 'floating') {
        this.zone.style.position = ''; this.zone.style.left = '';
        this.zone.style.top = ''; this.zone.style.zIndex = '';
      }
    };
    stage(joyZone, (t, e) => {
      if (!this.enabled) return;
      if (t === 'down' && this.joyId === null) this.joyId = e.pointerId;
      if (e.pointerId !== this.joyId) return;
      if (t === 'up') { this._releaseJoy(); return; }
      joyMove(e);
    });
    // دوربین فقط از ناحیهٔ آزاد سمت راست صفحه؛ لمس دکمهها به Canvas نمیرسد
    stage(canvas, (t, e) => {
      if (!this.enabled) return;
      if (t === 'down' && this.joyMode === 'floating' && this.joyId === null &&
          e.clientX < window.innerWidth * .45) {
        this.joyId = e.pointerId;
        const r = joyZone.getBoundingClientRect();
        this.zone.style.position = 'fixed';
        this.zone.style.left = (e.clientX - r.width / 2) + 'px';
        this.zone.style.top = (e.clientY - r.height / 2) + 'px';
        this.zone.style.zIndex = '5';
        joyMove(e); return;
      }
      if (e.pointerId === this.joyId && this.joyMode === 'floating') {
        if (t === 'move') joyMove(e);
        if (t === 'up') this._releaseJoy();
        return;
      }
      if (t === 'down' && this.camId === null && this._down === null) {
        this._down = { id: e.pointerId, x: e.clientX, y: e.clientY,
          t: performance.now(), dx: 0, dy: 0,
          cam: e.clientX >= window.innerWidth * .45 };
        if (this._down.cam) this.camId = e.pointerId;
        return;
      }
      if (!this._down || e.pointerId !== this._down.id) return;
      if (t === 'move') {
        const dx = e.clientX - this._down.x, dy = e.clientY - this._down.y;
        this._down.dx += Math.abs(dx); this._down.dy += Math.abs(dy);
        if (this.camId === e.pointerId) {
          this.yaw -= dx * .005 * this.sens;
          this.pitch = THREE.MathUtils.clamp(this.pitch + dy * .003 * this.sens * (this.invertY ? -1 : 1), .08, 1.05);
        }
        this._down.x = e.clientX; this._down.y = e.clientY;
      } else if (t === 'up') {
        if (this._down.dx + this._down.dy < 9 &&
            performance.now() - this._down.t < 320) this.tap = { x: e.clientX, y: e.clientY };
        this.camId = null; this._down = null;
      }
    });
    window.addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (e.code === 'Space') this.actions.jump = true;
      if (e.code === 'KeyE') this.actions.interact = true;
      if (e.code === 'KeyF') this.actions.inspect = true;
      if (e.code === 'KeyR') this.actions.scan = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', e => { this.keys[e.code] = false; });
  }
  resetJoy() {
    this.move.x = this.move.y = 0;
    this.knob.style.transform = 'translate(-50%,-50%)';
  }
  setJoyMode(mode) {
    this.joyMode = mode;
    if (mode !== 'floating' && this.zone) {
      this.zone.style.position = ''; this.zone.style.left = '';
      this.zone.style.top = ''; this.zone.style.zIndex = '';
    }
    this._releaseJoy();
  }
  reset() {
    this.resetJoy(); this.joyId = null; this.camId = null;
    this._down = null; this.tap = null; this.keys = {};
    for (const k in this.actions) this.actions[k] = false;
  }
  trigger(name) { if (this.enabled && name in this.actions) this.actions[name] = true; }
  take(name) { const v = this.actions[name]; this.actions[name] = false; return v; }
  setControlStyle(size, opacity) {
    document.documentElement.style.setProperty('--ctrl-scale', String(size / 100));
    document.documentElement.style.setProperty('--ctrl-alpha', String(opacity / 100));
  }
  axis() {
    if (!this.enabled) return { x: 0, y: 0 };
    let x = this.move.x, y = this.move.y;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) x += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) y += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) y -= 1;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }
  takeTap() { const t = this.tap; this.tap = null; return t; }
}

/* -------------------- محیط و نور -------------------- */
export class Stage {
  constructor(canvas, quality) {
    this.quality = quality || 'high';
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality === 'high' ? 1.6 : 1.05);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: this.quality !== 'low',
      powerPreference: 'high-performance', stencil: false });
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = this.quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, 1, .1, 260);
    this.ambient = new THREE.AmbientLight(0x8ea6b5, .6); this.scene.add(this.ambient);
    this.hemi = new THREE.HemisphereLight(0xbcd6e2, 0x3a2c1c, .75); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffe0ac, 2.2);
    this.sun.position.set(12, 24, 8); this.sun.castShadow = true;
    const sm = this.quality === 'high' ? 2048 : 1024;
    this.sun.shadow.mapSize.set(sm, sm);
    const c = this.sun.shadow.camera;
    c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 1; c.far = 90;
    this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .03;
    this.scene.add(this.sun); this.scene.add(this.sun.target);
    this.camRay = new THREE.Raycaster();
    this.sky = null; this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  setEnv(cfg) {
    const bg = new THREE.Color(cfg.bg || 0x070b11);
    this.scene.background = bg;
    this.scene.fog = new THREE.FogExp2(cfg.fog || cfg.bg || 0x070b11, cfg.density || .014);
    this.ambient.intensity = cfg.ambient ?? .55;
    this.ambient.color.setHex(cfg.ambientColor || 0x8ea6b5);
    this.hemi.color.setHex(cfg.skyColor || 0xbcd6e2);
    this.hemi.groundColor.setHex(cfg.groundColor || 0x3a2c1c);
    this.hemi.intensity = cfg.hemi ?? .7;
    this.sun.color.setHex(cfg.sun || 0xffe0ac);
    this.sun.intensity = cfg.sunPower ?? 2.1;
    this.sun.position.set(cfg.sunPos?.[0] || 12, cfg.sunPos?.[1] || 24, cfg.sunPos?.[2] || 8);
    if (cfg.sky) {
      if (!this.sky) {
        this.sky = new THREE.Mesh(new THREE.SphereGeometry(180, 24, 16),
          new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
            uniforms: { top: { value: new THREE.Color(0x101a2a) }, bottom: { value: new THREE.Color(0x2a2b33) } },
            vertexShader: `varying vec3 vP; void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
            fragmentShader: `uniform vec3 top; uniform vec3 bottom; varying vec3 vP;
              void main(){float h=clamp(vP.y/180.0*.5+.5,0.0,1.0);gl_FragColor=vec4(mix(bottom,top,h),1.0);}` }));
        this.scene.add(this.sky);
      }
      this.sky.visible = true;
      this.sky.material.uniforms.top.value.setHex(cfg.sky[0]);
      this.sky.material.uniforms.bottom.value.setHex(cfg.sky[1]);
    } else if (this.sky) this.sky.visible = false;
  }
  clearLevel(root) {
    if (root) this.scene.remove(root);
    // نورهای اضافی و اشیای موقت هم پاک میشوند
    for (const o of [...this.scene.children]) {
      if (o.userData && o.userData.temp) this.scene.remove(o);
    }
  }
  follow(target, input, dt, dist = 8.4, collider = null) {
    const y = input.yaw, p = input.pitch;
    const ox = Math.sin(y) * Math.cos(p) * dist;
    const oz = Math.cos(y) * Math.cos(p) * dist;
    const oy = Math.sin(p) * dist + 1.6;
    const want = new THREE.Vector3(target.position.x + ox, target.position.y + oy, target.position.z + oz);
    if (collider) {
      const origin = new THREE.Vector3(target.position.x, target.position.y + 1.6, target.position.z);
      const dir = want.clone().sub(origin); const len = dir.length(); dir.normalize();
      this.camRay.set(origin, dir); this.camRay.far = len;
      const hits = this.camRay.intersectObjects(collider.children, true);
      if (hits.length && hits[0].distance > .6)
        want.copy(origin).addScaledVector(dir, Math.max(1.4, hits[0].distance - .4));
    }
    this.camera.position.lerp(want, 1 - Math.pow(.0015, dt));
    this.camera.lookAt(target.position.x, target.position.y + 1.55, target.position.z);
    this.sun.target.position.copy(target.position);
    this.sun.target.updateMatrixWorld();
  }
  render() { this.renderer.render(this.scene, this.camera); }
}
