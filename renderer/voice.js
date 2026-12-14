/* Nyxis voice mode: speak > transcribe (Gemini or Groq) > chat reply > spoken reply. The mic is open only while listening. */
const aiName = () => (S.ai.name && String(S.ai.name).trim()) || 'Nyxis';
const aiMode = () => S.ai.mode === 'voice' ? 'voice' : 'text';
const vcfg = () => { const v = S.ai.voice = S.ai.voice || {}; v.stt = v.stt || 'gemini'; v.rate = v.rate || 1; if (v.auto === undefined) v.auto = true; v.voice = v.voice || ''; v.models = v.models || {}; v.tts = v.tts === 'system' ? 'system' : 'gemini'; v.tvoice = v.tvoice || 'Kore'; v.tmodel = v.tmodel || TTSM; return v; };
const TTSM = 'gemini-3.1-flash-tts-preview', TV = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Aoede', 'Zephyr', 'Leda', 'Orus'];
const STTM = { gemini: 'gemini-3.5-flash-lite', groq: 'whisper-large-v3-turbo' };
const sttModel = () => vcfg().models[vcfg().stt] || STTM[vcfg().stt];
let vs = { state: 'idle', err: '', last: '', reply: '' }, vStream = null, vRec = null, vChunks = [], vTO = null, vGen = 0, vUtt = null;
const modeSwitch = () => `<div class="row"><b>Mode</b><button class="btn ${aiMode() === 'text' ? '' : 'q'}" data-act="vx_mode" data-m="text">Text</button><button class="btn ${aiMode() === 'voice' ? '' : 'q'}" data-act="vx_mode" data-m="voice">Voice</button></div>`;
const voices = () => ('speechSynthesis' in window) ? speechSynthesis.getVoices() : [];
let nativeTTS = false; try { window.arise.ttsAvail().then(ok => { nativeTTS = !!ok; }); } catch {}
const canSpeak = () => voices().length > 0 || nativeTTS || (!!keys.gemini && vcfg().tts !== 'system');
const vText = () => vs.state === 'idle' ? (vs.err || 'Tap the mic and speak.') : vs.state === 'listening' ? 'Listening… tap again to send.' : vs.state === 'transcribing' ? 'Transcribing…' : vs.state === 'thinking' ? `${aiName()} is thinking…` : `${aiName()} is speaking…`;
const micLabel = () => vs.state === 'listening' ? 'Stop and send' : 'Start talking';
const voicePanel = () => { const v = vcfg(), vl = voices();
  return `<div class="win vpanel"><div class="orbwrap"><div class="orb" id="orb" data-state="idle"><i class="r1"></i><i class="r2"></i><i class="r3"></i><span class="core"></span><span class="bars"><b></b><b></b><b></b><b></b><b></b></span></div>
  <div class="vstat" id="vstat" role="status" aria-live="polite"></div><div class="row" style="justify-content:center"><button class="btn" id="vmic" data-act="vx_mic">Start talking</button><button class="btn q" data-act="vx_stop">Stop speaking</button></div><div class="vlast" id="vlast"></div></div></div>
  <details class="win fold" data-fold="voice" ${fold.voice ? 'open' : ''}><summary><h3>Voice settings</h3><small>${v.stt === 'groq' ? 'Groq' : 'Gemini'} input · ${v.tts === 'system' ? 'system' : 'Gemini ' + esc(v.tvoice)} voice</small></summary><div class="row"><label>Speech to text <select id="vcp"><option value="gemini" ${v.stt === 'gemini' ? 'selected' : ''}>Gemini</option><option value="groq" ${v.stt === 'groq' ? 'selected' : ''}>Groq (Whisper)</option></select></label><label>Model <input id="vcm" value="${esc(sttModel())}" size="24"></label></div>
  ${keys[v.stt] ? `<div class="row">${v.stt === 'groq' ? 'Groq' : 'Gemini'} key saved.</div>` : `<div class="row"><input id="vck" type="password" placeholder="${v.stt === 'groq' ? 'Groq' : 'Gemini'} API key" size="30"><button class="btn" data-act="vx_key">Save key</button></div>`}
  <div class="row"><label>Reply voice <select id="vte"><option value="gemini" ${v.tts === 'gemini' ? 'selected' : ''}>Gemini (natural, needs Gemini key)</option><option value="system" ${v.tts === 'system' ? 'selected' : ''}>System (offline, robotic on Linux)</option></select></label><label>Gemini voice <select id="vtv">${TV.map(x => `<option ${x === v.tvoice ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>TTS model <input id="vtm" value="${esc(v.tmodel)}" size="26"></label></div>
  <div class="row"><label>Voice <select id="vcv"><option value="">System default</option>${vl.map(x => `<option value="${esc(x.voiceURI)}" ${x.voiceURI === v.voice ? 'selected' : ''}>${esc(x.name)} (${esc(x.lang)})</option>`).join('')}</select></label><label>Speed <input id="vcr" type="range" min=".6" max="1.6" step=".1" value="${v.rate}"></label><label><input type="checkbox" id="vca" ${v.auto ? 'checked' : ''}> Speak replies</label><button class="btn" data-act="vx_save">Save voice settings</button></div>
  <small>Voice input needs a Gemini or Groq key (both have free tiers). Replies use the provider and model chosen above. Audio is recorded only while you are listening and sent only to the speech provider.${vl.length || nativeTTS ? '' : ' No system voices found, so replies will be shown as text only. On Linux install espeak-ng (sudo pacman -S espeak-ng speech-dispatcher, or sudo apt install espeak-ng speech-dispatcher).'}${!vl.length && nativeTTS ? ' Using the built-in Linux voice (espeak-ng).' : ''}</small></details>`; };
function vPaintLines() { const e = document.getElementById('vlast'); if (e) e.innerHTML = (vs.last ? `<p><small class="mute">You</small><br>${esc(vs.last)}</p>` : '') + (vs.reply ? `<p><small class="mute">${esc(aiName())}</small><br>${esc(vs.reply.length > 400 ? vs.reply.slice(0, 400) + '…' : vs.reply)}</p>` : ''); }
function vPaint() { const o = document.getElementById('orb'); if (o && o.dataset.state !== vs.state) o.dataset.state = vs.state; const t = document.getElementById('vstat'); if (t && t.textContent !== vText()) t.textContent = vText(); const m = document.getElementById('vmic'); if (m && m.textContent !== micLabel()) m.textContent = micLabel(); vPaintLines(); }
const vSetState = s => { vs.state = s; if (s !== 'idle') vs.err = ''; vPaint(); };
const vErr = m => { vs.err = m; vs.state = 'idle'; vRelease(); vPaint(); };
function vRelease() { if (vStream) { vStream.getTracks().forEach(t => t.stop()); vStream = null; } }
function vStopRec() { clearTimeout(vTO); if (vRec && vRec.state !== 'inactive') vRec.stop(); }
let vCtx = null, vSrc = null;
function vAudioStop() { if (vSrc) { try { vSrc.onended = null; vSrc.stop(); } catch {} vSrc = null; } }
function vPlayPcm(b64, rate, g) { return new Promise(res => {
  const bin = atob(b64), n = bin.length >> 1, f = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = bin.charCodeAt(2 * i) | (bin.charCodeAt(2 * i + 1) << 8); if (s & 0x8000) s -= 0x10000; f[i] = s / 32768; }
  try { vCtx = vCtx || new AudioContext(); if (vCtx.state === 'suspended') vCtx.resume(); } catch { return res(); }
  vAudioStop(); if (g !== vGen) return res();
  const buf = vCtx.createBuffer(1, n, rate || 24000); buf.copyToChannel(f, 0);
  const s = vCtx.createBufferSource(); s.buffer = buf; s.connect(vCtx.destination); s.onended = () => res(); vSrc = s; s.start();
}); }
function vHush() { vAudioStop(); try { window.arise.ttsStop(); } catch {} if (!('speechSynthesis' in window)) return; try { speechSynthesis.cancel(); speechSynthesis.resume(); } catch {} setTimeout(() => { try { speechSynthesis.cancel(); } catch {} }, 80); }
// Cancel EVERYTHING (recording, transcribing, waiting for reply, speaking). Bumping vGen makes any in-flight step drop its result.
function vCancel() { vGen++; clearTimeout(vTO); if (vRec && vRec.state !== 'inactive') { try { vRec.onstop = null; vRec.stop(); } catch {} } vChunks = []; vRelease(); vHush(); vUtt = null; vs.state = 'idle'; vs.err = ''; vPaint(); }
function voiceLeave() { if (vs.state === 'idle') return; vCancel(); }
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
async function toWav(blob) {
  const buf = await blob.arrayBuffer(), ac = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 }); let ab;
  try { ab = await ac.decodeAudioData(buf); } finally { ac.close(); }
  const a = ab.getChannelData(0), c2 = ab.numberOfChannels > 1 ? ab.getChannelData(1) : null, n = a.length, dv = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, ab.sampleRate, true); dv.setUint32(28, ab.sampleRate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, c2 ? (a[i] + c2[i]) / 2 : a[i])); dv.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
  return b64(new Uint8Array(dv.buffer));
}
async function vMic() {
  if (vs.state === 'listening') return vStopRec();
  if (vs.state !== 'idle') vCancel();
  const g = ++vGen, v = vcfg(); vs.err = '';
  if (!keys[v.stt]) return vErr(`Add a ${v.stt === 'groq' ? 'Groq' : 'Gemini'} API key in Voice settings first.`);
  if (!ready()) return vErr('Choose a provider and add its key (above) for replies first.');
  let st;
  try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
  catch { return g === vGen ? vErr('Microphone is blocked or missing. Allow ARISE to use the microphone in system settings.') : undefined; }
  if (g !== vGen) { st.getTracks().forEach(t => t.stop()); return; }
  vStream = st; vChunks = []; vRec = new MediaRecorder(vStream); vRec.ondataavailable = e => { if (e.data.size) vChunks.push(e.data); }; vRec.onstop = () => vOnStop(g); vRec.start();
  clearTimeout(vTO); vTO = setTimeout(vStopRec, 60000); vSetState('listening');
}
async function vOnStop(g) {
  vRelease(); const blob = new Blob(vChunks, { type: (vRec && vRec.mimeType) || 'audio/webm' }); vChunks = [];
  if (g !== vGen || vs.state !== 'listening') return;
  if (blob.size < 800) return vErr('Did not hear anything. Try again.');
  vSetState('transcribing'); let wav;
  try { wav = await toWav(blob); } catch { return g === vGen ? vErr('Could not read the recording.') : undefined; }
  if (g !== vGen) return;
  const r = await window.arise.stt(vcfg().stt, sttModel(), wav, 'audio/wav');
  if (g !== vGen) return;
  if (!r.ok) return vErr(r.error); if (!r.text) return vErr('No speech found. Try again.');
  vs.last = r.text; vs.reply = ''; vSetState('thinking');
  const reply = await sendChat(r.text);
  if (g !== vGen) return;
  if (!reply) return vErr((coach && coach.err) || 'No reply.');
  vs.reply = reply; vPaintLines();
  if (vcfg().auto && canSpeak()) vSpeak(reply, g); else vSetState('idle');
}
const plain = t => t.replace(/```[\s\S]*?```/g, ' ').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*_#>~]/g, '').replace(/\s+/g, ' ').trim();
function vSpeak(text, g) {
  const c = vcfg();
  if (c.tts !== 'system' && keys.gemini) {
    vHush(); vSetState('speaking');
    window.arise.ttsGemini(plain(text).slice(0, 1500), c.tmodel, c.tvoice).then(r => {
      if (g !== vGen) return;
      if (r.ok) return vPlayPcm(r.pcm, r.rate, g).then(() => { if (g === vGen && vs.state === 'speaking') vSetState('idle'); });
      say('GEMINI VOICE', r.error + ' Using the offline voice.'); vSpeakLocal(text, g);
    });
    return;
  }
  vSpeakLocal(text, g);
}
function vSpeakLocal(text, g) {
  if (!voices().length && nativeTTS) { vHush(); vSetState('speaking'); window.arise.ttsSpeak(plain(text).slice(0, 1800), vcfg().rate).then(() => { if (g === vGen && vs.state === 'speaking') vSetState('idle'); }); return; }
  vHush(); const u = new SpeechSynthesisUtterance(plain(text).slice(0, 1800)), v = vcfg(), vo = voices().find(x => x.voiceURI === v.voice);
  u.rate = v.rate; if (vo) { try { u.voice = vo; } catch {} u.lang = vo.lang; }
  u.onend = u.onerror = () => { if (g === vGen && vs.state === 'speaking') vSetState('idle'); };
  vUtt = u; vSetState('speaking');
  setTimeout(() => { if (g === vGen && vs.state === 'speaking') speechSynthesis.speak(u); }, 120);
}
EXT.vx_ = b => {
  const a = b.dataset.act, g = i => (document.getElementById(i) || {});
  if (a === 'vx_mode') { S.ai.mode = b.dataset.m === 'voice' ? 'voice' : 'text'; if (S.ai.mode === 'text') voiceLeave(); return true; }
  if (a === 'vx_mic') { vMic(); return false; }
  if (a === 'vx_stop') { vCancel(); return false; }
  if (a === 'vx_save') { const v = vcfg(); v.stt = g('vcp').value === 'groq' ? 'groq' : 'gemini'; const m = String(g('vcm').value || '').trim().replace(/[^\w.\-\/:]/g, ''); v.models[v.stt] = m || STTM[v.stt]; v.voice = g('vcv').value || ''; v.rate = Math.min(1.6, Math.max(.6, +g('vcr').value || 1)); v.auto = !!g('vca').checked; v.tts = g('vte').value === 'system' ? 'system' : 'gemini'; v.tvoice = TV.includes(g('vtv').value) ? g('vtv').value : 'Kore'; v.tmodel = String(g('vtm').value || '').trim().replace(/[^\w.\-\/:]/g, '') || TTSM; say('VOICE SETTINGS SAVED', aiName()); return true; }
  if (a === 'vx_key') { const k = String(g('vck').value || '').trim(); if (!k) { say('INPUT NEEDED', 'Enter a key.'); return false; } window.arise.setKey(vcfg().stt, k).then(x => { keys = x; say('KEY SAVED', 'Voice key stored locally.'); }); return false; }
  return false;
};
document.addEventListener('change', e => { if (e.target.id === 'vcp') { const v = vcfg(); v.stt = e.target.value === 'groq' ? 'groq' : 'gemini'; render(); } });
if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', () => { if (view === 'coach' && aiMode() === 'voice' && vs.state === 'idle') render(); });
