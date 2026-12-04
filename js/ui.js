// رابط کاربری، دفترچه و ذخیرهٔ ایمن (سازگار با 1.0.1)
import { CHAPTERS } from './story.js';
export const SAVE_KEY = 'temple_of_light_save_v2';
const OLD_KEY = 'temple_of_light_save_v1';
const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
export function fa(n) { return String(n).replace(/\d/g, d => FA[+d] || d); }

const DEFAULT_SETTINGS = { music: 55, sfx: 80, sens: 100, quality: 'high',
  invertY: false, ctrlSize: 100, ctrlAlpha: 85, speed: 100 };
const blankSave = () => ({ unlocked: 0, completed: [], journal: [],
  settings: { ...DEFAULT_SETTINGS } });

export function loadSave() {
  const def = blankSave();
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    if (!raw) raw = localStorage.getItem(OLD_KEY); // migration امن: دادهٔ قدیمی حفظ میشود
    if (!raw) return def;
    const s = JSON.parse(raw);
    return {
      unlocked: Math.max(0, Math.min(4, +s.unlocked || 0)),
      completed: Array.isArray(s.completed) ? s.completed.filter(n => n >= 0 && n <= 4) : [],
      journal: Array.isArray(s.journal) ? s.journal.filter(id => typeof id === 'string') : [],
      settings: { ...DEFAULT_SETTINGS, ...(s.settings || {}) }
    };
  } catch (e) { return def; }
}
export function persist(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* آفلاین */ }
}

