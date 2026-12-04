const t=(await (await fetch('http://127.0.0.1:9222/json')).json()).find(x=>x.type==='page');
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let n=0;const p=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}};
const send=(me,pa={})=>new Promise(r=>{const id=++n;p.set(id,r);ws.send(JSON.stringify({id,method:me,params:pa}))});
async function ev(x){const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});return r.result?.result?.value}
await send('Page.navigate',{url:'http://127.0.0.1:8899/build/minimal.html'});
for(let i=0;i<50;i++){if(await ev('window.__MINIMAL_READY__===true'))break;await new Promise(r=>setTimeout(r,100))}
for(let i=0;i<6;i++){console.log(i,JSON.stringify(await ev('({n:window.__N__,gl:window.__GL__})')));await new Promise(r=>setTimeout(r,500))}
ws.close();
