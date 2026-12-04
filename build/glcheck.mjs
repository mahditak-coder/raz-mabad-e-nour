import fs from 'node:fs';
const t = (await (await fetch('http://127.0.0.1:9222/json')).json()).find(x => x.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n=0; const p=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}};
const send=(method,params={})=>new Promise(r=>{const id=++n;p.set(id,r);ws.send(JSON.stringify({id,method,params}))});
async function ev(x){const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});
 if(r.result?.exceptionDetails)return 'ERR '+r.result.exceptionDetails.exception?.description?.slice(0,200);return r.result?.result?.value}
const sleep=ms=>ev(`new Promise(r=>setTimeout(()=>r(1),${ms}))`);
await ev('__GAME__.loadLevel(0)');
for(let k=0;k<8;k++){
  const s=await ev(`(()=>{const gl=__GAME__.stage.renderer.getContext();return {lost:gl.isContextLost(),err:gl.getError(),ver:gl.getParameter(gl.VERSION),calls:__GAME__.stage.renderer.info.render.calls,tri:__GAME__.stage.renderer.info.render.triangles};})()`);
  console.log(k,JSON.stringify(s));
  if(!s.lost){const r=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('build/gl-ok.png',Buffer.from(r.result.data,'base64'));console.log('captured');break}
  await sleep(500);
}
ws.close();
