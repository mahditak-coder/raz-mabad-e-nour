// QA واقعی با Chromium headless از طریق CDP — هر نتیجه از اجرای واقعی گرفته میشود
import fs from 'node:fs';

const targets = await (await fetch('http://127.0.0.1:9222/json')).json();
const page = targets.find(t => t.type === 'page' && t.url.includes('index.html'));
if (!page) { console.error('no page target'); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const pending = new Map(); const events = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else events.push(m);
};
const send = (method, params = {}) => new Promise(res => {
  const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params }));
});
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(String(r.result.exceptionDetails.exception?.description).slice(0, 400));
  return r.result?.result?.value;
}
const sleep = ms => ev(`new Promise(r=>setTimeout(()=>r(1),${ms}))`);
const bar = () => ev(`document.getElementById('obj-bar').style.width`);
async function waitReady() {
  for (let i = 0; i < 80; i++) {
    try { if (await ev('window.__GAME_READY__ === true')) return; } catch (e) { /* بارگذاری */ }
    await sleep(100);
  }
  throw new Error('game never became ready');
}
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await waitReady(); await sleep(700);

const report = { started: new Date().toISOString(), consoleErrors: [], exceptions: [], levels: [], solve: [], input: {} };
function collect() {
  for (const e of events) {
    if (e.method === 'Runtime.exceptionThrown')
      report.exceptions.push(String(e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text).slice(0, 400));
    if (e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error')
      report.consoleErrors.push(e.params.args.map(a => a.value ?? a.description ?? '').join(' ').slice(0, 300));
    if (e.method === 'Log.entryAdded' && e.params.entry.level === 'error' &&
        !String(e.params.entry.text).includes('favicon'))
      report.consoleErrors.push('log: ' + String(e.params.entry.text).slice(0, 300));
  }
  events.length = 0;
}
collect();
report.checks = {
  ready: await ev('window.__GAME_READY__ === true'),
  state: await ev('__GAME__.state'),
  canvas: await ev(`(()=>{const c=document.getElementById('game-canvas');return {w:c.width,h:c.height};})()`),
  webgl: await ev(`new Promise(res=>{const g=__GAME__,gl=g.stage.renderer.getContext();let n=0;
    const tick=()=>{if(!gl.isContextLost()||n++>40)return res({version:gl.getParameter(gl.VERSION),
      lost:gl.isContextLost(),calls:g.stage.renderer.info.render.calls,triangles:g.stage.renderer.info.render.triangles,
      error:gl.getError()});setTimeout(tick,50);};tick();})`)
};

for (let i = 0; i < 5; i++) {
  await ev(`__GAME__.loadLevel(${i})`); await sleep(500);
  report.levels.push(await ev(`(()=>{const g=__GAME__,L=g.level;return {index:g.index,name:L.name,state:g.state,
    interact:L.interactables.length,regions:L.regions.length,walls:L.walls.length,
    triangles:g.stage.renderer.info.render.triangles,calls:g.stage.renderer.info.render.calls,
    objective:document.getElementById('obj-text').textContent};})()`));
}

// حل واقعی هر معما با فراخوانی همان تعاملهایی که بازیکن انجام میدهد
const solveScripts = [
  `(()=>{const g=__GAME__,a=g.level.interactables;a[0].fn();a[1].fn();a[2].fn();a[3].fn();
    g.player.position.set(0,0,-15.8);return 1;})()`,
  `(()=>{const g=__GAME__,a=g.level.interactables;for(let k=0;k<3;k++)a[0].fn();
    for(let k=0;k<4;k++)a[1].fn();g.player.position.set(0,0,-13.4);return 1;})()`,
  `(()=>{const g=__GAME__,a=g.level.interactables;a[a.length-1].fn();
    g.player.position.set(0,0,-15.8);return 1;})()`,
  `(()=>{const g=__GAME__,a=g.level.interactables;a[4].fn();a[1].fn();a[3].fn();a[0].fn();a[2].fn();
    g.player.position.set(0,0,-13.4);return 1;})()`,
  null // مرحلهٔ پنجم در ادامه
];
for (let i = 0; i < 5; i++) {
  await ev(`__GAME__.loadLevel(${i})`); await sleep(250);
  if (i < 4) await ev(solveScripts[i]);
  else {
    await ev(`(()=>{const a=__GAME__.level.interactables;for(let k=0;k<3;k++)a[3].fn();return 1;})()`);
    await sleep(250);
    await ev(`(()=>{const a=__GAME__.level.interactables;a[4].fn();a[5].fn();a[6].fn();return 1;})()`);
    await sleep(250);
    await ev(`(()=>{const a=__GAME__.level.interactables;a[7].fn();a[8].fn();
      a[2].fn();a[0].fn();a[1].fn();__GAME__.player.position.set(0,0,-17.2);return 1;})()`);
  }
  await sleep(900);
  report.solve.push({ level: i, state: await ev('__GAME__.state'),
    objective: await ev(`document.getElementById('obj-text').textContent`),
    progressBar: await bar(),
    ended: await ev(`__GAME__.state === 'complete' || __GAME__.state === 'victory'`),
    endingText: await ev(`document.getElementById('ending-text').textContent`) });
}

// ورودی لمسی_real: جوی استیک سمت چپ و دوربین سمت راست
await ev('__GAME__.loadLevel(0)'); await sleep(300);
report.input.joyRect = await ev(`(()=>{const r=document.getElementById('joy-zone').getBoundingClientRect();
  return {x:r.x,y:r.y,w:r.width,h:r.height};})()`);
const jr = report.input.joyRect;
const before = await ev(`({yaw:__GAME__.input.yaw,mx:__GAME__.input.move.x})`);
await send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[{x:900,y:350,id:1}] });
await send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:[{x:1000,y:380,id:1}] });
await send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
const jx = jr.x + jr.w * .5, jy = jr.y + jr.h * .5;
await send('Input.dispatchTouchEvent', { type:'touchStart', touchPoints:[{x:jx,y:jy,id:2}] });
await send('Input.dispatchTouchEvent', { type:'touchMove', touchPoints:[{x:jx+38,y:jy-12,id:2}] });
const during = await ev(`({yaw:__GAME__.input.yaw,mx:__GAME__.input.move.x})`);
await send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints:[] });
report.input.before = before; report.input.during = during;
report.input.cameraChanged = Math.abs(before.yaw - during.yaw) > .01;
report.input.joystickChanged = Math.abs(during.mx) > .05;

