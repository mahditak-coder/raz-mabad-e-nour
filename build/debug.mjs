const t = (await (await fetch('http://127.0.0.1:9222/json')).json()).find(x => x.type === 'page' && x.url.includes('index.html'));
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n = 0; const p = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id); } };
const send = (method, params={}) => new Promise(r => { const id=++n; p.set(id,r); ws.send(JSON.stringify({id,method,params})); });
async function ev(x) { const r = await send('Runtime.evaluate', { expression: x, awaitPromise:true, returnByValue:true });
  if (r.result?.exceptionDetails) return 'ERR ' + r.result.exceptionDetails.exception?.description?.slice(0,300);
  return r.result?.result?.value; }

console.log('element @90,620:', await ev(`document.elementFromPoint(90,620)?.id || document.elementFromPoint(90,620)?.className`));
console.log('joy zone rect:', await ev(`JSON.stringify(document.getElementById('joy-zone').getBoundingClientRect())`));
console.log('state:', await ev(`__GAME__.state`));
console.log('L1 after load:', await ev(`(()=>{__GAME__.loadLevel(0);const L=__GAME__.level;return JSON.stringify(L.interactables.map(a=>({p:[a.pos.x,a.pos.z],en:a.enabled,label:a.label})));})()`));
console.log('fire1:', await ev(`(()=>{const L=__GAME__.level,a=L.interactables;a[0].fn();return JSON.stringify({on:L.progress});})()`));
console.log('fire2:', await ev(`(()=>{const L=__GAME__.level,a=L.interactables;a[1].fn();return JSON.stringify({on:L.progress});})()`));
console.log('orb:', await ev(`(()=>{const L=__GAME__.level,a=L.interactables;a[2].fn();return JSON.stringify({on:L.progress,has:L.hasOrb});})()`));
console.log('seal:', await ev(`(()=>{const L=__GAME__.level,a=L.interactables;a[3].fn();return JSON.stringify({on:L.progress,sealed:L.sealed});})()`));
console.log('after 1s:', await ev(`new Promise(r=>setTimeout(()=>r(JSON.stringify({state:__GAME__.state,p:__GAME__.player.position.z,progress:__GAME__.level.progress})),1000))`));
await send('Input.dispatchMouseEvent', { type:'mousePressed', x:90, y:620, button:'left', buttons:1, clickCount:1 });
await send('Input.dispatchMouseEvent', { type:'mouseMoved', x:135, y:620, button:'left', buttons:1 });
console.log('mouse joy:', await ev(`JSON.stringify(__GAME__.input.move)`));
await send('Input.dispatchMouseEvent', { type:'mouseReleased', x:135, y:620, button:'left', buttons:0, clickCount:1 });
ws.close();
