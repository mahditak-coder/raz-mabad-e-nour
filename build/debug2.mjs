const t = (await (await fetch('http://127.0.0.1:9222/json')).json()).find(x => x.type === 'page' && x.url.includes('index.html'));
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n=0; const p=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id);}};
const send=(method,params={})=>new Promise(r=>{const id=++n;p.set(id,r);ws.send(JSON.stringify({id,method,params}));});
async function ev(x){const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});
 if(r.result?.exceptionDetails)return 'ERR '+r.result.exceptionDetails.exception?.description?.slice(0,300);return r.result?.result?.value;}
const wait=ms=>ev(`new Promise(r=>setTimeout(()=>r(1),${ms}))`);

await ev('__GAME__.loadLevel(1)'); await wait(250);
console.log('L2 acts', await ev(`__GAME__.level.interactables.map(a=>[a.pos.x,a.pos.z])`));
console.log('L2 taps', await ev(`(()=>{const a=__GAME__.level.interactables;for(let i=0;i<3;i++)a[0].fn();for(let i=0;i<4;i++)a[1].fn();return a.length;})()`));
await wait(600);
console.log('L2 after', await ev(`JSON.stringify({p:__GAME__.level.progress,obj:document.getElementById('obj-text').textContent,beams:__GAME__.level.root.children.filter(o=>o.geometry?.type==='CylinderGeometry'&&o.visible).length})`));

await ev('__GAME__.loadLevel(3)'); await wait(250);
console.log('L4 acts', await ev(`__GAME__.level.interactables.map(a=>[a.pos.x,a.pos.z])`));
console.log('L4 seq', await ev(`(()=>{const a=__GAME__.level.interactables;a[4].fn();a[1].fn();a[3].fn();a[0].fn();a[2].fn();return JSON.stringify({has:__GAME__.level.hasOrb,items:__GAME__.items});})()`));
await wait(600);
console.log('L4 after', await ev(`JSON.stringify({p:__GAME__.level.progress,obj:document.getElementById('obj-text').textContent})`));

await ev('__GAME__.loadLevel(4)'); await wait(250);
console.log('L5 acts', await ev(`__GAME__.level.interactables.map(a=>[a.pos.x,a.pos.z])`));
console.log('L5 mirror taps', await ev(`(()=>{const a=__GAME__.level.interactables;for(let i=0;i<3;i++)a[0].fn();return 1;})()`));
await wait(700);
console.log('L5 ready', await ev(`JSON.stringify({f1:__GAME__.level.f1ready,p:__GAME__.level.progress})`));
ws.close();
