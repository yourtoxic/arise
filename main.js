const { app, BrowserWindow, ipcMain, Menu, Tray, nativeImage, Notification, session, dialog, shell } = require('electron');
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
let autoUpdater = null; try { autoUpdater = require('electron-updater').autoUpdater; } catch {}
if (process.env.APPIMAGE) app.commandLine.appendSwitch('no-sandbox');
app.commandLine.appendSwitch('disable-features', 'IntensiveWakeUpThrottling');
app.commandLine.appendSwitch('disable-renderer-backgrounding'); app.commandLine.appendSwitch('disable-background-timer-throttling');
let win = null;
const APP_ID = (() => { try { return (require('./package.json').build || {}).appId || 'com.arise.app'; } catch { return 'com.arise.app'; } })();
if (process.platform === 'win32') app.setAppUserModelId(app.isPackaged ? APP_ID : process.execPath);
const file = () => path.join(app.getPath('userData'), 'arise.json');
const kf = () => path.join(app.getPath('userData'), 'arise-key.json');
const SYS = 'You are a supportive productivity coach inside the ARISE app. Use only the data given. Never shame the user. Be concise, concrete and realistic. Plain text only.';
let MAXTOK = 1200;
const SYS_CHAT = 'You are the AI assistant inside ARISE (its name is given in APP DATA), a Solo Leveling style productivity app. You have READ-ONLY access to the APP DATA below. Answer using only that data. Never invent numbers, names or facts. The person you talk to is the one named under USER in APP DATA; your own name is under ASSISTANT. If something is not in the data, say you do not have it. You cannot change anything in the app: if an action would help, tell the user which button to press and let them decide. Be supportive, never shaming. Use short Markdown (bold, lists). Reply in the language the user writes in.';
const readKeys = () => { try { const j = JSON.parse(fs.readFileSync(kf(), 'utf8')); return j.keys || (j.k ? { anthropic: j.k } : {}); } catch { return {}; } };
const flags = k => Object.fromEntries(Object.keys(PROV).map(p => [p, !!k[p]]));
const oa = (name, url, nokey) => ({ name, nokey, url: () => url,
  req: (k, m, msgs, sys) => ({ h: k ? { authorization: 'Bearer ' + k } : {}, b: { model: m, max_tokens: MAXTOK, messages: [{ role: 'system', content: sys }, ...msgs] } }),
  out: j => (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '' });
const PROV = {
  anthropic: { name: 'Anthropic', url: () => 'https://api.anthropic.com/v1/messages',
    req: (k, m, msgs, sys) => ({ h: { 'x-api-key': k, 'anthropic-version': '2023-06-01' }, b: { model: m, max_tokens: MAXTOK, system: sys, messages: msgs } }),
    out: j => (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n') },
  gemini: { name: 'Gemini', url: m => `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`,
    req: (k, m, msgs, sys) => ({ h: { 'x-goog-api-key': k }, b: { systemInstruction: { parts: [{ text: sys }] }, contents: msgs.map(x => ({ role: x.role === 'assistant' ? 'model' : 'user', parts: [{ text: x.content }] })) } }),
    out: j => ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).map(p => p.text || '').join('\n') },
  deepseek: oa('DeepSeek', 'https://api.deepseek.com/chat/completions'),
  groq: oa('Groq', 'https://api.groq.com/openai/v1/chat/completions'),
  openrouter: oa('OpenRouter', 'https://openrouter.ai/api/v1/chat/completions'),
  mistral: oa('Mistral', 'https://api.mistral.ai/v1/chat/completions'),
  cerebras: oa('Cerebras', 'https://api.cerebras.ai/v1/chat/completions'),
  nvidia: oa('NVIDIA', 'https://integrate.api.nvidia.com/v1/chat/completions'),
  ollama: oa('Ollama', 'http://localhost:11434/v1/chat/completions', true)
};
async function callAI(p, model, sys, msgs) {
  const P = PROV[p], k = readKeys()[p];
  if (!P) return { ok: false, error: 'Unknown provider.' };
  if (!k && !P.nokey) return { ok: false, error: `Add a ${P.name} API key first.` };
  if (!/^[\w.\-\/:]{1,100}$/.test(model || '')) return { ok: false, error: 'Model name has invalid characters.' };
  const r = P.req(k, model, msgs, String(sys).slice(0, 16000));
  let last = 'Network error.';
  for (let i = 0; i < 2; i++) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 45000);
    try {
      const res = await fetch(P.url(model), { method: 'POST', signal: ac.signal, headers: { 'content-type': 'application/json', ...r.h }, body: JSON.stringify(r.b) });
      clearTimeout(to);
      if (res.ok) { const t = P.out(await res.json()).trim(); return t ? { ok: true, text: t } : { ok: false, error: 'Empty reply from ' + P.name + '. Try again or change model.' }; }
      let msg = ''; try { const j = await res.json(); msg = String((j.error && (j.error.message || j.error)) || '').slice(0, 160); } catch {}
      if (res.status === 401 || res.status === 403) return { ok: false, error: `${P.name} rejected the key (${res.status}). Use a key made for ${P.name}, not another provider. ${msg}` };
      if (res.status === 404) return { ok: false, error: `Model "${model}" not found at ${P.name}. Edit the model name. ${msg}` };
      if (res.status === 400) return { ok: false, error: `${P.name} rejected the request (400). ${msg}` };
      last = res.status === 429 ? `${P.name} rate limit or quota reached (429). ${msg}` : `${P.name} error ${res.status}. ${msg}`;
      if (res.status !== 429 && res.status < 500) return { ok: false, error: last };
    } catch (err) { clearTimeout(to); last = err.name === 'AbortError' ? 'Request timed out after 45 s.' : P.nokey ? 'Cannot reach Ollama. Start it (ollama serve) and pull the model.' : 'Network error. Check internet.'; }
    await new Promise(r2 => setTimeout(r2, 1200));
  }
  return { ok: false, error: last };
}
const readState = () => { try { return JSON.parse(fs.readFileSync(file(), 'utf8')); } catch { return null; } };
const writeState = s => { const t = file() + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, file()); };
let chain = Promise.resolve();
const serial = fn => { const p = chain.then(fn, fn); chain = p.catch(() => {}); return p; };
ipcMain.handle('load', () => readState());
ipcMain.handle('save', (e, s) => serial(async () => {
  const prev = readState(), done = Object.assign({}, prev && prev.__done, s && s.__done);
  s.__done = done; for (const q of s.quests || []) if (done[q.id] && q.status !== 'done') { q.status = 'done'; q.doneAt = done[q.id]; }
  writeState(s); return true;
}));
ipcMain.handle('questComplete', (e, id) => serial(async () => {
  const st = readState(); if (!st) return { ok: false, reason: 'nostate', msg: 'No saved data.' };
  const q = (st.quests || []).find(x => x.id === id); if (!q) return { ok: false, reason: 'missing', msg: 'Quest not found.' };
  st.__done = st.__done || {};
  if (st.__done[id] || q.status === 'done') return { ok: false, reason: 'done', msg: 'This quest is already completed.', doneAt: st.__done[id] || q.doneAt || Date.now() };
  if (!['active', 'review'].includes(q.status)) return { ok: false, reason: 'state', msg: 'This quest cannot be completed now.' };
  const now = Date.now(); if (q.start && now < new Date(q.start).getTime()) return { ok: false, reason: 'early', msg: 'This quest has not started yet.' };
  q.status = 'done'; q.doneAt = now; st.__done[id] = now; writeState(st); return { ok: true, doneAt: now };
}));
ipcMain.handle('reset', (e, fresh) => { try { const t = file() + '.tmp'; fs.writeFileSync(t, JSON.stringify(fresh)); fs.renameSync(t, file()); return true; } catch { return false; } });
ipcMain.handle('keys', () => flags(readKeys()));
ipcMain.handle('setKey', (e, p, k) => {
  if (!PROV[p]) return flags(readKeys());
  const keys = readKeys(); k = String(k || '').trim();
  if (k) keys[p] = k; else delete keys[p];
  fs.writeFileSync(kf(), JSON.stringify({ keys }), { mode: 0o600 }); return flags(keys);
});
ipcMain.handle('coach', (e, p, model, prompt) => callAI(p, model, SYS, [{ role: 'user', content: String(prompt).slice(0, 6000) }]));
ipcMain.handle('chat', (e, p, model, ctx, msgs, sys) => {
  const m = (Array.isArray(msgs) ? msgs : []).filter(x => x && (x.role === 'user' || x.role === 'assistant') && typeof x.content === 'string').slice(-14).map(x => ({ role: x.role, content: x.content.slice(0, 4000) }));
  while (m.length && m[0].role !== 'user') m.shift();
  if (!m.length) return { ok: false, error: 'Nothing to send.' };
  if (typeof sys === 'string' && sys) { MAXTOK = 4096; const r = callAI(p, model, sys.slice(0, 3000), m); MAXTOK = 1200; return r; } // task prompt (Vocu): own system prompt, longer reply
  return callAI(p, model, SYS_CHAT + '\n\nAPP DATA (read-only):\n' + String(ctx || '').slice(0, 14000), m);
});
const NET_OK = new Set(['api.aladhan.com', 'geocoding-api.open-meteo.com', 'ipwho.is']);
ipcMain.handle('net', async (e, url) => {
  let u; try { u = new URL(url); } catch { return { ok: false, error: 'Bad URL' }; }
  if (u.protocol !== 'https:' || !NET_OK.has(u.hostname)) return { ok: false, error: 'Host not allowed' };
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 15000);
  try { const r = await fetch(u, { signal: ac.signal, headers: { accept: 'application/json' } }); clearTimeout(to); let json = null; try { json = JSON.parse(await r.text()); } catch {} return { ok: r.ok, status: r.status, json }; }
  catch (err) { clearTimeout(to); return { ok: false, error: err.name === 'AbortError' ? 'Timed out' : 'Network error' }; }
});
ipcMain.handle('stt', async (e, p, model, b64, mime) => {
  const k = readKeys()[p];
  if (p !== 'gemini' && p !== 'groq') return { ok: false, error: 'Voice input supports Gemini or Groq.' };
  if (!k) return { ok: false, error: `Add a ${PROV[p].name} API key first.` };
  if (!/^[\w.\-\/:]{1,100}$/.test(model || '')) return { ok: false, error: 'Model name has invalid characters.' };
  if (typeof b64 !== 'string' || !b64 || b64.length > 14e6) return { ok: false, error: 'Recording is empty or too long.' };
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 45000);
  try {
    let res;
    if (p === 'gemini') res = await fetch(PROV.gemini.url(model), { method: 'POST', signal: ac.signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Transcribe this audio exactly as spoken. Reply with only the transcript text. If there is no speech, reply with an empty line.' }, { inline_data: { mime_type: 'audio/wav', data: b64 } }] }] }) });
    else { const fd = new FormData(); fd.append('file', new Blob([Buffer.from(b64, 'base64')], { type: 'audio/wav' }), 'speech.wav'); fd.append('model', model); fd.append('response_format', 'json'); res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', signal: ac.signal, headers: { authorization: 'Bearer ' + k }, body: fd }); }
    clearTimeout(to);
    if (!res.ok) { let msg = ''; try { const j = await res.json(); msg = String((j.error && (j.error.message || j.error)) || '').slice(0, 160); } catch {} return { ok: false, error: res.status === 401 || res.status === 403 ? `${PROV[p].name} rejected the key (${res.status}). ${msg}` : res.status === 429 ? `${PROV[p].name} rate limit reached (429). ${msg}` : `${PROV[p].name} error ${res.status}. ${msg}` }; }
    const j = await res.json(), text = p === 'gemini' ? PROV.gemini.out(j) : (j.text || '');
    return { ok: true, text: String(text).trim() };
  } catch (err) { clearTimeout(to); return { ok: false, error: err.name === 'AbortError' ? 'Transcription timed out.' : 'Network error. Check internet.' }; }
});
const mcf = () => path.join(app.getPath('userData'), 'arise-main.json');
let MC = { tray: true, noticed: false };
const loadMC = () => { try { MC = { ...MC, ...JSON.parse(fs.readFileSync(mcf(), 'utf8')) }; } catch {} };
const saveMC = () => { try { fs.writeFileSync(mcf(), JSON.stringify(MC)); } catch {} };
// Arch/CachyOS: a stale GPU cache after an update, or a bad GPU driver, gives a blank window.
loadMC();
try {
  if (MC.ver !== app.getVersion()) {
    const ud = app.getPath('userData');
    for (const d of ['GPUCache', 'DawnGraphiteCache', 'DawnWebGPUCache', 'ShaderCache', 'GrShaderCache', 'Code Cache']) { try { fs.rmSync(path.join(ud, d), { recursive: true, force: true }); } catch {} }
    MC.ver = app.getVersion(); saveMC();
  }
} catch {}
if (MC.nogpu || process.env.ARISE_NOGPU === '1') app.disableHardwareAcceleration();
if (process.platform === 'linux') app.commandLine.appendSwitch('enable-speech-dispatcher');
let tray = null, quitting = false;
let gpuHit = false;
const relaunch = () => { quitting = true; if (process.env.APPIMAGE) app.relaunch({ execPath: process.env.APPIMAGE }); else app.relaunch(); app.exit(0); };
app.on('child-process-gone', (e, d) => { if (d.type === 'GPU' && d.reason !== 'clean-exit' && !MC.nogpu && !gpuHit) { gpuHit = true; MC.nogpu = true; saveMC(); relaunch(); } });
const showWin = () => { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); };
const trayQuit = () => { quitting = true; app.quit(); };
function setTray(on) {
  if (on && !tray) {
    const img = nativeImage.createFromPath(path.join(__dirname, 'renderer/assets/icon.png')).resize({ width: process.platform === 'win32' ? 16 : 24, height: process.platform === 'win32' ? 16 : 24 });
    tray = new Tray(img); tray.setToolTip('ARISE');
    tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Open ARISE', click: showWin }, { type: 'separator' }, { label: 'Quit ARISE', click: trayQuit }]));
    tray.on('click', showWin);
  } else if (!on && tray) { tray.destroy(); tray = null; }
}
ipcMain.handle('cfg', (e, c) => { if (c && typeof c.tray === 'boolean' && c.tray !== MC.tray) { MC.tray = c.tray; saveMC(); setTray(MC.tray); } return { ...MC }; });
// Linux text-to-speech fallback: Chromium often exposes no voices, so speak through espeak-ng / spd-say directly.
let ttsProc = null;
const ttsStop = () => { if (ttsProc) { try { ttsProc.kill('SIGKILL'); } catch {} ttsProc = null; } };
const ttsBin = () => { if (process.platform !== 'linux') return null; for (const b of ['espeak-ng', 'espeak', 'spd-say']) for (const d of (process.env.PATH || '').split(':')) { try { fs.accessSync(path.join(d, b), fs.constants.X_OK); return b; } catch {} } return null; };
ipcMain.handle('ttsAvail', () => !!ttsBin());
ipcMain.handle('ttsStop', () => { ttsStop(); return true; });
ipcMain.handle('ttsSpeak', (e, text, rate) => new Promise(res => {
  ttsStop(); const b = ttsBin(); if (!b) return res(false);
  const t = String(text || '').slice(0, 1800), r = Math.min(2, Math.max(.5, +rate || 1)), bn = /[\u0980-\u09FF]/.test(t);
  const args = b === 'spd-say' ? ['-w', '-e', '-r', String(Math.round((r - 1) * 100))].concat(bn ? ['-l', 'bn'] : []) : ['-s', String(Math.round(170 * r)), '--stdin'].concat(bn ? ['-v', 'bn'] : []);
  let p; try { p = spawn(b, args, { stdio: ['pipe', 'ignore', 'ignore'] }); } catch { return res(false); }
  ttsProc = p; p.on('error', () => { if (ttsProc === p) ttsProc = null; res(false); }); p.on('close', () => { if (ttsProc === p) ttsProc = null; res(true); });
  try { p.stdin.on('error', () => {}); p.stdin.end(t); } catch {}
}));
app.on('before-quit', ttsStop);
ipcMain.handle('ttsGemini', async (e, text, model, voice) => {
  const k = readKeys().gemini; if (!k) return { ok: false, error: 'Add a Gemini API key first.' };
  if (!/^[\w.\-\/:]{1,100}$/.test(model || '')) return { ok: false, error: 'TTS model name has invalid characters.' };
  if (!/^[A-Za-z]{2,20}$/.test(voice || '')) voice = 'Kore';
  const t = String(text || '').trim().slice(0, 1500); if (!t) return { ok: false, error: 'Nothing to say.' };
  const ac = new AbortController(), to = setTimeout(() => ac.abort(), 45000);
  try {
    const res = await fetch(PROV.gemini.url(model), { method: 'POST', signal: ac.signal, headers: { 'content-type': 'application/json', 'x-goog-api-key': k }, body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: t }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } } }) });
    clearTimeout(to);
    if (!res.ok) { let msg = ''; try { const j = await res.json(); msg = String((j.error && (j.error.message || j.error)) || '').slice(0, 160); } catch {} return { ok: false, error: `Gemini voice error ${res.status}. ${msg}` }; }
    const j = await res.json(), parts = (((j.candidates || [])[0] || {}).content || {}).parts || [], d = parts.map(x => x.inlineData || x.inline_data).find(x => x && x.data);
    if (!d) return { ok: false, error: 'Gemini returned no audio.' };
    const r = /rate=(\d+)/.exec(d.mimeType || d.mime_type || '');
    return { ok: true, pcm: d.data, rate: r ? +r[1] : 24000 };
  } catch (err) { clearTimeout(to); return { ok: false, error: err.name === 'AbortError' ? 'Gemini voice timed out.' : 'Network error. Check internet.' }; }
});
ipcMain.handle('quotes', () => { try { return fs.readFileSync(path.join(__dirname, 'renderer', 'quotes.txt'), 'utf8').slice(0, 200000); } catch { return ''; } });
ipcMain.handle('ringAlert', () => { showWin(); try { win.flashFrame(true); } catch {} return true; });
const vocuDir = () => path.join(app.getPath('userData'), 'vocabulary');
ipcMain.handle('vocuSync', (e, saved, draft) => { try { fs.mkdirSync(vocuDir(), { recursive: true }); fs.writeFileSync(path.join(vocuDir(), 'saved.txt'), String(saved || '').slice(0, 2e6)); fs.writeFileSync(path.join(vocuDir(), 'draft.txt'), String(draft || '').slice(0, 2e6)); return true; } catch { return false; } });
ipcMain.handle('vocuDir', () => { try { fs.mkdirSync(vocuDir(), { recursive: true }); } catch {} return shell.openPath(vocuDir()); });
ipcMain.handle('saveTxt', async (e, name, text) => {
  const safe = String(name || 'arise.txt').replace(/[^\w.\- ]/g, '_').slice(0, 60);
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), safe), filters: [{ name: 'Text', extensions: ['txt'] }] });
  if (r.canceled || !r.filePath) return { ok: false };
  try { fs.writeFileSync(r.filePath, String(text || '').slice(0, 2e6)); return { ok: true, path: r.filePath }; } catch { return { ok: false }; }
});
ipcMain.handle('openExt', (e, u) => { if (typeof u === 'string' && /^https:\/\/github\.com\/yourtoxic\/arise(\/|$)/.test(u)) { shell.openExternal(u); return true; } return false; });
ipcMain.handle('showWin', () => { showWin(); return true; });
ipcMain.handle('ver', () => app.getVersion());
ipcMain.handle('info', () => ({ version: app.getVersion(), electron: process.versions.electron, chrome: process.versions.chrome, platform: process.platform + ' ' + process.arch, dataDir: app.getPath('userData') }));
ipcMain.handle('uCheck', async () => {
  if (!app.isPackaged || !autoUpdater) return { state: 'dev' };
  if (process.platform === 'linux' && !process.env.APPIMAGE) return { state: 'manual' };
  try {
    autoUpdater.autoDownload = false;
    const r = await autoUpdater.checkForUpdates(), i = r && r.updateInfo;
    if (!i || i.version === app.getVersion()) return { state: 'none' };
    const n = typeof i.releaseNotes === 'string' ? i.releaseNotes : (i.releaseNotes || []).map(x => x.note).join('\n');
    return { state: 'available', version: i.version, date: i.releaseDate, notes: String(n || '').replace(/<[^>]+>/g, '').trim() };
  } catch { return { state: 'error', msg: 'Could not reach GitHub Releases. Check internet. Your data is untouched.' }; }
});
ipcMain.handle('uGet', async () => { try { await autoUpdater.downloadUpdate(); return true; } catch { return false; } });
ipcMain.handle('uInstall', () => { if (autoUpdater) autoUpdater.quitAndInstall(); });
if (autoUpdater) {
  autoUpdater.on('download-progress', p => win && win.webContents.send('upd', 'prog', Math.round(p.percent)));
  autoUpdater.on('update-downloaded', () => win && win.webContents.send('upd', 'done', 1));
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', showWin);
  app.on('before-quit', () => { quitting = true; });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null); loadMC();
    const ok = ['media', 'audioCapture', 'notifications'];
    session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(ok.includes(perm)));
    session.defaultSession.setPermissionCheckHandler((wc, perm) => ok.includes(perm));
    win = new BrowserWindow({ width: 1100, height: 720, minWidth: 700, backgroundColor: '#050505', title: 'ARISE', icon: path.join(__dirname, 'renderer/assets/icon.png'),
      webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
    win.loadFile('renderer/index.html');
    let bad = 0;
    win.webContents.on('render-process-gone', () => { if (bad++ < 2) win.reload(); });
    win.webContents.on('did-fail-load', (e, c, d, u, main) => { if (main && bad++ < 2) setTimeout(() => win && !win.isDestroyed() && win.loadFile('renderer/index.html'), 600); });
    win.on('focus', () => { try { win.flashFrame(false); win.webContents.focus(); } catch {} });
    win.on('close', e => {
      if (quitting || !MC.tray) return;
      e.preventDefault(); win.hide();
      if (!MC.noticed && Notification.isSupported()) { MC.noticed = true; saveMC(); try { new Notification({ title: 'ARISE', body: 'ARISE keeps running in the tray. Click the tray icon to open it.', silent: true }).show(); } catch {} }
    });
    setTray(MC.tray);
    if (process.env.ARISE_TEST === '1') global.AriseDebug = { showWin, trayQuit, get win() { return win; }, get tray() { return tray; }, get MC() { return MC; } };
  });
  app.on('window-all-closed', () => app.quit());
}
