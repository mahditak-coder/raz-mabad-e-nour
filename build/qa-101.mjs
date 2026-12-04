// QA 1.0.1 — مشاهدات واقعی از مرورگر از طریق CDP (هیچ PASS فرضی)
import fs from 'node:fs';
const T = (await (await fetch('http://127.0.0.1:9222/json')).json()).find(x => x.type === 'page' && x.url.includes('index.html'));
if (!T) { console.error('no page'); process.exit(1); }
const ws = new WebSocket(T.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let n = 0; const pend = new Map(); const events = [];
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else events.push(m); };
const send = (method, params = {}) => new Promise(res => { const id = ++n; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
async function ev(x) {
  const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(String(r.result.exceptionDetails.exception?.description).slice(0, 400));
  return r.result?.result?.value;
}
const sleep = ms => ev(`new Promise(r=>setTimeout(()=>r(1),${ms}))`);
async function waitReady() { for (let i = 0; i < 80; i++) { try { if (await ev('window.__GAME_READY__ === true')) return; } catch (e) {} await sleep(100); } throw new Error('not ready'); }
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await waitReady(); await sleep(500);

const R = { version: '1.0.1', started: new Date().toISOString(), exceptions: [], consoleErrors: [],
  objectives: [], solve: [], controls: {}, layout: [], save: {}, offline: {}, screens: [] };
function collect() {
  for (const e of events) {
    if (e.method === 'Runtime.exceptionThrown') R.exceptions.push(String(e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text).slice(0, 400));
    if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error')
      R.consoleErrors.push(e.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 300));
    if (e.method === 'Log.entryAdded' && e.params.entry.level === 'error' && !String(e.params.entry.text).includes('favicon'))
      R.consoleErrors.push('log: ' + String(e.params.entry.text).slice(0, 300));
  }
  events.length = 0;
}

// --- ۱. هدف اولیه و تغییرات هدف ---
const expected = [
  'دو آتشگاه را روشن، سه نشانه را همتراز و مهر را بیابید',
  'آینهها و دریچه را تنظیم کنید تا نور به دو گیرنده برسد',
  'سه چرخ دنده را تنظیم کنید تا پل باستانی گشوده شود',
  'گوی انرژی را بگیرید و گرهها را به ترتیب لوح فعال کنید',
  'سه تکهٔ نور را در تالار پیدا کنید'
];
for (let i = 0; i < 5; i++) {
  await ev(`__GAME__.loadLevel(${i})`); await sleep(280);
  const o = await ev(`({text:__GAME__.ui.objectiveText(),chip:document.getElementById('chip-num').textContent,
    name:document.getElementById('chip-name').textContent,bar:document.getElementById('obj-bar').style.width})`);
  await ev(`__GAME__.ui.objective('—')`); // نباید هدف را پاک کند
  const afterGuard = await ev(`__GAME__.ui.objectiveText()`);
  R.objectives.push({ level: i, ...o, nonEmpty: !!o.text && o.text !== '—',
    matches: o.text === expected[i], guardKeepsText: afterGuard === o.text,
    chipOk: o.chip === '۰۱۲۳۴۵۶۷۸۹'[i + 1] });
}

// --- ۲. حل معماها با همان تعاملهای بازیکن ---
const call = (x, z, times = 1, labelPart = '') =>
  `(()=>{const a=__GAME__.level.interactables.find(q=>Math.abs(q.pos.x-(${x}))<.2&&Math.abs(q.pos.z-(${z}))<.2${labelPart?`&&q.label.includes('${labelPart}')`:''});
    if(!a)return 'missing:${x},${z}';for(let k=0;k<${times};k++)a.fn();return a.label;})()`;
const setPos = (x, z) => `__GAME__.player.position.set(${x},0,${z})`;
const seqs = [
  [call(-5.5,3), call(5.5,3), call(0,0), call(-3,6.6), call(0,6.6,3), call(3,6.6,2), call(0,-10), setPos(0,-15.8)],
  [call(2,8,3), call(2,-4,4), call(-4,-4,2), setPos(0,-13.4)],
  [call(-3,9.4,2), call(0,9.4), call(3,9.4,3), call(0,-12.5), setPos(0,-15.8)],
  [call(0,10.5), call(7,7), call(-7,-7), call(-7,7), call(7,-7),
    call(-4,4), call(4,4,2), call(0,-4), setPos(0,-13.4)],
  null
];
for (let i = 0; i < 5; i++) {
  await ev(`__GAME__.loadLevel(${i})`); await sleep(250);
  const r = {};
  if (i < 4) for (const s of seqs[i]) { const v = await ev(s); if (String(v).startsWith('missing')) r.missing = v; }
  else {
    await ev(call(-9,9,3)); await sleep(180);
    r.mirrorResult = await ev(`JSON.stringify({f1:__GAME__.level.f1ready,obj:__GAME__.ui.objectiveText()})`);
    await ev(call(-9,2.5)); await ev(call(11,12));
    await ev(call(11,8,1,'صفحه')); await sleep(250);
    await ev(call(11,8,1,'دوم')); await ev(call(0,-15));
    await ev(call(0,-4.3,2));
    await ev(call(-2.35,-1.35)); await ev(call(0,2.7)); await ev(call(2.35,-1.35));
    await ev(setPos(0,-17.2));
  }
  await sleep(700);
  r.level = i; r.state = await ev('__GAME__.state');
  r.objectiveAfter = await ev('__GAME__.ui.objectiveText()');
  r.progressBar = await ev(`document.getElementById('obj-bar').style.width`);
  r.ended = r.state === 'complete' || r.state === 'victory';
  R.solve.push(r);
  // بررسی هدف تغییریافتهٔ میانی
  if (i === 0) {
    await ev('__GAME__.loadLevel(0)'); await sleep(200);
    await ev(call(-5.5,3)); await ev(call(5.5,3)); await ev(call(0,0));
    await ev(call(-3,6.6)); await ev(call(0,6.6,3)); await ev(call(3,6.6,2));
    R.objectives[0].changedObjective = await ev('__GAME__.ui.objectiveText()');
  }
  if (i === 3) {
    await ev('__GAME__.loadLevel(3)'); await sleep(200);
    await ev(call(0,10.5)); await ev(call(7,7)); await ev(call(-7,-7)); await ev(call(-7,7)); await ev(call(7,-7));
    R.objectives[3].changedObjective = await ev('__GAME__.ui.objectiveText()');
  }
}

// --- ۳. دکمهها، لمس همزمان و تداخل UI/Canvas ---
await ev('__GAME__.loadLevel(0)'); await sleep(250);
const click = async (x, y) => {
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', buttons: 1, clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', buttons: 0, clickCount: 1 });
};
const rect = id => ev(`(()=>{const r=document.getElementById('${id}').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})()`);
const pos = await rect('btn-hint');
const stateBefore = await ev('__GAME__.state');
await click(pos.x + pos.w / 2, pos.y + pos.h / 2); await sleep(150);
R.controls.hintButton = { shownToast: await ev(`document.getElementById('toast').classList.contains('show')`),
  stateUnchanged: (await ev('__GAME__.state')) === stateBefore };
