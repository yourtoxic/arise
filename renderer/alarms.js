/* ARISE alarm engine: alarms (repeat, snooze, skip, sounds), ringing and the scheduler.
   The UI lives in clock.js. The window keeps ticking while hidden in the tray (backgroundThrottling is off in main.js). */
const AL_SOUNDS = { chime: 'Chime', bell: 'Bell', digital: 'Digital', rise: 'Sunrise', beacon: 'Beacon', gentle: 'Gentle' };
const AL_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const AL_CK = { font: 'app', theme: 'arise', accent: '', bg: 'glass', bgc: '#0b1a40', secs: true, date: true, blink: true };
const alS = () => {
  const A = S.al = S.al || {};
  if (!Array.isArray(A.list)) A.list = []; if (!Array.isArray(A.sn)) A.sn = [];
  if (A.h24 === undefined) A.h24 = false; if (!AL_SOUNDS[A.sound]) A.sound = 'chime';
  if (A.snooze === undefined) A.snooze = 5; A.maxSn = 3; A.ringMin = A.ringMin || 3; if (A.ramp === undefined) A.ramp = true; if (A.notif === undefined) A.notif = true;
  if (!(A.vol > 0)) A.vol = .8;
  A.ck = { ...AL_CK, ...(A.ck || {}) };
  return A;
};
const alFmt = (h, m) => alS().h24 ? { t: p2(h) + ':' + p2(m), ap: '' } : { t: ((h + 11) % 12 + 1) + ':' + p2(m), ap: h < 12 ? 'AM' : 'PM' };
const alRep = a => {
  const d = a.days; if (!d.length) return 'Once'; if (d.length === 7) return 'Every day';
  if (d.length === 5 && [1, 2, 3, 4, 5].every(x => d.includes(x))) return 'Weekdays'; if (d.length === 2 && d.includes(0) && d.includes(6)) return 'Weekends';
  return [1, 2, 3, 4, 5, 6, 0].filter(x => d.includes(x)).map(x => AL_DAYS[x]).join(' ');
};
function alTarget(a, from) {
  for (let d = 0; d < 9; d++) {
    const c = new Date(from); c.setDate(c.getDate() + d); c.setHours(a.h, a.m, 0, 0);
    if (c <= from) continue; if (a.days.length && !a.days.includes(c.getDay())) continue; if (a.skip && a.skip === ds(c)) continue; return c;
  }
  return null;
}
const alIn = ms => { const m = Math.max(1, Math.ceil(ms / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mm = m % 60, o = []; if (d) o.push(d + 'd'); if (h) o.push(h + 'h'); if (mm || !o.length) o.push(mm + 'm'); return o.join(' '); };
function alNext() {
  const A = alS(), now = new Date(); let best = null;
  A.list.forEach(a => { if (!a.on) return; const t = alTarget(a, now); if (t && (!best || t < best.t)) best = { t, a }; });
  A.sn.forEach(s => { const t = new Date(s.until); if (!best || t < best.t) best = { t, a: { label: s.label, h: t.getHours(), m: t.getMinutes(), days: [] } }; });
  return best;
}

/* ---------- sounds ---------- */
let alAC = null, alRing = null, alQ = [], alLoop = null, alEd = null, alTab = 'clock', alLast = Date.now();
function alTone(f, t0, dur, type, vol, atk) {
  const o = alAC.createOscillator(), g = alAC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0);
  g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t0 + (atk || .01)); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
  o.connect(g); g.connect(alAC.destination); o.start(t0); o.stop(t0 + dur + .05);
}
/* plays one cycle and returns how long (ms) until the next cycle should start */
function alPlay(name, vol) {
  try { alAC = alAC || new AudioContext(); if (alAC.state === 'suspended') alAC.resume(); } catch { return 2000; }
  const t = alAC.currentTime + .02, v = Math.max(.02, Math.min(1, vol)) * .5;
  if (name === 'bell') { [[523, 1], [1047, .5], [1569, .25], [2093, .12]].forEach(([f, k]) => alTone(f, t, 2.2, 'sine', v * k, .005)); return 2600; }
  if (name === 'digital') { for (let i = 0; i < 4; i++) alTone(1000, t + i * .18, .1, 'square', v * .5, .005); return 1400; }
  if (name === 'rise') { const o = alAC.createOscillator(), g = alAC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(350, t); o.frequency.exponentialRampToValueAtTime(1400, t + 1.6); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v * .7, t + .3); g.gain.exponentialRampToValueAtTime(.0001, t + 1.8); o.connect(g); g.connect(alAC.destination); o.start(t); o.stop(t + 1.9); return 2200; }
  if (name === 'beacon') { for (let i = 0; i < 4; i++) alTone(i % 2 ? 880 : 660, t + i * .3, .28, 'sawtooth', v * .35, .01); return 1800; }
  if (name === 'gentle') { [392, 494, 587, 784].forEach((f, i) => alTone(f, t + i * .35, 1.4, 'sine', v * .6, .05)); return 3200; }
  [523, 659, 784, 1047].forEach((f, i) => alTone(f, t + i * .2, .9, 'sine', v * .7, .01)); return 2000;
}

