// راز معبد نور 1.0.2 — کاوش هوشمندانه در شهر گمشدهٔ آریانا
import * as THREE from '../vendor/three/three.module.js';
import { Stage, Input } from './engine.js';
import { createExplorer as createPlayer, createCompanion } from './characters.js';
import { Audio } from './audio.js';
import { UI, loadSave, persist, fa } from './ui.js';
import { CHAPTERS, FINAL_TRUTH } from './story.js';
import { level1, level2, level3 } from './levels.js';
import { level4, level5 } from './levels2.js';

const BUILDERS = [level1, level2, level3, level4, level5];

class Game {
  constructor() {
    this.save = loadSave();
    this.hintStep = [0, 0, 0, 0, 0];
    this.endingText = '';
    this.ui = new UI({
      continue: () => this.continueGame(), newGame: () => this.newGame(),
      introGo: () => this.introGo(), load: i => this.loadLevel(i),
      next: () => this.next(), replay: () => this.loadLevel(this.index),
      quit: () => this.quit(), pause: () => this.pause(), resume: () => this.resume(),
      interact: () => this.interact(), inspect: () => this.inspect(), jump: () => this.jump(),
      scan: () => this.scan(), hint: () => this.hint(), journal: () => this.openJournal(),
      setting: (k, v) => this.setting(k, v), settings: () => this.save.settings,
      save: () => this.save, reset: () => this.reset()
    });
    this.applySettings();
    this.stage = new Stage(document.getElementById('game-canvas'), this.save.settings.quality);
    this.input = new Input(document.getElementById('game-canvas'),
      document.getElementById('joy-zone'), document.getElementById('joy-knob'),
      this.save.settings.sens / 100);
    this.input.invertY = !!this.save.settings.invertY;
    this.input.speedScale = this.save.settings.speed / 100;
    this.audio = new Audio(this.save.settings);
    this.player = createPlayer(); this.stage.scene.add(this.player);
    this.companion = createCompanion(); this.stage.scene.add(this.companion);
    this.companion.snapTo(new THREE.Vector3(-1, 2.6, 13));
    this.vel = new THREE.Vector3(); this.grounded = true; this.wasGrounded = true;
    this.items = []; this.level = null; this.index = 0; this.state = 'loading';
    this.focus = new THREE.Mesh(new THREE.TorusGeometry(.6, .05, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: .8,
        blending: THREE.AdditiveBlending, depthWrite: false }));
    this.focus.rotation.x = -Math.PI / 2; this.focus.visible = false;
    this.focus.userData.persistent = true; this.stage.scene.add(this.focus);
    this.ray = new THREE.Raycaster(); this.t = 0; this._stepT = 0;
    this.ctx = this.makeCtx();
    this.ui.menuProgress(this.save);
    this.ui.show('loading'); this.ui.load(30);
    requestAnimationFrame(() => {
      try { this.preview(); } catch (e) { console.error('preview', e); }
      this.ui.load(100);
      setTimeout(() => { this.state = 'menu'; this.ui.show('menu'); }, 200);
      this.loop();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.pause();
    });
  }
  applySettings() {
    const s = this.save.settings;
    if (this.input) {
      this.input.sens = s.sens / 100; this.input.invertY = !!s.invertY;
      this.input.speedScale = s.speed / 100;
      this.input.setControlStyle(s.ctrlSize, s.ctrlAlpha);
      this.input.setJoyMode(s.joystick || 'fixed');
    }
    document.documentElement.style.setProperty('--ctrl-scale', String(s.ctrlSize / 100));
    document.documentElement.style.setProperty('--ctrl-alpha', String(s.ctrlAlpha / 100));
    document.documentElement.style.setProperty('--ctrl-offset', String(s.ctrlOffset || 0) + 'px');
  }
  makeCtx() {
    const g = this;
    return {
      get player() { return g.player; },
      get companion() { return g.companion; },
      save: () => g.save,
      setEnv: cfg => g.stage.setEnv(cfg),
      setObjective: text => g.ui.objective(text),
      setProgress: (v, goal) => g.ui.progress(v, goal || (g.level ? g.level.goal : 5)),
      toast: (text, bad) => g.ui.toast(text, bad),
      play: name => g.audio.play(name),
      addItem: id => { if (!g.items.includes(id)) g.items.push(id); g.ui.inventory(g.items); },
      addClue: id => g.addClue(id),
      openJournal: () => g.openJournal(),
      celebrate: () => { g.player.celebrate(); g.companion.react('success'); },
      complete: () => g.complete(),
      hurt: pos => g.hurt(pos),
      ending: text => { g.endingText = text || FINAL_TRUTH; g.ui.toast('قلب نور بیدار میشود…');
        clearTimeout(g._endT); g._endT = setTimeout(() => g.victory(), 2400); },
      victory: () => g.victory()
    };
  }
  addClue(id) {
    if (this.save.journal.includes(id)) return;
    this.save.journal.push(id); persist(this.save);
    this.audio.play('pick');
  }
  disposeLevel() { if (this.level) { this.stage.scene.remove(this.level.root); this.level = null; } }
  preview() {
    this.disposeLevel();
    this.level = BUILDERS[0](this.ctx);
    this.stage.scene.add(this.level.root);
    this.player.position.set(0, 0, 12);
    this.companion.snapTo(new THREE.Vector3(-1, 2.6, 13));
    this.stage.follow(this.player, { yaw: 0, pitch: .3 }, .6, 10);
  }
  loadLevel(i) {
    i = Math.max(0, Math.min(4, i));
    this.audio.start(); this.audio.resume();
    this.disposeLevel();
    this.index = i;
    this.ui.objective(CHAPTERS[i].goal);
    this.ui.levelChip(i, CHAPTERS[i].name);
    this.ui.progress(0, 6);
    this.level = BUILDERS[i](this.ctx);
    this.stage.scene.add(this.level.root);
    this.player.position.copy(this.level.spawn);
    this.companion.snapTo(new THREE.Vector3(this.level.spawn.x - 1, this.level.spawn.y + 2.6,
      this.level.spawn.z + .55));
    this.player.rotation.y = 0; this.vel.set(0, 0, 0); this.grounded = true; this.wasGrounded = true;
    this.items = []; this.ui.inventory([]);
    this.input.reset(); this.input.enabled = true; this.input.yaw = 0; this.input.pitch = .34;
    if (!this.ui.objectiveText() || this.ui.objectiveText() === '—') this.ui.objective(CHAPTERS[i].goal);
    this.ui.progress(0, this.level.goal);
    this.ui.banner(CHAPTERS[i].name, fa(i + 1));
    this.ui.hideModal(); this.ui.show('none'); this.ui.hud(true);
    this.focus.visible = false; this.ui.scanAvailable(false);
    this.state = 'playing';
  }
  continueGame() { this.audio.start(); this.audio.resume(); this.loadLevel(Math.min(this.save.unlocked, 4)); }
  newGame() {
    this.save.unlocked = 0; this.save.completed = []; this.save.journal = [];
    persist(this.save); this.ui.menuProgress(this.save);
    this.ui.intro(CHAPTERS[0].name, CHAPTERS[0].intro + ' ' + CHAPTERS[0].reason, CHAPTERS[0].palette);
    this.audio.start(); this.audio.resume();
  }
  introGo() { this.loadLevel(0); }
  complete() {
    if (this.state !== 'playing') return;
    if (!this.save.completed.includes(this.index)) this.save.completed.push(this.index);
    this.save.unlocked = Math.max(this.save.unlocked, Math.min(4, this.index + 1));
    persist(this.save); this.ui.menuProgress(this.save);
    this.audio.play('victory');
    this.state = 'complete'; this.ui.hud(false);
    this.input.enabled = false; this.input.reset();
    this.companion.react('success');
    this.ui.complete(this.index, this.index === 4);
  }
  victory() {
    if (this.state !== 'playing' && this.state !== 'complete') return;
    if (!this.save.completed.includes(4)) this.save.completed.push(4);
    this.save.unlocked = 4; persist(this.save); this.ui.menuProgress(this.save);
    this.state = 'victory'; this.ui.hud(false);
    this.input.enabled = false; this.input.reset();
    this.ui.victory(this.endingText || FINAL_TRUTH);
  }
  next() { if (this.index < 4) this.loadLevel(this.index + 1); else this.quit(); }
  quit() {
    this.state = 'menu'; this.ui.hud(false); this.ui.hideModal();
    this.input.enabled = false; this.input.reset();
    this.ui.menuProgress(this.save); this.disposeLevel(); this.preview(); this.ui.show('menu');
  }
  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused'; this.ui.pauseLevel(CHAPTERS[this.index].name);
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
    this._hurtCool = this.t; this.player.position.copy(pos); this.vel.set(0, 0, 0);
    this.ui.toast('بازگشت به نقطهٔ امن', true); this.audio.play('hurt');
  }
  openJournal() {
    if (this.state === 'playing') { this.input.enabled = false; this.input.reset(); }
    this.backTarget = this.state === 'playing' ? 'pause' : 'menu';
    this.ui.backTarget = this.backTarget;
    this.ui.openJournal(this.index);
  }
  hint() {
    if (this.state !== 'playing' || !this.level || !CHAPTERS[this.index]) return;
    const hs = CHAPTERS[this.index].hints;
    const step = Math.min(this.hintStep[this.index], hs.length - 1);
    this.ui.toast(hs[step]); this.audio.play('pick');
    this.player.setState('inspect'); this.companion.react('hint');
    const target = this.nearest('scan') || this.nearest('act');
    if (target) this.companion.pointTo(target.pos);
    this.hintStep[this.index] = Math.min(this.hintStep[this.index] + 1, hs.length - 1);
  }
  nearest(kind = 'act') {
    if (!this.level) return null;
    const p = this.player.position; let best = null, bd = Infinity;
    const list = kind === 'scan' ? (this.level.scanables || []) : this.level.interactables;
    for (const a of list) {
      if (kind === 'scan' ? a.revealed : !a.enabled) continue;
      const d = Math.hypot(a.pos.x - p.x, a.pos.z - p.z);
      if (d <= a.radius && d < bd && Math.abs(a.pos.y - p.y) < 3.6) { bd = d; best = a; }
    }
    return best;
  }
  interact() {
    const a = this.nearest('act');
    if (a) { this.player.setState('interact'); a.fn(); this.input.take('interact'); this.input.tap = null; }
  }
  inspect() {
    const acts = this.level ? this.level.interactables.filter(x =>
      /خواندن|بررسی|یادداشت|لوح|نگارش|دفترچه/.test(x.label)) : [];
    const p = this.player.position; let best = null, bd = Infinity;
    for (const a of acts) {
      const d = Math.hypot(a.pos.x - p.x, a.pos.z - p.z);
      if (d <= a.radius + .5 && d < bd) { bd = d; best = a; }
    }
    if (best) { this.player.setState('inspect'); best.fn(); }
    else this.ui.toast('در نزدیکی چیزی برای بررسی نیست');
    this.input.take('inspect');
  }
  scan() {
    const a = this.nearest('scan');
    if (a) {
      a.revealed = true; this.addClue(a.clueId);
      this.companion.react('hint'); this.companion.pointTo(a.pos);
      this.ui.toast(`نورین: ${a.label} — نشانه ثبت شد`);
      this.audio.play('scan'); this.player.setState('inspect');
    } else this.ui.toast('نورین در نزدیکی نشانهای نیافت', true);
    this.input.take('scan');
  }
  jump() {
    if (this.state === 'playing' && this.grounded) {
      this.vel.y = 7.4; this.grounded = false; this.player.setState('jump'); this.audio.play('jump');
    }
    this.input.take('jump');
  }
  setting(k, v) {
    this.save.settings[k] = v; persist(this.save);
    if (k === 'music' || k === 'sfx') { this.audio.start(); this.audio.apply(); }
    this.applySettings();
    if (k === 'quality') {
      this.stage.quality = v;
      this.stage.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, v === 'high' ? 1.6 : 1.05));
      this.stage.renderer.shadowMap.enabled = v !== 'low';
    }
  }
  reset() {
    this.save = { unlocked: 0, completed: [], journal: [], settings: this.save.settings };
    persist(this.save); this.ui.menuProgress(this.save); this.quit();
  }
  physics(dt) {
    const ax = this.input.axis(), y = this.input.yaw;
    const fx = -Math.sin(y), fz = -Math.cos(y), rx = -fz, rz = fx;
    let wx = rx * ax.x + fx * ax.y, wz = rz * ax.x + fz * ax.y;
    const len = Math.hypot(wx, wz), speed = 4.6 * this.input.speedScale;
    if (len > .02) {
      wx = wx / len * speed; wz = wz / len * speed;
      const target = Math.atan2(wx, wz);
      let diff = target - this.player.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.player.rotation.y += diff * Math.min(1, dt * 9);
    }
    const k = 1 - Math.pow(.0008, dt);
    this.vel.x += (wx - this.vel.x) * k; this.vel.z += (wz - this.vel.z) * k;
    const p = this.player.position;
    p.x += this.vel.x * dt; p.z += this.vel.z * dt;
    const R = .46;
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
    let support = -Infinity, carry = null;
    for (const r of this.level.regions) {
      if (p.x >= r.x0 - .2 && p.x <= r.x1 + .2 && p.z >= r.z0 - .2 && p.z <= r.z1 + .2) {
        if (r.y <= p.y + .55 && r.y > support) { support = r.y; carry = r; }
      }
    }
    this.wasGrounded = this.grounded;
    if (support > -Infinity && p.y <= support + .12 && this.vel.y <= 0) {
      p.y = support; this.vel.y = 0; this.grounded = true;
      if (carry && carry.dx) { p.x += carry.dx; p.z += carry.dz; }
      if (!this.wasGrounded) this.player.setState('land');
    } else {
      this.grounded = false; this.vel.y -= 19 * dt; p.y += this.vel.y * dt;
      if (!this.wasGrounded && this.vel.y < -2 && this.player.userData.state !== 'fall')
        this.player.setState('fall');
    }
    if (p.y < -12) this.hurt(this.level.spawn);
    const spd = Math.hypot(this.vel.x, this.vel.z);
    const st = this.player.userData.state;
    if (['idle','walk','run','jump','fall','land'].includes(st))
      this.player.setState(!this.grounded ? (this.vel.y > 0 ? 'jump' : 'fall') :
        spd > 3.6 ? 'run' : spd > .35 ? 'walk' : 'idle');
    this.player.animate(dt, spd);
    this._stepT += dt;
    if (this.grounded && spd > 2 && this._stepT > .42) { this._stepT = 0; this.audio.play('step'); }
  }
  handleTap() {
    const tap = this.input.takeTap();
    if (!tap || !this.level) return;
    const ndc = new THREE.Vector2((tap.x / window.innerWidth) * 2 - 1,
      -(tap.y / window.innerHeight) * 2 + 1);
    this.ray.setFromCamera(ndc, this.stage.camera);
    for (const hit of this.ray.intersectObjects(this.stage.scene.children, true)) {
      let o = hit.object;
      while (o) {
        const a = this.level.interactables.find(x => x.target === o && x.enabled);
        if (a && Math.hypot(a.pos.x - this.player.position.x, a.pos.z - this.player.position.z) <= a.radius + .8) {
          a.fn(); return;
        }
        o = o.parent;
      }
    }
  }
  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(.05, this._clockDelta()); this.t += dt;
    if (this.state === 'playing' && this.level) {
      if (this.input.take('interact')) this.interact();
      if (this.input.take('jump')) this.jump();
      if (this.input.take('inspect')) this.inspect();
      if (this.input.take('scan')) this.scan();
      this.physics(dt);
      try { if (this.level.update) this.level.update(dt, this.t); }
      catch (e) { console.error('level update', e); }
      this.handleTap();
      const a = this.nearest('act'); this.ui.prompt(a ? a.label : null);
      this.ui.scanAvailable(!!this.nearest('scan'));
      if (a && a.target) {
        this.focus.visible = true;
        this.focus.position.set(a.pos.x, Math.max(.3, a.pos.y + .4), a.pos.z);
        this.focus.rotation.z += dt * 1.6;
        this.focus.material.opacity = .5 + Math.sin(this.t * 5) * .25;
      } else this.focus.visible = false;
      this.stage.follow(this.player, this.input, dt, 8.4, this.level.root);
    } else if (this.state === 'menu' && this.level) {
      this.input.yaw += dt * .08; this.stage.follow(this.player, this.input, dt, 10, this.level.root);
    }
    this.companion.update(dt, this.t, this.player.position);
    this.stage.render();
  }
  _clockDelta() {
    const now = performance.now(), d = this._last ? (now - this._last) / 1000 : .016;
    this._last = now; return d;
  }
}
const game = new Game();
window.__GAME__ = game;
window.__GAME_READY__ = true;
