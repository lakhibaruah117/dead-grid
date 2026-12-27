// The installed app keeps itself up to date. It looks at a list of files on the net, fetches only what has changed, and hands it to the app.
// The new files are used from the next start on. If a new version does not reach the title screen, the app goes back to the one it came with.
const HOST = 'https://raw.githubusercontent.com/lakhibaruah117/dead-grid/main/', kind = self.__app;
const ask = kind === 'ios' ? m => webkit.messageHandlers.upd.postMessage(m) : async m => app.upd(m.op, m.path ?? '', m.data ?? '', !!m.more);
let T; const crc = u => { T ??= Uint32Array.from({ length: 256 }, (_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xEDB88320 ^ i >>> 1 : i >>> 1; return i; }); let c = -1; for (let i = 0; i < u.length; i++) c = T[(c ^ u[i]) & 255] ^ c >>> 8; return ((c ^ -1) >>> 0).toString(16).padStart(8, '0'); };
const b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(b); });
const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(url, tries = 3) { for (let t = 0; ; t++) try { const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw Error(r.status); return r; } catch (e) { if (t + 1 >= tries || /^404$/.test(e.message)) throw e; await wait(1500 * (t + 1)); } }
export const state = { on: false, v: 0, mb: 0, got: 0, ready: false, none: false };
export async function update(show = () => { }) {
  if (!kind || state.on) return state; state.on = true;
  try {
    await ask({ op: 'fine' }); const mine = await (await fetch('files.json')).json(), net = await (await get(HOST + 'files.json?' + Date.now(), 2)).json(), bad = +(await ask({ op: 'bad' }) || 0); state.v = net.v;
    if (!(net.v > mine.v) || net.v === bad || net.shell > mine.shell) { state.none = true; state.old = net.shell > mine.shell; show(state); return state; }
    const L = Object.keys(net.files).filter(k => !/^index\.(ios|android)$/.test(k) && String(net.files[k]) !== String(mine.files[k])), ix = 'index.' + kind; if (String(net.files[ix]) !== String(mine.files[ix])) L.push('index.html');
    const info = k => net.files[k === 'index.html' ? ix : k]; state.mb = L.reduce((a, k) => a + info(k)[1], 0) / 1048576; await ask({ op: 'begin', path: String(net.v) }); show(state);
    for (const k of L) { const [sum, size] = info(k), u = HOST + (k === 'index.html' ? ix + '.html' : k) + '?' + sum; for (let t = 0; ; t++) { const b = await (await get(u)).arrayBuffer(), a = new Uint8Array(b); if (a.length === size && crc(a) === sum) { const S = 1572864; for (let i = 0; i < size || !i; i += S) { const o = await ask({ op: 'put', path: k, data: await b64(new Blob([a.subarray(i, i + S)])), more: i > 0 }); if (!o) throw Error('no room for ' + k); } break; } if (t > 1) throw Error('damaged ' + k); await wait(800); } state.got += size / 1048576; show(state); await wait(30); }
    const own = new Blob([JSON.stringify(net)]); if (!await ask({ op: 'put', path: 'files.json', data: await b64(own), more: false })) throw Error('list'); if (!await ask({ op: 'done' })) throw Error('done'); state.ready = true;
  } catch (e) { state.err = e?.message ?? String(e); state.on = false; }
  show(state); return state;
}
export const restart = () => ask({ op: 'restart' });