/* ---------- ringing ---------- */
const alKind = () => 'ALARM';
function alStartRing(r) {
  if (alRing) { if (alRing.key !== r.key && !alQ.some(x => x.key === r.key)) alQ.push(r); return; }
  alRing = { ...r, start: Date.now(), n: r.n || 0 };
  try { window.arise.ringAlert(); } catch {}
  if (alS().notif) try { new Notification('ARISE ' + alKind(r).toLowerCase(), { body: r.label || 'Time is up', silent: true }); } catch {}
  alCycle(); paintRing();
}
function alCycle() {
  clearTimeout(alLoop); if (!alRing) return;
  const A = alS(), el = Date.now() - alRing.start; if (el > A.ringMin * 60000) return alEnd('miss');
  const k = alRing.ramp ? Math.min(1, .15 + el / 30000 * .85) : 1;
  alLoop = setTimeout(alCycle, alPlay(alRing.sound, alRing.vol * k));
}
function alEnd(how) {
  clearTimeout(alLoop); const r = alRing; alRing = null; setH(box('albox'), '');
  if (r && how === 'miss') say('MISSED ALARM', (r.label || 'Alarm') + ' rang with no response.');
  if (alQ.length) { const nx = alQ.shift(); setTimeout(() => alStartRing(nx), 400); }
}
function paintRing() {
  const r = alRing; if (!r) return void setH(box('albox'), '');
  const A = alS(), left = r.snooze ? Math.max(0, A.maxSn - r.n) : 0, d = new Date(), f = alFmt(d.getHours(), d.getMinutes());
  const first = setH(box('albox'), `<div class="cfm alring"><div class="win cfin alin" role="alertdialog" aria-modal="true"><small>${alKind(r)}</small><div class="alclk" id="alclk">${f.t}<small>${f.ap}</small></div><h2>${esc(r.label || 'Alarm')}</h2><div class="row" style="justify-content:center">${r.snooze && left ? `<button class="btn q" data-act="al_snz">Snooze ${r.snooze} min (${left} left)</button>` : ''}<button class="btn" id="aldis" data-act="al_stop">Dismiss</button></div></div></div>`);
  if (first) { const x = document.getElementById('aldis'); if (x) x.focus(); }
}