export class UI {
  constructor(h) {
    this.h = h; this.backTarget = 'menu'; this.journalTab = 0;
    this.screens = [...document.querySelectorAll('.screen')];
    this.$ = id => document.getElementById(id);
    this.bind();
  }
  bind() {
    const h = this.h, $ = this.$;
    const on = (id, fn) => { const e = $(id); if (e) e.onclick = fn; };
    on('btn-continue', () => h.continue());
    on('btn-new', () => h.newGame());
    on('btn-start', () => h.continue());
    on('btn-intro-go', () => h.introGo());
    on('btn-levels', () => { this.backTarget = 'menu'; this.renderLevels(); this.show('level-select'); });
    on('btn-guide', () => { this.backTarget = 'menu'; this.show('guide'); });
    on('btn-settings', () => { this.backTarget = 'menu'; this.syncSettings(); this.show('settings'); });
    on('btn-about', () => { this.backTarget = 'menu'; this.show('about'); });
    on('btn-journal-menu', () => { this.backTarget = 'menu'; this.openJournal(); });
    on('btn-journal', () => h.journal());
    on('btn-pause', () => h.pause());
    on('btn-hint', () => h.hint());
    on('btn-resume', () => h.resume());
    on('btn-pause-guide', () => { this.backTarget = 'pause'; this.show('guide'); });
    on('btn-pause-journal', () => { this.backTarget = 'pause'; this.openJournal(); });
    on('btn-pause-settings', () => { this.backTarget = 'pause'; this.syncSettings(); this.show('settings'); });
    on('btn-quit', () => h.quit());
    on('btn-next', () => h.next());
    on('btn-replay', () => h.replay());
    on('btn-complete-menu', () => h.quit());
    on('btn-victory-menu', () => h.quit());
    on('btn-interact', () => h.interact());
    on('btn-inspect', () => h.inspect());
    on('btn-jump', () => h.jump());
    on('btn-scan', () => h.scan());
    document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => this.show(this.backTarget));
    $('btn-reset').onclick = () => { if (confirm('همهٔ پیشرفت پاک شود؟')) h.reset(); };
    const range = (id, valId, key) => {
      const el = $(id); if (!el) return;
      el.oninput = e => { const v = +e.target.value; if ($(valId)) $(valId).textContent = fa(v); h.setting(key, v); };
    };
    range('set-music', 'val-music', 'music'); range('set-sfx', 'val-sfx', 'sfx');
    range('set-sens', 'val-sens', 'sens'); range('set-ctrl-size', 'val-ctrl-size', 'ctrlSize');
    range('set-ctrl-alpha', 'val-ctrl-alpha', 'ctrlAlpha'); range('set-speed', 'val-speed', 'speed');
    $('set-invert').onchange = e => h.setting('invertY', e.target.value === '1');
    $('set-quality').onchange = e => h.setting('quality', e.target.value);
    $('set-music').value = this.h.settings().music;
  }
  syncSettings() {
    const s = this.h.settings(), $ = this.$;
    const set = (id, val) => { if ($(id)) $(id).value = val; };
    set('set-music', s.music); set('set-sfx', s.sfx); set('set-sens', s.sens);
    set('set-ctrl-size', s.ctrlSize); set('set-ctrl-alpha', s.ctrlAlpha); set('set-speed', s.speed);
    set('set-invert', s.invertY ? '1' : '0'); set('set-quality', s.quality);
    for (const [id, v] of [['val-music',s.music],['val-sfx',s.sfx],['val-sens',s.sens],
      ['val-ctrl-size',s.ctrlSize],['val-ctrl-alpha',s.ctrlAlpha],['val-speed',s.speed]])
      if ($(id)) $(id).textContent = fa(v);
  }
  renderLevels() {
    const save = this.h.save(), grid = this.$('level-grid'); grid.innerHTML = '';
    CHAPTERS.forEach((c, i) => {
      const locked = i > save.unlocked, done = save.completed.includes(i);
      const el = document.createElement('div');
      el.className = 'level-card' + (locked ? ' locked' : '') + (done ? ' done' : '');
      el.innerHTML = `<div class="level-num">بخش ${fa(i + 1)}</div>
        <div class="level-name">${c.name}</div><div class="level-desc">${c.sub}</div>
        <div class="level-state">${locked ? '🔒 قفل شده' : done ? '✓ کشف شد' : '◈ آماده'}</div>`;
      if (!locked) el.onclick = () => this.h.load(i);
      grid.appendChild(el);
    });
  }
  show(name) {
    this.screens.forEach(s => s.classList.toggle('active', s.id === name));
    if (!['pause','complete','victory','guide','settings','journal','about','intro'].includes(name)) this.hud(false);
  }
  hideModal() { this.screens.forEach(s => { if (s.classList.contains('modal')) s.classList.remove('active'); }); }
  hud(on) { this.$('hud').classList.toggle('hidden', !on); }
  menuProgress(save) {
    const n = save.completed.length;
    this.$('menu-progress').textContent = n === 5 ? 'همهٔ بخشهای دانش یافت شد — قلب نور بیدار است'
      : `پیشرفت: ${fa(n)} از ${fa(5)} بخش`;
    const c = this.$('btn-continue'); if (c) c.textContent = n || save.unlocked ? 'ادامهٔ بازی' : 'آغاز اکتشاف';
  }
  objective(text) { if (!text || text === '—' || text === '-') return; this.$('obj-text').textContent = text; }
  objectiveText() { return this.$('obj-text').textContent; }
  levelChip(index, name) { this.$('chip-num').textContent = fa(index + 1); this.$('chip-name').textContent = name; }
  progress(v, goal) { this.$('obj-bar').style.width = Math.min(100, v / (goal || 1) * 100) + '%'; }
  banner(name, sub) {
    const b = this.$('level-banner');
    b.innerHTML = `${name}<small>بخش ${fa(sub)}</small>`; b.classList.add('show');
    clearTimeout(this._bt); this._bt = setTimeout(() => b.classList.remove('show'), 2600);
  }
  toast(text, bad) {
    const t = this.$('toast'); t.textContent = text; t.classList.toggle('bad', !!bad); t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), 2300);
  }
  prompt(label) {
    const p = this.$('interact-prompt'); p.classList.toggle('hidden', !label);
    if (label) this.$('interact-label').textContent = label;
  }
  scanAvailable(on) { const b = this.$('btn-scan'); if (b) b.classList.toggle('available', !!on); }
  inventory(items) {
    const b = this.$('inv-bar'); b.innerHTML = '';
    const icons = { map: '▤', doc: '📜', seal: '☀', code: '⌘', shard: '✦' };
    const names = { map: 'نقشهٔ آریانا', doc: 'سند تاریخی', seal: 'خورشید', code: 'رمز ایمنی', shard: 'بخش دانش' };
    items.forEach(it => {
      const d = document.createElement('div'); d.className = 'inv-slot';
      d.title = names[it] || it; d.textContent = icons[it] || '◆'; b.appendChild(d);
    });
  }
  openJournal(tab) {
    if (typeof tab === 'number') this.journalTab = tab;
    const tabs = this.$('journal-tabs'), body = this.$('journal-body'), save = this.h.save();
    tabs.innerHTML = ''; body.innerHTML = '';
    CHAPTERS.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'journal-tab' + (i === this.journalTab ? ' active' : '');
      b.textContent = `${fa(i + 1)} ${c.name}`;
      b.onclick = () => this.openJournal(i); tabs.appendChild(b);
    });
    const ids = CHAPTERS[this.journalTab].clues.filter(c => save.journal.includes(c.id));
    if (!ids.length) body.innerHTML = '<p class="journal-empty">هنوز سرنخی در این بخش نیافتهاید. کتیبهها، اسناد و اشیای درخشان را بررسی کنید.</p>';
    else ids.forEach(c => {
      const d = document.createElement('div'); d.className = 'journal-entry';
      d.innerHTML = `<h4>${c.title}</h4><p>${c.text}</p>`; body.appendChild(d);
    });
    this.show('journal');
  }
  complete(index, last) {
    this.$('complete-title').textContent = last ? 'پایان ماجرا' : 'بخش کشف شد';
    this.$('complete-desc').textContent = last ? 'حقیقت تمدن آریانا آشکار شد.'
      : `${CHAPTERS[index].name} — ${CHAPTERS[index].sub}`;
    this.$('btn-next').style.display = last ? 'none' : '';
    this.hideModal(); this.show('complete');
  }
  victory(text) { this.$('ending-text').textContent = text; this.hideModal(); this.show('victory'); }
  pauseLevel(name) { this.$('pause-level').textContent = name; }
  intro(text) { this.$('intro-text').textContent = text; this.show('intro'); }
  load(bar) { this.$('load-bar').style.width = bar + '%'; }
}
