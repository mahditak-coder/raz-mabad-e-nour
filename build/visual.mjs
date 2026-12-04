import fs from 'node:fs';
const t = (await (await fetch('http://127.0.0.1:9222/json')).json()).find(x => x.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let n=0; const p=new Map(); ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id)}};
const send=(method,params={})=>new Promise(r=>{const id=++n;p.set(id,r);ws.send(JSON.stringify({id,method,params}))});
async function ev(x){const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});
 if(r.result?.exceptionDetails)return 'ERR '+r.result.exceptionDetails.exception?.description?.slice(0,200);return r.result?.result?.value}
const sleep=ms=>ev(`new Promise(r=>setTimeout(()=>r(1),${ms}))`);
await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument',{source:`try{localStorage.setItem('temple_of_light_save_v1',JSON.stringify({unlocked:4,completed:[0,1,2,3],settings:{music:0,sfx:0,sens:100,quality:'low'}}))}catch(e){}`});
await send('Page.navigate',{url:'http://127.0.0.1:8899/index.html'});
for(let i=0;i<60;i++){if(await ev('window.__GAME_READY__===true'))break;await sleep(100)}
for(const [lv,name] of [[0,'l1'],[1,'l2'],[2,'l3'],[3,'l4'],[4,'l5']]){
  await ev(`__GAME__.loadLevel(${lv})`); await sleep(350);
  const s=await ev(`(()=>{const gl=__GAME__.stage.renderer.getContext();return {lost:gl.isContextLost(),ver:gl.getParameter(gl.VERSION),tri:__GAME__.stage.renderer.info.render.triangles,calls:__GAME__.stage.renderer.info.render.calls};})()`);
  console.log(name,JSON.stringify(s));
  const r=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync('build/visual-'+name+'.png',Buffer.from(r.result.data,'base64'));
}
ws.close();
