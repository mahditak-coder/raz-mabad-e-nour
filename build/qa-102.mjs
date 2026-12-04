// QA 1.0.2 — مشاهدات واقعی CDP (PASS بدون اجرا صادر نمیشود)
import fs from 'node:fs';
const T=(await (await fetch('http://127.0.0.1:9222/json')).json()).find(x=>x.type==='page'&&x.url.includes('index.html'));
if(!T){console.error('no page');process.exit(1);}
const ws=new WebSocket(T.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
let n=0;const p=new Map();const evs=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&p.has(m.id)){p.get(m.id)(m);p.delete(m.id);}else evs.push(m);};
const send=(me,pa={})=>new Promise(r=>{const id=++n;p.set(id,r);ws.send(JSON.stringify({id,method:me,params:pa}));});
async function ev(x){const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});
 if(r.result?.exceptionDetails)throw new Error(String(r.result.exceptionDetails.exception?.description).slice(0,400));
 return r.result?.result?.value;}
const sleep=ms=>ev(`new Promise(r=>setTimeout(()=>r(1),${ms}))`);
async function ready(){for(let i=0;i<90;i++){try{if(await ev('window.__GAME_READY__===true'))return;}catch(e){}await sleep(100);}throw Error('not ready');}
await send('Runtime.enable');await send('Log.enable');await send('Page.enable');await ready();await sleep(500);
const R={version:'1.0.2',started:new Date().toISOString(),exceptions:[],consoleErrors:[],objectives:[],
  solve:[],systems:{},controls:{},layout:[],save:{},offline:{}};
function collect(){
 for(const e of evs){
  if(e.method==='Runtime.exceptionThrown')R.exceptions.push(String(e.params.exceptionDetails.exception?.description||e.params.exceptionDetails.text).slice(0,400));
  if(e.method==='Runtime.consoleAPICalled'&&e.params.type==='error')R.consoleErrors.push(e.params.args.map(a=>a.value??a.description??'').join(' ').slice(0,300));
  if(e.method==='Log.entryAdded'&&e.params.entry.level==='error'&&!String(e.params.entry.text).includes('favicon'))R.consoleErrors.push('log:'+String(e.params.entry.text).slice(0,200));
 } evs.length=0;
}
const call=(x,z,times=1,part='')=>`(()=>{const a=__GAME__.level.interactables.find(q=>Math.abs(q.pos.x-(${x}))<.25&&Math.abs(q.pos.z-(${z}))<.25${part?`&&q.label.includes('${part}')`:''});
 if(!a)return 'missing:${x},${z}';for(let k=0;k<${times};k++)a.fn();return a.label;})()`;
const pos=(x,z)=>`__GAME__.player.position.set(${x},0,${z})`;

// ۱. اهداف اولیه
for(let i=0;i<5;i++){
 await ev(`__GAME__.loadLevel(${i})`);await sleep(220);
 const o=await ev(`({text:__GAME__.ui.objectiveText(),chip:document.getElementById('chip-num').textContent,name:document.getElementById('chip-name').textContent})`);
 await ev(`__GAME__.ui.objective('—')`);
 R.objectives.push({i,...o,nonEmpty:!!o.text&&o.text!=='—',guard:o.text===await ev('__GAME__.ui.objectiveText()'),chip:o.chip==='۰۱۲۳۴۵۶۷۸۹'[i+1]});
}