const pauseP = await rect('btn-pause'); await click(pauseP.x + pauseP.w / 2, pauseP.y + pauseP.h / 2); await sleep(150);
R.controls.pauseButton = { state: await ev('__GAME__.state'), inputDisabled: await ev('!__GAME__.input.enabled') };
await click(pauseP.x + pauseP.w / 2, pauseP.y + pauseP.h / 2); await sleep(150); // resume via modal button instead
await ev('__GAME__.resume()'); await sleep(150);
R.controls.afterResume = { state: await ev('__GAME__.state'), inputEnabled: await ev('__GAME__.input.enabled'),
  moveZero: await ev(`__GAME__.input.move.x===0&&__GAME__.input.move.y===0`) };
// لمس همزمان: جوی استیک چپ + دوربین راست
const jr = await rect('joy-zone');
const jx = jr.x + jr.w / 2, jy = jr.y + jr.h / 2;
const b = await ev(`({yaw:__GAME__.input.yaw,mx:__GAME__.input.move.x})`);
await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [
  { x: jx + 20, y: jy, id: 11 }, { x: 1000, y: 340, id: 12 }] });
await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [
  { x: jx + 32, y: jy - 8, id: 11 }, { x: 1060, y: 370, id: 12 }] });
const d = await ev(`({yaw:__GAME__.input.yaw,mx:__GAME__.input.move.x})`);
await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
R.controls.multiTouch = { before: b, during: d,
  cameraMoved: Math.abs(d.yaw - b.yaw) > .01, joystickMoved: Math.abs(d.mx) > .05 };
// دکمهٔ تعامل نباید دوربین را بچرخاند
// نزدیک یک شیء شو تا حلقهٔ بازی خودکارانه دکمهٔ تعامل را نمایش دهد
await ev(`__GAME__.player.position.set(-5.5,0,4.2)`); await sleep(200);
const ir = await rect('btn-interact');
const y0 = await ev('__GAME__.input.yaw');
await click(ir.x + ir.w / 2, ir.y + ir.h / 2); await sleep(120);
R.controls.interactButton = { rect: ir, cameraStable: Math.abs((await ev('__GAME__.input.yaw')) - y0) < 1e-6,
  clickable: ir.w > 30 && ir.h > 30 };
// دوربین فقط از ناحیهٔ راست
const yl = await ev('__GAME__.input.yaw');
await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: 200, id: 21 }] });
await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 380, y: 230, id: 21 }] });
await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
R.controls.leftDragIgnored = Math.abs((await ev('__GAME__.input.yaw')) - yl) < 1e-6;

