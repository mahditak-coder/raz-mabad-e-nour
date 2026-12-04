// رابط کاربری، ذخیرهسازی محلی و نمایش متون فارسی
export const SAVE_KEY = 'temple_of_light_save_v1';
const FA = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
export function fa(n) { return String(n).replace(/\d/g, d => FA[+d]); }

export function loadSave() {
  const def = { unlocked: 0, completed: [], settings: { music: 55, sfx: 80, sens: 100, quality: 'high' } };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return def;
    const s = JSON.parse(raw);
    return {
      unlocked: Math.max(0, Math.min(4, +s.unlocked || 0)),
      completed: Array.isArray(s.completed) ? s.completed.filter(n => n >= 0 && n <= 4) : [],
      settings: { ...def.settings, ...(s.settings || {}) }
    };
  } catch (e) { return def; }
}
export function persist(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* آفلاین/خصوصی */ }
}

export const LEVEL_INFO = [
  { name: 'ورودی معبد', desc: 'آشنایی با حرکت، دوربین و نخستین معما' },
  { name: 'تالار آینهها', desc: 'هدایت پرتوی نور با آینهها' },
  { name: 'پل معلق', desc: 'چرخ دندهها، سکوها و تیغهها' },
  { name: 'تالار انرژی', desc: 'شبکهٔ گرهها و ترتیب درست' },
  { name: 'قلب معبد', desc: 'معمای پایانی و بیداری خورشید' },
];
// پیشفرض ایمن: هیچ مرحلهای با هدف خالی یا خط تیره آغاز نمیشود
export const DEFAULT_OBJECTIVES = [
  'آتشگاهها را روشن، نشانهها را تنظیم و مهر خورشید را بیابید',
  'آینهها را بچرخانید تا نور به هر دو گیرنده برسد',
  'چرخ دندهها را تنظیم و از پل بگذرید',
  'گوی انرژی را بگیرید و شبکه را به ترتیب وصل کنید',
  'سه تکهٔ نور را بیابید و محراب را بیدار کنید',
];

export class UI {
  constructor(handlers) {
    this.h = handlers; this.backTarget = 'menu';
    this.screens = [...document.querySelectorAll('.screen')];
    this.$ = id => document.getElementById(id);
    this.bind();
  }
  bind() {
    const h = this.h, $ = this.$;
    $('btn-start').onclick = () => h.start();
    $('btn-levels').onclick = () => { this.backTarget = 'menu'; this.renderLevels(); this.show('level-select'); };
    $('btn-guide').onclick = () => { this.backTarget = 'menu'; this.show('guide'); };
    $('btn-settings').onclick = () => { this.backTarget = 'menu'; this.syncSettings(); this.show('settings'); };
    $('btn-pause').onclick = () => h.pause();
    $('btn-resume').onclick = () => h.resume();
    $('btn-pause-guide').onclick = () => { this.backTarget = 'pause'; this.show('guide'); };
    $('btn-pause-settings').onclick = () => { this.backTarget = 'pause'; this.syncSettings(); this.show('settings'); };
    $('btn-quit').onclick = () => h.quit();
    $('btn-next').onclick = () => h.next();
    $('btn-replay').onclick = () => h.replay();
    $('btn-complete-menu').onclick = () => h.quit();
    $('btn-victory-menu').onclick = () => h.quit();
    $('btn-interact').onclick = () => h.interact();
    $('btn-hint').onclick = () => h.hint();
    document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => this.show(this.backTarget));
    $('btn-reset').onclick = () => { if (confirm('همهٔ پیشرفت پاک شود؟')) h.reset(); };