// ۲. حل کامل هر مرحله
const seqs=[
 [call(8,2),call(-8,2),call(0,-8),call(5,8),call(-5,8),call(0,10),
  call(-2,-2.5),call(0,-2.5,2),call(2,-2.5,3),pos(0,-15.6)],
 [call(0,10),call(-7,-4),call(-6,6),call(6,6),pos(0,-13.2)],
 [call(-7,6),call(0,-7),call(7,6),call(-3,-2),call(0,-2,2),call(3,-2,3),pos(0,-13.2)],
 [call(0,12.3),call(2,3),call(-6,3),call(6,3),pos(0,-12.2)],
 null
];
for(let i=0;i<5;i++){
 await ev(`__GAME__.loadLevel(${i})`);await sleep(220);
 const r={level:i};
 if(i<4){for(const s of seqs[i]){const v=await ev(s);if(String(v).startsWith('missing'))r.missing=v;}}
 else{
  await ev(call(0,11));await ev('__GAME__.ui.hideModal();__GAME__.input.enabled=true');
  await ev(call(-8,6));
  await ev(call(-3,9));await ev(call(3,9));
  await ev(call(-3,-2));await ev(call(0,-2,2));await ev(call(3,-2,3));
  await ev(call(7,-8));await ev(call(-7,-8));await ev(call(0,-8));
  r.coreEnabled=await ev(`__GAME__.level.interactables.find(a=>a.label.includes('ایمن قلب')).enabled`);
  await ev(call(0,8.5));
 }
 await sleep(i===4?2800:700);
 r.state=await ev('__GAME__.state');r.objective=await ev('__GAME__.ui.objectiveText()');
 r.progress=await ev(`document.getElementById('obj-bar').style.width`);
 r.journal=(await ev('__GAME__.save.journal.length'));r.ended=r.state==='complete'||r.state==='victory';
 R.solve.push(r);
}

// ۳. سیستمها: اسکن، بررسی، پرش، راهنمای سهسطحی، دفترچه
await ev('__GAME__.loadLevel(0)');await sleep(220);
await ev(pos(8,4));await sleep(100);
R.systems.scanAvailable=await ev(`document.getElementById('btn-scan').classList.contains('available')`);
await ev(`__GAME__.save.journal=[]`);
await ev('__GAME__.scan()');await sleep(120);
R.systems.scan={addedClue:await ev(`__GAME__.save.journal.includes('c11')`),
 toast:await ev(`document.getElementById('toast').textContent`)};
await ev(pos(5,9));await sleep(100);await ev(`__GAME__.save.journal=[]`);
await ev('__GAME__.inspect()');await sleep(100);
R.systems.inspect={addedClue:await ev(`__GAME__.save.journal.includes('c11')`)};
await ev('__GAME__.jump()');
R.systems.jump={vy:await ev('__GAME__.vel.y'),state:await ev('__GAME__.player.userData.state')};
const hints=[];for(let k=0;k<3;k++){await ev('__GAME__.hint()');hints.push(await ev(`document.getElementById('toast').textContent`));}
R.systems.hints={hints,step:await ev('__GAME__.hintStep[0]'),progressive:new Set(hints).size===3};
await ev('__GAME__.openJournal()');await sleep(120);
R.systems.journal={open:await ev(`document.getElementById('journal').classList.contains('active')`),
 tabs:await ev(`document.querySelectorAll('.journal-tab').length`),
 entries:await ev(`document.querySelectorAll('.journal-entry').length`)};
await ev('__GAME__.ui.show("none");__GAME__.state="playing";__GAME__.input.enabled=true');

// ۴. کنترلها و تنظیمات
await ev('__GAME__.loadLevel(0)');await sleep(180);
const click=async(x,y)=>{await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
 await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1});};
const rect=id=>ev(`(()=>{const r=document.getElementById('${id}').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};})()`);
const jr=await rect('joy-zone'),jx=jr.x+jr.w/2,jy=jr.y+jr.h/2;
const b=await ev(`({yaw:__GAME__.input.yaw,mx:__GAME__.input.move.x})`);
await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:jx+18,y:jy,id:1},{x:1000,y:330,id:2}]});
await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:jx+30,y:jy-10,id:1},{x:1060,y:370,id:2}]});
const d=await ev(`({yaw:__GAME__.input.yaw,mx:__GAME__.input.move.x})`);
await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
R.controls.multiTouch={camera:Math.abs(d.yaw-b.yaw)>.01,joy:Math.abs(d.mx)>.05};
const yr=await ev('__GAME__.input.yaw');
await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:300,y:200,id:3}]});
await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:390,y:240,id:3}]});
await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
R.controls.leftIgnored=Math.abs((await ev('__GAME__.input.yaw'))-yr)<1e-6;
await ev('__GAME__.pause()');await sleep(100);
R.controls.pause={state:await ev('__GAME__.state'),disabled:await ev('!__GAME__.input.enabled')};
await ev('__GAME__.resume()');await sleep(100);
R.controls.resume={state:await ev('__GAME__.state'),enabled:await ev('__GAME__.input.enabled'),zero:await ev('__GAME__.input.move.x===0')};
await ev(`__GAME__.setting('sens',140);__GAME__.setting('invertY',true);__GAME__.setting('ctrlSize',120);__GAME__.setting('ctrlAlpha',70);__GAME__.setting('speed',120)`);
R.controls.settings={sens:await ev('__GAME__.input.sens'),invert:await ev('__GAME__.input.invertY'),
 scale:await ev(`getComputedStyle(document.documentElement).getPropertyValue('--ctrl-scale').trim()`),
 alpha:await ev(`getComputedStyle(document.documentElement).getPropertyValue('--ctrl-alpha').trim()`),
 speed:await ev('__GAME__.input.speedScale')};