/* ---------- scheduler ---------- */
function alTick() {
  const A = alS(), now = Date.now(), d = new Date(now), from = Math.min(alLast, now); let ch = false;
  A.list.forEach(a => {
    if (!a.on) return;
    const t = new Date(d); t.setHours(a.h, a.m, 0, 0); const tm = +t, key = ds(t) + ' ' + p2(a.h) + ':' + p2(a.m);
    /* due: reached in the last 90 s, or crossed since the last tick (covers sleep/wake and clock changes) */
    if (tm <= now && (now - tm < 90000 || tm > from) && a.last !== key) {
      a.last = key; ch = true;
      if (a.skip === ds(t)) { a.skip = ''; return; }
      if (a.days.length && !a.days.includes(t.getDay())) return;
      if (!a.days.length) a.on = false;
      if (now - tm > 30 * 60000) { const f = alFmt(a.h, a.m); say('MISSED ALARM', (a.label || 'Alarm') + ' ' + f.t + f.ap + ' (computer was asleep).'); return; }
      alStartRing({ key: a.id + key, id: a.id, label: a.label, sound: a.sound, vol: a.vol, ramp: a.ramp, snooze: a.snooze, n: 0, type: 'alarm' });
    }
  });
  for (let i = A.sn.length - 1; i >= 0; i--) if (A.sn[i].until <= now) { const s = A.sn.splice(i, 1)[0]; ch = true; alStartRing({ ...s, key: s.key + 'z' + s.n }); }
  alLast = now;
  if (ch) { save(); if (view === 'alarm' || view === 'dash') render(); }
}
/* alarms that should have rung while ARISE was closed (within 30 min) are reported, not rung */
function alInit() {
  const A = alS(), now = Date.now(), d = new Date(now), miss = []; alLast = now;
  A.list.forEach(a => {
    if (!a.on) return; const t = new Date(d); t.setHours(a.h, a.m, 0, 0); const diff = now - t, key = ds(t) + ' ' + p2(a.h) + ':' + p2(a.m);
    if (diff >= 90000 && diff < 30 * 60000 && a.last !== key && (!a.days.length || a.days.includes(t.getDay())) && a.skip !== ds(t)) { a.last = key; if (!a.days.length) a.on = false; const f = alFmt(a.h, a.m); miss.push((a.label || 'Alarm') + ' ' + f.t + f.ap); }
  });
  if (miss.length) { save(); setTimeout(() => say('MISSED ALARM', miss.join(', ') + ' (ARISE was closed).'), 800); }
}
setInterval(alTick, 1000);