// --- ۴. چیدمان در شش اندازه ---
const sizes = [[720,360],[800,360],[854,393],[915,412],[960,440],[1280,720]];
for (const [w, h] of sizes) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
  await ev('__GAME__.loadLevel(0)'); await sleep(180);
  await ev(`__GAME__.player.position.set(-5.5,0,4.2)`); await sleep(120);
  await ev(`__GAME__.ui.toast('پیغام آزمون برای بررسی تداخل')`);
  const m = await ev(`(()=>{
    const g=id=>{const e=document.getElementById(id)||document.querySelector('.'+id),r=e.getBoundingClientRect(),c=getComputedStyle(e);
      return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height,over:c.overflow,ell:c.textOverflow};};
    const o=g('objective-card'),j=g('joy-zone'),i=g('btn-interact'),p=g('btn-pause'),hh=g('btn-hint'),t=g('toast'),tx=g('obj-text'),lab=g('interact-label');
    const hit=(a,b)=>a.x<b.r&&b.x<a.r&&a.y<b.b&&b.y<a.b;
    const inside=x=>x.x>=-1&&x.y>=-1&&x.r<=innerWidth+1&&x.b<=innerHeight+1;
    return {vw:innerWidth,vh:innerHeight,obj:o,joy:j,inter:i,pause:p,hint:hh,toast:t,
      overlapJoyInteract:hit(j,i),overlapObjPause:hit(o,p),overlapToastInteract:hit(t,i),
      allInside:[o,j,i,p,hh,t].every(inside),
      joySquare:Math.abs(j.w-j.h)<2,
      textFits:tx.w<=tx.h+1e9 && document.getElementById('obj-text').scrollWidth<=document.getElementById('obj-text').clientWidth+2,
      textHeightFits:document.getElementById('obj-text').scrollHeight<=document.getElementById('obj-text').clientHeight+2,
      ellipsis:lab.ell==='ellipsis'};})()`);
  R.layout.push({ size: `${w}×${h}`, ...m, pass: m.allInside && !m.overlapJoyInteract &&
    !m.overlapObjPause && !m.overlapToastInteract && m.joySquare && m.textFits && m.textHeightFits && m.ellipsis });
  if (w === 720 || w === 1280) {
    const ss = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(`build/qa101-hud-${w}.png`, Buffer.from(ss.result.data, 'base64'));
  }
}
await send('Emulation.clearDeviceMetricsOverride');

// --- ۵. موجودی خالی و پر + ذخیرهٔ قدیمی + آفلاین ---
await ev('__GAME__.loadLevel(0)'); await sleep(150);
R.controls.inventoryEmpty = await ev(`document.getElementById('inv-bar').children.length===0`);
await ev(`__GAME__.ui.inventory(['sunseal','orb','heavy'])`);
R.controls.inventoryFull = await ev(`({n:document.getElementById('inv-bar').children.length,
  inside:[...document.getElementById('inv-bar').children].every(c=>c.getBoundingClientRect().right<=innerWidth+1)})`);
await ev(`localStorage.setItem('temple_of_light_save_v1',JSON.stringify({unlocked:2,completed:[0,1],settings:{music:55,sfx:80,sens:100,quality:'high'}}))`);
await send('Page.reload', { ignoreCache: true }); await waitReady(); await sleep(350);
R.save = await ev(`({unlocked:__GAME__.save.unlocked,completed:__GAME__.save.completed,
  settings:__GAME__.save.settings,musicLabel:document.getElementById('val-music').textContent})`);
R.offline = await ev(`(()=>{const xs=performance.getEntriesByType('resource').map(e=>e.name)
  .filter(u=>/^https?:/.test(u)&&!u.startsWith(location.origin));return {external:xs.slice(0,5),count:xs.length};})()`);
R.cssSafeArea = await ev(`(()=>{const t=[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules].map(r=>r.cssText)}catch(e){return []}}).join(' ');
  return ['top','bottom','left','right'].every(k=>t.includes('safe-area-inset-'+k));})()`);
collect();
fs.writeFileSync('build/qa-101-report.json', JSON.stringify(R, null, 2));
console.log(JSON.stringify({
  objectives: R.objectives.map(o => ({ i: o.level, ok: o.nonEmpty && o.matches && o.guardKeepsText, changed: o.changedObjective })),
  solve: R.solve.map(s => `${s.level}:${s.state}:${s.progressBar}`),
  controls: R.controls, layout: R.layout.map(l => `${l.size}:${l.pass}`),
  save: R.save, offline: R.offline, cssSafeArea: R.cssSafeArea,
  exceptions: R.exceptions.length, consoleErrors: R.consoleErrors.length
}, null, 2));
ws.close();
