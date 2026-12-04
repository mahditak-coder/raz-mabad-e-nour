// صدای کاملاً محلی و تولیدشده — بدون فایل خارجی و بدون اینترنت
export class Audio {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null; this.musicGain = null; this.sfxGain = null;
    this.started = false; this.nodes = [];
  }
  start() {
    if (this.started) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { this.ctx = new AC(); } catch (e) { return; }
    this.started = true;
    const ctx = this.ctx;
    this.musicGain = ctx.createGain(); this.musicGain.gain.value = 0;
    this.sfxGain = ctx.createGain(); this.sfxGain.gain.value = 0;
    this.musicGain.connect(ctx.destination); this.sfxGain.connect(ctx.destination);

    // پد محیطی: دو نوسانگر با فیلتر و لرزش آهسته
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = 420; filt.Q.value = .7;
    filt.connect(this.musicGain);
    for (const [f, type, g] of [[55, 'sine', .5], [82.4, 'triangle', .22], [110, 'sine', .12]]) {
      const o = ctx.createOscillator(), gn = ctx.createGain();
      o.type = type; o.frequency.value = f; gn.gain.value = g;
      o.connect(gn); gn.connect(filt); o.start(); this.nodes.push(o);
    }
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.frequency.value = .07; lfoG.gain.value = 130;
    lfo.connect(lfoG); lfoG.connect(filt.frequency); lfo.start(); this.nodes.push(lfo);

    // باد ملایم
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * .16;
    const noise = ctx.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 340; nf.Q.value = .5;
    const ng = ctx.createGain(); ng.gain.value = .16;
    noise.connect(nf); nf.connect(ng); ng.connect(this.musicGain); noise.start();
    this.nodes.push(noise);
    this.apply();
  }
  apply() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.musicGain.gain.setTargetAtTime((this.settings.music / 100) * .55, t, .2);
    this.sfxGain.gain.setTargetAtTime((this.settings.sfx / 100) * .5, t, .1);
  }
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
  tone(freq, dur, type = 'sine', vol = .5, slide = 0, delay = 0) {
    if (!this.ctx || this.settings.sfx === 0) return;
    const ctx = this.ctx, t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(.001, vol), t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(this.sfxGain); o.start(t); o.stop(t + dur + .05);
  }
  noiseBurst(dur, vol, freq) {
    if (!this.ctx || this.settings.sfx === 0) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const len = Math.ceil(ctx.sampleRate * dur), b = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ctx.createBufferSource(); s.buffer = b;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 700;
    const g = ctx.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(this.sfxGain); s.start();
  }
  play(name) {
    if (!this.ctx) return;
    if (name === 'pick') { this.tone(660, .22, 'sine', .4); this.tone(990, .3, 'sine', .3, 0, .09); }
    else if (name === 'fire') { this.noiseBurst(.5, .5, 520); this.tone(180, .4, 'sawtooth', .18, 120); }
    else if (name === 'power') { [330, 440, 550].forEach((f, i) => this.tone(f, .8, 'sine', .28, 0, i * .06)); }
    else if (name === 'rot') { this.tone(240, .09, 'square', .18); this.noiseBurst(.07, .2, 1400); }
    else if (name === 'error') { this.tone(150, .28, 'sawtooth', .28, -60); }
    else if (name === 'hurt') { this.tone(110, .4, 'triangle', .45, -70); this.noiseBurst(.3, .3, 260); }
    else if (name === 'victory') { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 1.1, 'sine', .34, 0, i * .13)); }
    else if (name === 'step') this.tone(90, .07, 'sine', .12);
    else if (name === 'jump') { this.tone(260, .18, 'sine', .22, 220); }
    else if (name === 'scan') { this.tone(880, .3, 'sine', .25, 440); this.tone(1320, .4, 'sine', .15, 0, .08); }
  }
}