/* ---------- alarm editor ---------- */
const alBlank = () => { const A = alS(), d = new Date(Date.now() + 36e5); return { id: '', h: d.getHours(), m: 0, label: '', days: [], sound: A.sound, vol: A.vol, ramp: A.ramp, snooze: A.snooze }; };
function alEdHtml() {
  const e = alEd; if (!e) return '';
  return `<div class="cfm"><div class="win cfin aled" role="dialog" aria-modal="true"><h3>${e.id ? 'Edit alarm' : 'New alarm'}</h3>` +
    `<div class="row"><input type="time" id="ale-t" class="aletime" value="${p2(e.h)}:${p2(e.m)}"></div>` +
    `<div class="row"><input id="ale-l" maxlength="40" placeholder="Label (optional)" value="${esc(e.label)}" size="30"></div>` +
    `<div class="row aldays">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button class="chipd ${e.days.includes(d) ? 'on' : ''}" data-act="al_day" data-id="${d}" aria-pressed="${e.days.includes(d)}">${AL_DAYS[d]}</button>`).join('')}</div>` +
    `<div class="row"><small class="mute">${e.days.length ? alRep(e) : 'Once: rings the next time the clock reaches this time'}</small></div>` +
    `<div class="row"><label>Sound <select id="ale-s">${Object.entries(AL_SOUNDS).map(([k, n]) => `<option value="${k}" ${k === e.sound ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button class="btn q" data-act="al_prev">Preview</button></div>` +
    `<div class="row"><label>Volume <input type="range" id="ale-v" min="10" max="100" value="${Math.round(e.vol * 100)}"></label><label><input type="checkbox" id="ale-r" ${e.ramp ? 'checked' : ''}> Increase volume gradually</label></div>` +
    `<div class="row"><label>Snooze <select id="ale-z">${[0, 5, 10, 15, 20, 30].map(n => `<option value="${n}" ${n === e.snooze ? 'selected' : ''}>${n ? n + ' min' : 'Off'}</option>`).join('')}</select></label></div>` +
    `<div class="row" style="justify-content:flex-end">${e.id ? '<button class="btn q" data-act="al_del" style="margin-right:auto">Delete</button>' : ''}<button class="btn q" data-act="al_cancel">Cancel</button><button class="btn" data-act="al_save">Save</button></div></div></div>`;
}
const paintEd = () => { const first = setH(box('aledbox'), alEdHtml()); if (first && alEd) { const x = document.getElementById('ale-t'); if (x) x.focus(); } };
function alSyncEd() {
  if (!alEd) return; const g = i => document.getElementById(i), t = /^(\d{1,2}):(\d{2})$/.exec((g('ale-t') || {}).value || '');
  if (t) { alEd.h = +t[1]; alEd.m = +t[2]; } if (g('ale-l')) alEd.label = g('ale-l').value.slice(0, 40);
  if (g('ale-s') && AL_SOUNDS[g('ale-s').value]) alEd.sound = g('ale-s').value; if (g('ale-v')) alEd.vol = Math.min(1, Math.max(.1, (+g('ale-v').value || 80) / 100));
  if (g('ale-r')) alEd.ramp = !!g('ale-r').checked; if (g('ale-z')) alEd.snooze = +g('ale-z').value || 0;
}
function alMark(a) { const now = new Date(), t = new Date(now); t.setHours(a.h, a.m, 0, 0); a.last = now - t >= 0 ? ds(t) + ' ' + p2(a.h) + ':' + p2(a.m) : ''; }

/* ---------- tab bodies (assembled in clock.js) ---------- */
function alListHtml() {
  const A = alS(), now = new Date(), L = A.list.slice().sort((x, y) => x.h * 60 + x.m - (y.h * 60 + y.m));
  if (!L.length) return '<div class="win"><p class="mute">No alarms yet. Press New alarm or use a quick alarm.</p></div>';
  return L.map(a => { const f = alFmt(a.h, a.m), nx = a.on ? alTarget(a, now) : null;
    return `<div class="win al ${a.on ? '' : 'off'}"><button class="alt" data-act="al_edit" data-id="${a.id}" aria-label="Edit alarm ${f.t}${f.ap}"><b>${f.t}</b><small>${f.ap}</small></button><div class="alm"><b>${esc(a.label || 'Alarm')}</b><small>${alRep(a)}${nx ? ' · rings in ' + alIn(nx - now) : ''}${a.skip ? ' · next one skipped' : ''}</small></div><div class="row alx">${a.on && a.days.length ? `<button class="btn q sm" data-act="al_skip" data-id="${a.id}">${a.skip ? 'Unskip' : 'Skip next'}</button>` : ''}<button class="btn q sm" data-act="al_dup" data-id="${a.id}">Copy</button><button class="btn q sm dl" data-act="al_rm" data-id="${a.id}" aria-label="Delete alarm ${f.t}${f.ap}">Delete</button><button class="tg ${a.on ? 'on' : ''}" data-act="al_tog" data-id="${a.id}" role="switch" aria-checked="${!!a.on}" aria-label="Alarm on or off"><i></i></button></div></div>`; }).join('');
}
const alSoundOpts = cur => Object.entries(AL_SOUNDS).map(([k, n]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${n}</option>`).join('');
function alSetFold() {
  const A = alS();
  return `<details class="win fold" data-fold="alSet" ${foldOpen('alSet', false) ? 'open' : ''}><summary><h3>Sounds and notifications</h3><small>${AL_SOUNDS[A.sound]} · ${A.notif ? 'desktop alerts on' : 'desktop alerts off'}</small></summary>` +
    `<div class="row"><label>Alarm sound <select id="als-s">${alSoundOpts(A.sound)}</select></label><label>Volume <input type="range" id="als-v" min="10" max="100" value="${Math.round(A.vol * 100)}"></label><button class="btn q sm" data-act="al_test">Test</button></div>` +
    `<div class="row"><label>Default snooze <select id="als-z">${[0, 5, 10, 15, 20, 30].map(n => `<option value="${n}" ${n === A.snooze ? 'selected' : ''}>${n ? n + ' min' : 'Off'}</option>`).join('')}</select></label><label>Stop ringing after <select id="als-m">${[1, 2, 3, 5, 10].map(n => `<option value="${n}" ${n === A.ringMin ? 'selected' : ''}>${n} min</option>`).join('')}</select></label></div>` +
    `<div class="row"><label><input type="checkbox" id="als-h" ${A.h24 ? 'checked' : ''}> 24-hour clock</label><label><input type="checkbox" id="als-r" ${A.ramp ? 'checked' : ''}> Increase volume gradually</label><label><input type="checkbox" id="als-n" ${A.notif ? 'checked' : ''}> Desktop notifications</label></div>` +
    `<div class="row"><button class="btn" data-act="al_cfg">Save</button></div><small class="mute">Alarms keep ringing while ARISE is minimized or in the tray. They cannot wake a sleeping computer.</small></details>`;
}
function alAlarmBody() {
  return `<div class="row"><button class="btn" data-act="al_new">New alarm</button>${[5, 10, 30, 60].map(m => `<button class="btn q sm" data-act="al_quick" data-id="${m}">in ${m < 60 ? m + ' min' : '1 hour'}</button>`).join('')}</div>${alListHtml()}${alSetFold()}`;
}
const alDash = () => { const nx = alNext(); if (!nx) return ''; const f = alFmt(nx.t.getHours(), nx.t.getMinutes()); return `<div class="win"><div class="row" style="justify-content:space-between"><div><small class="mute">NEXT ALARM</small><div><b>${f.t}${f.ap ? ' ' + f.ap : ''}</b> · in ${alIn(nx.t - new Date())}${nx.a.label ? ' · ' + esc(nx.a.label) : ''}</div></div><button class="btn q" data-go="alarm">Open</button></div></div>`; };

/* ---------- actions ---------- */
EXT.al_ = b => {
  const a = b.dataset.act, A = alS(), id = b.dataset.id, now = Date.now();
  if (a === 'al_snz') { const r = alRing; if (!r) return false; A.sn.push({ key: r.key, id: r.id, label: r.label, sound: r.sound, vol: r.vol, ramp: r.ramp, snooze: r.snooze, n: r.n + 1, until: now + r.snooze * 60000, type: r.type }); alEnd('snz'); say('SNOOZED', `Rings again in ${r.snooze} min.`); return true; }
  if (a === 'al_stop') { alEnd('stop'); return true; }
  if (a === 'al_tab') { alTab = id === 'alarm' ? 'alarm' : 'clock'; return true; }
  if (a === 'al_new') { alEd = alBlank(); paintEd(); return false; }
  if (a === 'al_edit') { const x = A.list.find(y => y.id === id); if (!x) return false; alEd = { id: x.id, h: x.h, m: x.m, label: x.label || '', days: x.days.slice(), sound: x.sound, vol: x.vol, ramp: x.ramp, snooze: x.snooze }; paintEd(); return false; }
  if (a === 'al_day') { alSyncEd(); const d = +id, i = alEd.days.indexOf(d); if (i >= 0) alEd.days.splice(i, 1); else alEd.days.push(d); paintEd(); return false; }
  if (a === 'al_prev') { alSyncEd(); alPlay(alEd.sound, alEd.vol); return false; }
  if (a === 'al_test') { const g = i => document.getElementById(i) || {}; alPlay(g('als-s').value || A.sound, (+g('als-v').value || 80) / 100); return false; }
  if (a === 'al_rm') { const x = A.list.find(y => y.id === id); if (!x) return false; const f = alFmt(x.h, x.m); askConfirm(`Delete alarm ${f.t}${f.ap}${x.label ? ' (' + x.label + ')' : ''}?`, 'Delete').then(ok => { if (!ok) return; A.list = A.list.filter(y => y.id !== id); A.sn = A.sn.filter(s => s.id !== id); save(); render(); }); return false; }
  if (a === 'al_cancel') { alEd = null; paintEd(); return false; }
  if (a === 'al_del') { const x = alEd && alEd.id; if (!x) return false; askConfirm('Delete this alarm?', 'Delete').then(ok => { if (!ok) return; A.list = A.list.filter(y => y.id !== x); A.sn = A.sn.filter(s => s.id !== x); alEd = null; paintEd(); save(); render(); }); return false; }
  if (a === 'al_save') {
    alSyncEd(); const e = alEd; if (!e) return false;
    const o = { id: e.id || crypto.randomUUID(), h: e.h, m: e.m, label: e.label.trim(), days: e.days.slice().sort(), on: true, sound: e.sound, vol: e.vol, ramp: e.ramp, snooze: e.snooze, skip: '', last: '' };
    alMark(o); const i = A.list.findIndex(y => y.id === o.id); if (i >= 0) A.list[i] = o; else A.list.push(o);
    A.sn = A.sn.filter(s => s.id !== o.id); alEd = null; paintEd();
    const nx = alTarget(o, new Date()); say('ALARM SET', nx ? 'Rings in ' + alIn(nx - Date.now()) + '.' : 'Saved.'); return true;
  }
  if (a === 'al_tog') { const x = A.list.find(y => y.id === id); if (!x) return false; x.on = !x.on; x.skip = ''; if (x.on) alMark(x); else A.sn = A.sn.filter(s => s.id !== x.id); return true; }
  if (a === 'al_skip') { const x = A.list.find(y => y.id === id); if (!x) return false; if (x.skip) x.skip = ''; else { const t = alTarget({ ...x, skip: '' }, new Date()); x.skip = t ? ds(t) : ''; } return true; }
  if (a === 'al_dup') { const x = A.list.find(y => y.id === id); if (!x) return false; A.list.push({ ...x, id: crypto.randomUUID(), days: x.days.slice(), skip: '', last: x.last, label: x.label ? x.label + ' (copy)' : 'Alarm (copy)' }); return true; }
  if (a === 'al_quick') { const t = new Date(now + (+id || 5) * 60000), o = { id: crypto.randomUUID(), h: t.getHours(), m: t.getMinutes(), label: 'Quick alarm', days: [], on: true, sound: A.sound, vol: A.vol, ramp: A.ramp, snooze: A.snooze, skip: '', last: '' }; A.list.push(o); const f = alFmt(o.h, o.m); say('ALARM SET', `Rings at ${f.t}${f.ap}.`); return true; }
  if (a === 'al_cfg') {
    const g = i => document.getElementById(i) || {}; A.h24 = !!g('als-h').checked; A.ramp = !!g('als-r').checked; A.notif = !!g('als-n').checked;
    if (AL_SOUNDS[g('als-s').value]) A.sound = g('als-s').value;
    A.vol = Math.min(1, Math.max(.1, (+g('als-v').value || 80) / 100));
    A.snooze = +g('als-z').value || 0; A.ringMin = Math.max(1, +g('als-m').value || 3); say('SETTINGS SAVED', 'Alarm settings updated.'); return true;
  }
  return false;
};
document.addEventListener('keydown', e => { const c = document.getElementById('cfbox'); if (e.key === 'Escape' && alEd && !(c && c.innerHTML)) { alEd = null; paintEd(); } });