    const bindRange = (id, valId, key) => {
      $(id).oninput = e => {
        const v = +e.target.value; $(valId).textContent = fa(v);
        h.setting(key, v);
      };
    };
    bindRange('set-music', 'val-music', 'music');
    bindRange('set-sfx', 'val-sfx', 'sfx');
    bindRange('set-sens', 'val-sens', 'sens');
    $('set-quality').onchange = e => h.setting('quality', e.target.value);
  }
  syncSettings() {
    const s = this.h.settings(), $ = this.$;
    $('set-music').value = s.music; $('val-music').textContent = fa(s.music);
    $('set-sfx').value = s.sfx; $('val-sfx').textContent = fa(s.sfx);
    $('set-sens').value = s.sens; $('val-sens').textContent = fa(s.sens);
    $('set-quality').value = s.quality;
  }
  renderLevels() {
    const save = this.h.save(), grid = this.$('level-grid');
    grid.innerHTML = '';
    LEVEL_INFO.forEach((l, i) => {
      const locked = i > save.unlocked, done = save.completed.includes(i);
      const el = document.createElement('div');
      el.className = 'level-card' + (locked ? ' locked' : '') + (done ? ' done' : '');
      el.innerHTML = `<div class="level-num">مرحلهٔ ${fa(i + 1)}</div>
        <div class="level-name">${l.name}</div><div class="level-desc">${l.desc}</div>
        <div class="level-state">${locked ? '🔒 قفل شده' : done ? '✓ تکمیلشده' : '◈ آماده'}</div>`;
      if (!locked) el.onclick = () => this.h.load(i);
      grid.appendChild(el);
    });
  }
  show(name) {
    this.screens.forEach(s => s.classList.toggle('active', s.id === name));
    if (name !== 'pause' && name !== 'complete' && name !== 'victory' && name !== 'guide' && name !== 'settings')
      this.hud(name === 'loading' ? false : false);
  }
  hideModal() { this.screens.forEach(s => { if (s.classList.contains('modal')) s.classList.remove('active'); }); }
  hud(on) { this.$('hud').classList.toggle('hidden', !on); }
  menuProgress(save) {
    const n = save.completed.length;
    this.$('menu-progress').textContent = n === 5 ? 'همهٔ مراحل تکمیل شد — معبد بیدار است'
      : `پیشرفت: ${fa(n)} از ${fa(5)} مرحله`;
  }
  objective(text) {
    if (!text || text === '—' || text === '-') return; // هدف خالی هرگز نمایش داده نشود
    this.$('obj-text').textContent = text;
  }
  objectiveText() { return this.$('obj-text').textContent; }
  levelChip(index, name) {
    this.$('chip-num').textContent = fa(index + 1);
    this.$('chip-name').textContent = name;
  }
  progress(v, goal) { this.$('obj-bar').style.width = Math.min(100, v / (goal || 1) * 100) + '%'; }
  banner(name, sub) {
    const b = this.$('level-banner');
    b.innerHTML = `مرحلهٔ ${fa(sub)}<small>${name}</small>`;
    b.classList.add('show');
    setTimeout(() => b.classList.remove('show'), 2600);
  }
  toast(text, bad) {
    const t = this.$('toast'); t.textContent = text;
    t.classList.toggle('bad', !!bad); t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), 2100);
  }
  prompt(label) {
    const p = this.$('interact-prompt');
    p.classList.toggle('hidden', !label);
    if (label) this.$('interact-label').textContent = label;
  }
  inventory(items) {
    const b = this.$('inv-bar'); b.innerHTML = '';
    const icons = { sunseal: '☀', orb: '◈', heavy: '⬢', frag1: '✦', frag2: '✦', frag3: '✦' };
    const names = { sunseal: 'مهر خورشید', orb: 'گوی انرژی', heavy: 'گوی سنگین',
      frag1: 'تکهٔ نخست', frag2: 'تکهٔ دوم', frag3: 'تکهٔ سوم' };
    // فقط آیتمهای واقعی — هیچ خانهٔ اضافی وقتی موجودی خالی است
    items.forEach(it => {
      const d = document.createElement('div'); d.className = 'inv-slot';
      d.title = names[it] || it; d.textContent = icons[it] || '◆'; b.appendChild(d);
    });
  }
  complete(index, last) {
    this.$('complete-title').textContent = last ? 'پایان ماجرا' : 'مرحله کامل شد';
    this.$('complete-desc').textContent = last
      ? 'قلب معبد دوباره تپید و نور به همهٔ تالارها بازگشت.'
      : `${LEVEL_INFO[index].name} با موفقیت پشت سر گذاشته شد.`;
    this.$('btn-next').style.display = last ? 'none' : '';
    this.hideModal(); this.show('complete');
  }
  victory(text) { this.$('ending-text').textContent = text; this.hideModal(); this.show('victory'); }
  pauseLevel(name) { this.$('pause-level').textContent = name; }
  load(bar) { this.$('load-bar').style.width = bar + '%'; }
}
