const t = (await (await fetch('http://127.0.0.1:9222/json')).json()).find(x => x.type === 'page' && x.url.includes('index.html'));
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let n = 0; const p = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && p.has(m.id)) { p.get(m.id)(m); p.delete(m.id); }
  else if (['Runtime.exceptionThrown','Runtime.consoleAPICalled','Log.entryAdded'].includes(m.method))
    console.log(m.method, JSON.stringify(m.params).slice(0, 900)); };
const send = (method, params={}) => new Promise(r => { const id=++n; p.set(id,r); ws.send(JSON.stringify({id,method,params})); });
await send('Runtime.enable'); await send('Log.enable');
await new Promise(r => setTimeout(r, 1500));
const r = await send('Runtime.evaluate', { expression: `({ready:window.__GAME_READY__, game:!!window.__GAME__, boot:document.getElementById('load-bar')?.style.width})`, returnByValue: true });
console.log('STATE', JSON.stringify(r.result));
ws.close();