await ev('__GAME__.quit()'); await sleep(400);
await screenshot('build/qa-menu.png');
await ev('__GAME__.loadLevel(0)'); await sleep(700); await screenshot('build/qa-level1.png');
await ev('__GAME__.loadLevel(1)'); await sleep(700); await screenshot('build/qa-level2.png');
await ev('__GAME__.loadLevel(2)'); await sleep(700); await screenshot('build/qa-level3.png');
await ev('__GAME__.loadLevel(3)'); await sleep(700); await screenshot('build/qa-level4.png');
await ev('__GAME__.loadLevel(4)'); await sleep(700); await screenshot('build/qa-level5.png');
async function screenshot(path) {
  const r = await send('Page.captureScreenshot', { format:'png' });
  if (r.result?.data) fs.writeFileSync(path, Buffer.from(r.result.data, 'base64'));
}
collect();
report.finished = new Date().toISOString();
fs.writeFileSync('build/qa-report.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify({ checks: report.checks, exceptions: report.exceptions.length,
  consoleErrors: report.consoleErrors.length,
  levels: report.levels.map(l => `${l.name}/${l.state}/${l.triangles}`),
  solve: report.solve.map(s => `${s.level}:${s.state}:${s.progressBar}`),
  input: report.input }, null, 2));
ws.close();
