// راز معبد نور — هماهنگکنندهٔ بازی
import * as THREE from '../vendor/three/three.module.js';
import { Stage, Input, rng } from './engine.js';
import { createExplorer as createPlayer, createCompanion } from './characters.js';
import { Audio } from './audio.js';
import { UI, loadSave, persist, fa, DEFAULT_OBJECTIVES, LEVEL_INFO } from './ui.js';
import { level1, level2, level3 } from './levels.js';
import { level4, level5 } from './levels2.js';

const BUILDERS = [level1, level2, level3, level4, level5];

class Game {
  constructor() {
    this.save = loadSave();
    this.ui = new UI({
      start: () => this.start(), load: i => this.loadLevel(i), next: () => this.next(),
      replay: () => this.loadLevel(this.index), quit: () => this.quit(),
      pause: () => this.pause(), resume: () => this.resume(),
      interact: () => this.interact(), hint: () => this.showHint(),
      setting: (k, v) => this.setting(k, v),
      settings: () => this.save.settings, save: () => this.save, reset: () => this.reset()
    });
    this.stage = new Stage(document.getElementById('game-canvas'), this.save.settings.quality);
    this.input = new Input(document.getElementById('game-canvas'),
      document.getElementById('joy-zone'), document.getElementById('joy-knob'),
      this.save.settings.sens / 100);
    this.audio = new Audio(this.save.settings);
    this.player = createPlayer(); this.stage.scene.add(this.player);
    this.companion = createCompanion(); this.stage.scene.add(this.companion);
    this.companion.snapTo(new THREE.Vector3(-1, 2.6, 9.5));
    this.vel = new THREE.Vector3(); this.grounded = false;
    this.items = []; this.level = null; this.index = 0; this.state = 'loading';
    this.focus = new THREE.Mesh(new THREE.TorusGeometry(.62, .055, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: .8,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    this.focus.rotation.x = -Math.PI / 2; this.focus.visible = false;
    this.focus.userData.persistent = true; this.stage.scene.add(this.focus);
    this.ray = new THREE.Raycaster(); this.t = 0; this._stepT = 0;
    this.ctx = this.makeCtx();
    this.ui.menuProgress(this.save);
    this.ui.show('loading'); this.ui.load(35);
    // بافتcompletedها وvideoها محلیاند؛ پیشنمایش بلافاصله ساخته میشود
    requestAnimationFrame(() => {
      try { this.preview(); } catch (e) { console.error('preview', e); }
      this.ui.load(100);
      setTimeout(() => { this.state = 'menu'; this.ui.show('menu'); }, 220);
      this.loop();
    });
    window.addEventListener('resize', () => {
      const s = this.save.settings;
      this.stage.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,
        s.quality === 'high' ? 1.6 : 1.05));
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.pause();
    });
  }
  makeCtx() {
    const g = this;
    return {
      get player() { return g.player; },
      setEnv: cfg => g.stage.setEnv(cfg),
      setObjective: text => g.ui.objective(text),
      setProgress: (v, goal) => g.ui.progress(v, goal || (g.level ? g.level.goal : 3)),
      toast: (text, bad) => g.ui.toast(text, bad),
      play: name => g.audio.play(name),
      addItem: (id, name) => { if (!g.items.includes(id)) g.items.push(id); g.ui.inventory(g.items); },
      complete: () => g.complete(),
      celebrate: () => { if (g.player) g.player.celebrate(); if (g.companion) g.companion.react('success'); },
      hurt: pos => g.hurt(pos),
      ending: text => { g.endingText = text; g.ui.toast('معبد بیدار میشود…'); },
      victory: () => g.victory()
    };
  }
  disposeLevel() {
    if (!this.level) return;
    this.stage.scene.remove(this.level.root);
    this.level = null;
  }
  preview() {
    this.disposeLevel();
    this.level = BUILDERS[0](this.ctx);
    this.stage.scene.add(this.level.root);
    this.player.position.set(0, 0, 9);
    this.companion.snapTo(new THREE.Vector3(-1, 2.6, 9.55));
    this.stage.follow(this.player, { yaw: 0, pitch: .3 }, .6);
  }
  loadLevel(i) {
    i = Math.max(0, Math.min(4, i));
    this.audio.start(); this.audio.resume();
    this.disposeLevel();
    this.index = i;
    // پیشفرض فقط پیش از سازندهٔ مرحله — پس از آن هدف واقعی دستنخورده میماند
    this.ui.objective(DEFAULT_OBJECTIVES[i]);
    this.ui.levelChip(i, LEVEL_INFO[i].name);
    this.ui.progress(0, 5);
    this.level = BUILDERS[i](this.ctx);
    this.stage.scene.add(this.level.root);
    this.player.position.copy(this.level.spawn);
    this.companion.snapTo(new THREE.Vector3(this.level.spawn.x - 1, this.level.spawn.y + 2.6,
      this.level.spawn.z + .55));
    this.player.rotation.y = 0; this.vel.set(0, 0, 0); this.grounded = false;
    this.items = []; this.ui.inventory([]);
    this.input.reset(); this.input.enabled = true;
    this.input.yaw = 0; this.input.pitch = .34;
    if (!this.ui.objectiveText() || this.ui.objectiveText() === '—')
      this.ui.objective(DEFAULT_OBJECTIVES[i]);
    this.ui.progress(0, this.level.goal);
    this.ui.banner(this.level.name, fa(i + 1));
    this.ui.hideModal(); this.ui.show('none'); this.ui.hud(true);
    this.focus.visible = false;
    this.state = 'playing';
  }
  showHint() {
    if (this.state !== 'playing' || !this.level) return;
    const hints = this.level.hints || DEFAULT_OBJECTIVES;
    const p = this.level.progress || 0;
    const msg = hints[Math.min(hints.length - 1, p)] || hints[0];
    this.ui.toast(msg);
    this.audio.play('pick');
    this.player.setState('inspect');
    if (this.companion) {
      const a = this.nearest();
      this.companion.react('hint');
      this.companion.pointTo(a ? a.pos : new THREE.Vector3(0, 1.5, 0));
    }
  }
  start() {
    this.audio.start(); this.audio.resume();
    let i = Math.min(this.save.unlocked, 4);
    this.loadLevel(i);
  }
  complete() {
    if (this.state !== 'playing') return;
    if (!this.save.completed.includes(this.index)) this.save.completed.push(this.index);
    this.save.unlocked = Math.max(this.save.unlocked, Math.min(4, this.index + 1));
    persist(this.save); this.ui.menuProgress(this.save);
    this.audio.play('victory');
    this.state = 'complete'; this.ui.hud(false);
    this.input.enabled = false; this.input.reset();
    if (this.companion) this.companion.react('success');
    this.ui.complete(this.index, this.index === 4);
  }
  next() { if (this.index < 4) this.loadLevel(this.index + 1); else this.quit(); }
  quit() {
    this.state = 'menu'; this.ui.hud(false); this.ui.hideModal();
    this.input.enabled = false; this.input.reset();
    this.ui.menuProgress(this.save);
    this.disposeLevel(); this.preview();
    this.ui.show('menu');
  }
  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused'; this.ui.pauseLevel(this.level.name);
    this.input.enabled = false; this.input.reset();
    this.ui.show('pause'); this.ui.hud(false);
  }
  resume() {
    if (this.state !== 'paused') return;
    this.ui.hideModal(); this.ui.hud(true); this.state = 'playing';
    this.input.reset(); this.input.enabled = true;
  }
  hurt(pos) {
    if (this._hurtCool && this.t - this._hurtCool < 1.2) return;
    this._hurtCool = this.t;
    this.player.position.copy(pos); this.vel.set(0, 0, 0);
    this.grounded = false; this.ui.toast('بازگشت به نقطهٔ امن', true);
    this.audio.play('hurt');
  }
  victory() {
    if (this.state !== 'playing') return;
    if (!this.save.completed.includes(4)) this.save.completed.push(4);
    this.save.unlocked = 4; persist(this.save); this.ui.menuProgress(this.save);
    this.state = 'victory'; this.ui.hud(false);
    this.input.enabled = false; this.input.reset();
    if (this.companion) this.companion.react('success');
    this.ui.victory(this.endingText || 'نور معبد بازگشت.');
  }
  setting(k, v) {
    this.save.settings[k] = v; persist(this.save);
    if (k === 'music' || k === 'sfx') { this.audio.start(); this.audio.apply(); }
    if (k === 'sens') this.input.sens = v / 100;
    if (k === 'quality') {
      this.stage.quality = v;
      this.stage.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,
        v === 'high' ? 1.6 : 1.05));
      this.stage.renderer.shadowMap.enabled = v !== 'low';
    }
  }
  reset() {
    this.save = { unlocked: 0, completed: [], settings: this.save.settings };
    persist(this.save); this.ui.menuProgress(this.save); this.quit();
  }
  interact() {
    const a = this.nearest();
    if (a) { this.player.setState('interact'); a.fn(); this.input.tap = null; }
  }
  nearest() {
    if (!this.level) return null;
    const p = this.player.position; let best = null, bd = Infinity;
    for (const a of this.level.interactables) {
      if (!a.enabled) continue;
      const dx = a.pos.x - p.x, dz = a.pos.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d <= a.radius && d < bd && Math.abs(a.pos.y - p.y) < 3.4) { bd = d; best = a; }
    }
    return best;
  }
  physics(dt) {
    const ax = this.input.axis();
    const y = this.input.yaw;
    const fx = -Math.sin(y), fz = -Math.cos(y);
    const rx = -fz, rz = fx;
    let wx = rx * ax.x + fx * ax.y, wz = rz * ax.x + fz * ax.y;
    const len = Math.hypot(wx, wz);
    const speed = 4.7;
    if (len > .02) {
      wx = wx / len * speed; wz = wz / len * speed;
      const targetRot = Math.atan2(wx, wz);
      let diff = targetRot - this.player.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.player.rotation.y += diff * Math.min(1, dt * 9);
    }
    const k = 1 - Math.pow(.0008, dt);
    this.vel.x += (wx - this.vel.x) * k;
    this.vel.z += (wz - this.vel.z) * k;
    this.player.position.x += this.vel.x * dt;
    this.player.position.z += this.vel.z * dt;

    // برخورد با دیوارها
    const R = .46, p = this.player.position;
    for (const w of this.level.walls) {
      if (p.y > w.y1 || p.y + 2.4 < w.y0) continue;
      const x0 = w.x0 - R, x1 = w.x1 + R, z0 = w.z0 - R, z1 = w.z1 + R;
      if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) {
        const dl = p.x - x0, dr = x1 - p.x, db = p.z - z0, df = z1 - p.z;
        const m = Math.min(dl, dr, db, df);
        if (m === dl) p.x = x0; else if (m === dr) p.x = x1;
        else if (m === db) p.z = z0; else p.z = z1;
      }
    }
    // کف و سکوها
    let support = -Infinity, carry = null;
    for (const r of this.level.regions) {
      if (p.x >= r.x0 - .2 && p.x <= r.x1 + .2 && p.z >= r.z0 - .2 && p.z <= r.z1 + .2) {
        if (r.y <= p.y + .55 && r.y > support) { support = r.y; carry = r; }
      }
    }
    if (support > -Infinity && p.y <= support + .12 && this.vel.y <= 0) {
      p.y = support; this.vel.y = 0; this.grounded = true;
      if (carry && carry.dx) { p.x += carry.dx; p.z += carry.dz; }
    } else {
      this.grounded = false; this.vel.y -= 19 * dt;
      p.y += this.vel.y * dt;
    }
    if (p.y < -12) this.hurt(this.level.spawn);
    const spd = Math.hypot(this.vel.x, this.vel.z);
    if (this.player.userData.state === 'idle' || this.player.userData.state === 'walk' ||
        this.player.userData.state === 'run')
      this.player.setState(spd > 3.6 ? 'run' : spd > .35 ? 'walk' : 'idle');
    this.player.animate(dt, spd);
    this._stepT += dt;
    if (this.grounded && Math.hypot(this.vel.x, this.vel.z) > 2 && this._stepT > .42) {
      this._stepT = 0; this.audio.play('step');
    }
  }
  handleTap() {
    const tap = this.input.takeTap();
    if (!tap || !this.level) return;
    const ndc = new THREE.Vector2(
      (tap.x / window.innerWidth) * 2 - 1,
      -(tap.y / window.innerHeight) * 2 + 1);
    this.ray.setFromCamera(ndc, this.stage.camera);
    const hits = this.ray.intersectObjects(this.stage.scene.children, true);
    for (const hit of hits) {
      let o = hit.object;
      while (o) {
        const a = this.level.interactables.find(x => x.target === o);
        if (a && a.enabled) {
          const dx = a.pos.x - this.player.position.x, dz = a.pos.z - this.player.position.z;
          if (Math.hypot(dx, dz) <= a.radius + .8) { a.fn(); return; }
        }
        o = o.parent;
      }
      // سایر اجسام را نیز بررسی میکنیم تا گزینهٔ قابلتعامل بعدی از دست نرود
    }
  }
  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(.05, this._clockDelta());
    this.t += dt;
    if (this.state === 'playing' && this.level) {
      this.physics(dt);
      try { if (this.level.update) this.level.update(dt, this.t); }
      catch (e) { console.error('level update', e); }
      this.handleTap();
      const a = this.nearest();
      this.ui.prompt(a ? a.label : null);
      if (a && a.target) {
        this.focus.visible = true;
        this.focus.position.set(a.pos.x, Math.max(.3, a.pos.y + .45), a.pos.z);
        this.focus.rotation.z += dt * 1.6;
        this.focus.material.opacity = .5 + Math.sin(this.t * 5) * .25;
      } else this.focus.visible = false;
      this.stage.follow(this.player, this.input, dt);
    } else if (this.state === 'menu' && this.level) {
      this.input.yaw += dt * .08;
      this.stage.follow(this.player, this.input, dt, 10);
    }
    this.companion.update(dt, this.t, this.player.position);
    this.stage.render();
  }
  _clockDelta() {
    const now = performance.now();
    const d = this._last ? (now - this._last) / 1000 : .016;
    this._last = now; return d;
  }
}

const game = new Game();
window.__GAME__ = game;
window.__GAME_READY__ = true;