await ev(`__GAME__.setting('sens',100);__GAME__.setting('invertY',false);__GAME__.setting('ctrlSize',100);__GAME__.setting('ctrlAlpha',85);__GAME__.setting('speed',100)`);

// ۵. چیدمان در شش اندازه
for(const [w,h] of [[720,360],[800,360],[854,393],[915,412],[960,440],[1280,720]]){
 await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:true});
 await ev('__GAME__.loadLevel(0)');await sleep(140);await ev(pos(8,4));await sleep(120);
 const m=await ev(`(()=>{const g=id=>{const e=document.getElementById(id)||document.querySelector('.'+id),r=e.getBoundingClientRect();return {x:r.x,y:r.y,r:r.right,b:r.bottom,w:r.width,h:r.height};};
  const o=g('objective-card'),j=g('joy-zone'),i=g('btn-interact'),p=g('btn-pause'),a=g('btn-scan'),t=g('toast'),tx=g('obj-text');
  const hit=(x,y)=>x.x<y.r&&y.x<x.r&&x.y<y.b&&y.y<x.b,inside=x=>x.x>=-1&&x.y>=-1&&x.r<=innerWidth+1&&x.b<=innerHeight+1;
  return {allInside:[o,j,i,p,a,t].every(inside),joySquare:Math.abs(j.w-j.h)<2,
   joyInter:hit(j,i),objPause:hit(o,p),scanInter:hit(a,i),
   textFits:document.getElementById('obj-text').scrollWidth<=document.getElementById('obj-text').clientWidth+2,
   textHeight:document.getElementById('obj-text').scrollHeight<=document.getElementById('obj-text').clientHeight+2};})()`);
 R.layout.push({size:`${w}×${h}`,...m,pass:m.allInside&&m.joySquare&&!m.joyInter&&!m.objPause&&!m.scanInter&&m.textFits&&m.textHeight});
 if(w===720||w===1280){const ss=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync(`build/qa102-hud-${w}.png`,Buffer.from(ss.result.data,'base64'));}
}
await send('Emulation.clearDeviceMetricsOverride');

// ۶. مهاجرت ذخیره و آفلاین
await ev(`localStorage.removeItem('temple_of_light_save_v2');localStorage.setItem('temple_of_light_save_v1',JSON.stringify({unlocked:2,completed:[0,1],settings:{music:55,sfx:80,sens:100,quality:'high'}}))`);
await send('Page.reload',{ignoreCache:true});await ready();await sleep(350);
R.save=await ev(`({unlocked:__GAME__.save.unlocked,completed:__GAME__.save.completed,
 journal:Array.isArray(__GAME__.save.journal),oldKept:!!localStorage.getItem('temple_of_light_save_v1'),
 settings:__GAME__.save.settings})`);
R.offline=await ev(`(()=>{const xs=performance.getEntriesByType('resource').map(e=>e.name).filter(u=>/^https?:/.test(u)&&!u.startsWith(location.origin));return {count:xs.length,sample:xs.slice(0,3)};})()`);
collect();
fs.writeFileSync('build/qa-102-report.json',JSON.stringify(R,null,2));
console.log(JSON.stringify({objectives:R.objectives.map(o=>`${o.i}:${o.nonEmpty&&o.guard&&o.chip}`),
 solve:R.solve.map(s=>`${s.level}:${s.state}:${s.progress}:j${s.journal}`),systems:R.systems,
 controls:R.controls,layout:R.layout.map(l=>`${l.size}:${l.pass}`),save:R.save,offline:R.offline,
 exceptions:R.exceptions.length,consoleErrors:R.consoleErrors.length},null,2));
ws.close();
