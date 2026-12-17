/* ARISE Clock page: a digital Clock and the Alarm list. The alarm engine is in alarms.js. */
const CK_THEMES = { arise: ['Arise', '#00d9ff'], monarch: ['Monarch', '#f2b84b'], shadow: ['Shadow', '#a56bff'], blood: ['Blood', '#ff4d5e'], jade: ['Jade', '#2ee6a6'], ice: ['Ice', '#d6ecff'] };
const CK_FONTS = { app: ['App default', 'inherit', 600], mono: ['Mono', 'ui-monospace,"JetBrains Mono","Fira Code",Consolas,monospace', 500], sans: ['Clean', 'system-ui,"Segoe UI",Roboto,Arial,sans-serif', 300], serif: ['Serif', 'Georgia,"Times New Roman",serif', 500], slim: ['Slim', '"Arial Narrow","Roboto Condensed","Helvetica Neue",sans-serif', 300], heavy: ['Heavy', 'system-ui,"Segoe UI",Arial,sans-serif', 800] };
const CK_BGS = { glass: 'Glass', void: 'Void', grid: 'Grid', aurora: 'Aurora', custom: 'Custom color' };
const CK_TABS = [['clock', 'Clock', 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2'], ['alarm', 'Alarm', 'M12 5a6 6 0 016 6v4l2 2H4l2-2v-4a6 6 0 016-6zM10 20h4']];
const ckS = () => alS().ck;
const ckAccent = ck => ck.accent || (CK_THEMES[ck.theme] || CK_THEMES.arise)[1];
let ckT = null, ckTz = '', ckRend = 0, ckAnim = false;

function ckParts(d) { const h = d.getHours(); return alS().h24 ? { h: p2(h), m: p2(d.getMinutes()), s: p2(d.getSeconds()), ap: '' } : { h: p2((h + 11) % 12 + 1), m: p2(d.getMinutes()), s: p2(d.getSeconds()), ap: h < 12 ? 'AM' : 'PM' }; }
const ckDate = d => d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const ckLocalTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time'; } catch { return 'Local time'; } };

function ckDigital(now, ck) {
  const p = ckParts(now), bl = ck.blink ? ' bl' : '';
  return `<div class="ckd"><span id="ckh">${p.h}</span><i class="ckc${bl}">:</i><span id="ckm">${p.m}</span>${ck.secs ? `<span class="cks"><i class="ckc${bl}">:</i><span id="cks">${p.s}</span></span>` : ''}<span class="ckap" id="ckap">${p.ap}</span></div>`;
}
function ckSettings() {
  const A = alS(), ck = A.ck, sel = (id, o, cur) => `<select id="${id}">${Object.entries(o).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${esc(Array.isArray(v) ? v[0] : v)}</option>`).join('')}</select>`, cb = (id, on, t) => `<label><input type="checkbox" id="${id}" ${on ? 'checked' : ''}> ${t}</label>`;
  return `<details class="win fold" data-fold="ckSet" ${foldOpen('ckSet', false) ? 'open' : ''}><summary><h3>Customize</h3><small>${(CK_THEMES[ck.theme] || CK_THEMES.arise)[0]}${ck.accent ? ' + custom color' : ''} · ${CK_FONTS[ck.font] ? CK_FONTS[ck.font][0] : 'App default'}</small></summary>` +
    `<div class="row"><label>Font ${sel('ck-ft', CK_FONTS, ck.font)}</label><label>Background ${sel('ck-bg', CK_BGS, ck.bg)}</label>${ck.bg === 'custom' ? `<label>Color <input type="color" id="ck-bc" value="${esc(ck.bgc)}"></label>` : ''}</div>` +
    `<div class="row"><span class="mute">Theme</span>${Object.entries(CK_THEMES).map(([k, v]) => `<button class="swt ${ck.theme === k && !ck.accent ? 'on' : ''}" data-act="ck_th" data-id="${k}" style="--c:${v[1]}" title="${v[0]}" aria-label="${v[0]} theme"></button>`).join('')}<label>Accent <input type="color" id="ck-ac" value="${esc(ckAccent(ck))}"></label>${ck.accent ? '<button class="btn q sm" data-act="ck_rst">Reset color</button>' : ''}</div>` +
    `<div class="row">${cb('ck-sc', ck.secs, 'Seconds')}${cb('ck-dt', ck.date, 'Date')}${cb('ck-h24', A.h24, '24-hour')}${cb('ck-bl', ck.blink, 'Blinking colon')}</div></details>`;
}
function ckBody() {
  const A = alS(), ck = A.ck, now = new Date(), nx = alNext();
  let nxt = 'No alarm set'; if (nx) { const f = alFmt(nx.t.getHours(), nx.t.getMinutes()); nxt = `Next alarm ${AL_DAYS[nx.t.getDay()]} ${f.t}${f.ap ? ' ' + f.ap : ''} · in ${alIn(nx.t - now)}`; }
  const f = CK_FONTS[ck.font] || CK_FONTS.app, vars = `--ca:${ckAccent(ck)};--cf:${f[1]};--cw:${f[2]}${ck.bg === 'custom' ? ';--cb:' + ck.bgc : ''}`;
  return `<div class="ckf bg-${ck.bg}" style="${vars}">${ckDigital(now, ck)}${ck.date ? `<div class="ckdt" id="ckdt">${esc(ckDate(now))}</div>` : ''}<div class="cktz">${esc(ckLocalTz())} · ${esc(nxt)}</div></div>${ckSettings()}`;
}
function vClock() {
  const an = ckAnim; ckAnim = false; if (alTab !== 'alarm') alTab = 'clock';
  const tabs = `<div class="cktabs" role="tablist">${CK_TABS.map(([k, n, d]) => `<button class="cktab ${alTab === k ? 'on' : ''}" role="tab" aria-selected="${alTab === k}" data-act="al_tab" data-id="${k}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg><span>${n}</span></button>`).join('')}</div>`;
  return `<h1>Clock</h1>${tabs}<div class="ckbody ${an ? 'ckin' : ''}">${alTab === 'alarm' ? alAlarmBody() : ckBody()}</div>`;
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-act=al_tab]')) ckAnim = true; }, true);

EXT.ck_ = b => {
  const a = b.dataset.act, ck = ckS();
  if (a === 'ck_th') { if (CK_THEMES[b.dataset.id]) { ck.theme = b.dataset.id; ck.accent = ''; } return true; }
  if (a === 'ck_rst') { ck.accent = ''; return true; }
  return false;
};
document.addEventListener('input', e => {
  const t = e.target, id = t && t.id; if (id !== 'ck-ac' && id !== 'ck-bc') return;
  const ck = ckS(), f = document.querySelector('.ckf'); if (id === 'ck-ac') { ck.accent = t.value; if (f) f.style.setProperty('--ca', t.value); } else { ck.bgc = t.value; if (f) f.style.setProperty('--cb', t.value); }
});
document.addEventListener('change', e => {
  const t = e.target, id = t && t.id; if (!id || id.slice(0, 3) !== 'ck-') return;
  const A = alS(), ck = A.ck, on = !!t.checked;
  if (id === 'ck-ft') ck.font = CK_FONTS[t.value] ? t.value : 'app';
  else if (id === 'ck-bg') ck.bg = CK_BGS[t.value] ? t.value : 'glass';
  else if (id === 'ck-ac') ck.accent = /^#[0-9a-f]{6}$/i.test(t.value) ? t.value : '';
  else if (id === 'ck-bc') ck.bgc = /^#[0-9a-f]{6}$/i.test(t.value) ? t.value : '#0b1a40';
  else if (id === 'ck-sc') ck.secs = on; else if (id === 'ck-dt') ck.date = on; else if (id === 'ck-h24') A.h24 = on;
  else if (id === 'ck-bl') ck.blink = on; else return;
  save(); render();
});

/* ---------- paint loop: one timer, sleeps when the page is not visible ---------- */
function ckPaint() {
  const now = new Date(), A = alS(), set = (id, s) => { const e = document.getElementById(id); if (e && e.textContent !== s) e.textContent = s; };
  if (alRing) { const f = alFmt(now.getHours(), now.getMinutes()), c = document.getElementById('alclk'); if (c && c.firstChild && c.firstChild.textContent !== f.t) c.firstChild.textContent = f.t; }
  const tz = ckLocalTz(); if (ckTz && tz !== ckTz) { ckTz = tz; render(); say('TIME ZONE CHANGED', 'Clock now follows ' + tz + '.'); return; } ckTz = tz;
  if (view !== 'alarm' || document.hidden) return;
  if (alTab === 'clock') { const p = ckParts(now); set('ckh', p.h); set('ckm', p.m); set('cks', p.s); set('ckap', p.ap); if (A.ck.date) set('ckdt', ckDate(now)); }
  /* refresh countdown texts ("rings in 7h") every 20 s unless the user is typing */
  if (!alEd && +now - ckRend > 20000) { ckRend = +now; const ae = document.activeElement; if (!(ae && ae.closest && ae.closest('main input,main select,main textarea'))) render(); }
}
function ckLoop() {
  clearTimeout(ckT);
  const idle = (document.hidden || view !== 'alarm') && !alRing;
  ckT = setTimeout(() => { try { ckPaint(); } catch {} ckLoop(); }, idle ? 4000 : 1000 - Date.now() % 1000 + 4);
}
ckLoop();
NAV.splice(NAV.findIndex(n => n[0] === 'guide'), 0, ['alarm', 'Clock', 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2M4 5l3-3M20 5l-3-3']);
V.alarm = () => vClock();
