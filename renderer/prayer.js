/* ARISE prayer times (on by default, can be turned off in Settings). Local astronomical calculation + optional Aladhan monthly cache. */
const PRN = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const PRL = { fajr: ['Fajr', 'الفجر'], dhuhr: ['Dhuhr', 'الظهر'], asr: ['Asr', 'العصر'], maghrib: ['Maghrib', 'المغرب'], isha: ['Isha', 'العشاء'] };
const PM = { karachi: { n: 'University of Islamic Sciences, Karachi', f: 18, i: 18, api: 1 }, mwl: { n: 'Muslim World League', f: 18, i: 17, api: 3 }, isna: { n: 'ISNA (North America)', f: 15, i: 15, api: 2 }, egypt: { n: 'Egyptian General Authority', f: 19.5, i: 17.5, api: 5 }, makkah: { n: 'Umm al-Qura, Makkah', f: 18.5, i: '90 min', api: 4 } };
const prS = () => { const P = S.pr = S.pr || {}; if (P.on === undefined) P.on = true; if (!P.dflt) { P.dflt = 1; if (P.on === false && !P.loc) P.on = true; } P.loc = P.loc || null; if (!PM[P.method]) P.method = 'karachi'; P.school = P.school === 0 ? 0 : 1; P.h24 = !!P.h24; if (P.before === undefined) P.before = 10; P.rem = P.rem || {}; PRN.forEach(k => { P.rem[k] = P.rem[k] || { on: true, at: true }; }); P.cache = P.cache || null; P.fired = P.fired || {}; return P; };
/* ---- time zone helpers (IANA zone of the chosen location, DST safe) ---- */
const tzp = (ts, tz) => { const o = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }).formatToParts(ts).forEach(p => { if (p.type !== 'literal') o[p.type] = +p.value; }); return o; };
const tzOff = (ts, tz) => { const p = tzp(ts, tz); return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(ts / 1000) * 1000; };
const l2e = (y, m, d, hh, mm, tz) => { const g = Date.UTC(y, m - 1, d, hh, mm); let t = g - tzOff(g, tz); t = g - tzOff(t, tz); return t; };
const ldate = (ts, tz) => { const p = tzp(ts, tz); return p.year + '-' + p2(p.month) + '-' + p2(p.day); };
const addDay = (ds, n) => { const [y, m, d] = ds.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d + n)); return t.getUTCFullYear() + '-' + p2(t.getUTCMonth() + 1) + '-' + p2(t.getUTCDate()); };
/* ---- astronomical calculation (same method family as PrayTimes.org) ---- */
const RD = Math.PI / 180, sn = x => Math.sin(x * RD), cs = x => Math.cos(x * RD), tn = x => Math.tan(x * RD), asn = x => Math.asin(x) / RD, acs = x => Math.acos(x) / RD, at2 = (y, x) => Math.atan2(y, x) / RD, act = x => Math.atan(1 / x) / RD;
const fA = a => a - 360 * Math.floor(a / 360), fH = h => h - 24 * Math.floor(h / 24);
function jdate(y, m, d) { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; }
function sunPos(jd) { const D = jd - 2451545.0, g = fA(357.529 + 0.98560028 * D), q = fA(280.459 + 0.98564736 * D), L = fA(q + 1.915 * sn(g) + 0.020 * sn(2 * g)), e = 23.439 - 0.00000036 * D, RA = fH(at2(cs(e) * sn(L), cs(L)) / 15); return { decl: asn(sn(e) * sn(L)), eqt: q / 15 - RA }; }
function prCalc(y, m, d, lat, lon, tz, meth, school) {
  const M = PM[meth], tzh = tzOff(l2e(y, m, d, 12, 0, tz), tz) / 3.6e6, jd = jdate(y, m, d) - lon / 360, mid = t => fH(12 - sunPos(jd + t).eqt);
  const sat = (ang, t, ccw) => { const dec = sunPos(jd + t).decl, v = (-sn(ang) - sn(dec) * sn(lat)) / (cs(dec) * cs(lat)); return v < -1 || v > 1 ? NaN : mid(t) + (ccw ? -1 : 1) * acs(v) / 15; };
  const asrT = (f, t) => sat(-act(f + tn(Math.abs(lat - sunPos(jd + t).decl))), t, false);
  let T = { fajr: sat(M.f, 5 / 24, true), sunrise: sat(0.833, 6 / 24, true), dhuhr: mid(12 / 24), asr: asrT(school ? 2 : 1, 13 / 24), sunset: sat(0.833, 18 / 24, false), isha: typeof M.i === 'number' ? sat(M.i, 18 / 24, false) : NaN };
  T.maghrib = T.sunset; if (typeof M.i !== 'number') T.isha = T.maghrib + 1.5;
  const night = fH(T.sunrise - T.sunset); // high-latitude fallback: angle based night portion
  if (isNaN(T.fajr) && !isNaN(night)) T.fajr = T.sunrise - M.f / 60 * night; if (isNaN(T.isha) && !isNaN(night)) T.isha = T.sunset + (typeof M.i === 'number' ? M.i : 18) / 60 * night;
  const base = l2e(y, m, d, 0, 0, tz), out = {};
  for (const k of Object.keys(T)) out[k] = Math.round((base + (T[k] + tzh - lon / 15) * 3.6e6) / 6e4) * 6e4;
  return out;
}
/* ---- Aladhan monthly calendar (cached) ---- */
const parseHM = s => { const m = /(\d{1,2}):(\d{2})/.exec(String(s || '')); return m ? [+m[1], +m[2]] : null; };
function prApiParse(json, tz) {
  if (!json || json.code !== 200 || !Array.isArray(json.data)) return null; const days = {};
  for (const e of json.data) { const g = e && e.date && e.date.gregorian && e.date.gregorian.date, t = e && e.timings; if (!g || !t) continue; const [dd, mm, yy] = g.split('-').map(Number); if (!yy) continue; const o = {};
    for (const [k, key] of [['fajr', 'Fajr'], ['sunrise', 'Sunrise'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha'], ['sunset', 'Sunset']]) { const hm = parseHM(t[key]); if (!hm) return null; o[k] = l2e(yy, mm, dd, hm[0], hm[1], tz); }
    days[yy + '-' + p2(mm) + '-' + p2(dd)] = o; }
  return Object.keys(days).length ? days : null;
}
const prKey = P => P.loc ? [P.loc.lat.toFixed(3), P.loc.lon.toFixed(3), P.loc.tz, P.method, P.school].join('|') : '';
const calcMemo = {};
function prCalcDay(ds) { const P = prS(), L = P.loc, key = ds + prKey(P); if (calcMemo[key]) return calcMemo[key]; const [y, m, d] = ds.split('-').map(Number); if (Object.keys(calcMemo).length > 60) for (const k in calcMemo) delete calcMemo[k]; return (calcMemo[key] = prCalc(y, m, d, L.lat, L.lon, L.tz, P.method, P.school)); }
function prDay(ds) { const P = prS(), c = P.cache && P.cache.key === prKey(P) && P.cache.months[ds.slice(0, 7)]; if (c && c[ds]) return { ...c[ds], src: 'api' }; return { ...prCalcDay(ds), src: 'calc' }; }
let prBusy = false, prMsg = '';
const offMsg = (P, key, ym) => P.cache && P.cache.key === key && P.cache.months[ym] ? 'Offline: showing cached times.' : 'Offline: using on-device calculation.';
async function prRefresh(force) {
  const P = prS(); if (!P.on || !P.loc || prBusy) return; const now = Date.now(), today = ldate(now, P.loc.tz), ym = today.slice(0, 7), key = prKey(P);
  const have = P.cache && P.cache.key === key && P.cache.months[ym] && now - P.cache.fetched < 20 * 864e5;
  if (have && !force) return; if (!force && typeof navigator !== 'undefined' && navigator.onLine === false) return;
  prBusy = true; prMsg = 'Updating times…';
  try {
    const cache = P.cache && P.cache.key === key ? P.cache : { key, months: {}, fetched: 0 }, targets = [ym]; if (+today.slice(8) >= 24) targets.push(addDay(today.slice(0, 8) + '28', 7).slice(0, 7));
    let okAny = false;
    for (const t of targets) { const [y, m] = t.split('-').map(Number), url = `https://api.aladhan.com/v1/calendar/${y}/${m}?latitude=${P.loc.lat}&longitude=${P.loc.lon}&method=${PM[P.method].api}&school=${P.school}&timezonestring=${encodeURIComponent(P.loc.tz)}`;
      const r = await window.arise.net(url), days = r && r.ok ? prApiParse(r.json, P.loc.tz) : null; if (!days) continue;
      const first = Object.keys(days).sort()[0], ref = prCalcDay(first); // sanity check against local calculation
      if (PRN.some(k => Math.abs(days[first][k] - ref[k]) > 15 * 6e4)) { prMsg = 'Online times looked wrong, using on-device calculation.'; continue; }
      cache.months[t] = days; okAny = true; }
    if (okAny) { cache.fetched = now; const keep = new Set(targets); Object.keys(cache.months).forEach(k => { if (!keep.has(k)) delete cache.months[k]; }); P.cache = cache; prMsg = ''; } else if (!prMsg || prMsg === 'Updating times…') prMsg = offMsg(P, key, ym);
  } catch { prMsg = offMsg(P, key, ym); }
  prBusy = false; save(); if (view === 'prayer' || view === 'dash' || view === 'set') render();
}
/* ---- schedule helpers ---- */
const ftime = (ts, tz) => new Intl.DateTimeFormat('en-US', { timeZone: tz || prS().loc.tz, hour: '2-digit', minute: '2-digit', hourCycle: prS().h24 ? 'h23' : 'h12' }).format(ts);
const fcd = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return p2(Math.floor(s / 3600)) + ':' + p2(Math.floor(s % 3600 / 60)) + ':' + p2(s % 60); };
function prNext(now) { const P = prS(), td = ldate(now, P.loc.tz), a = prDay(td), b = prDay(addDay(td, 1)); for (const k of PRN) if (a[k] > now) return { k, at: a[k] }; return { k: 'fajr', at: b.fajr }; }
function prWin(td) { const a = prDay(td), b = prDay(addDay(td, 1)); return { fajr: [a.fajr, a.sunrise], dhuhr: [a.dhuhr, a.asr], asr: [a.asr, a.maghrib], maghrib: [a.maghrib, a.isha], isha: [a.isha, b.fajr] }; }
function prCur(now) { const P = prS(), td = ldate(now, P.loc.tz), w = prWin(td); for (const k of PRN) if (now >= w[k][0] && now < w[k][1]) return k; const y = prWin(addDay(td, -1)); return now < w.fajr[0] && now < y.isha[1] ? 'isha' : null; }
let prDate = '', prNextAt = 0;
function prTick() {
  const P = S.pr; if (!P || !P.on || !P.loc) return; const now = Date.now(), ds = ldate(now, P.loc.tz);
  if (ds !== prDate) { prDate = ds; prRefresh(false); if (view === 'prayer' || view === 'dash') render(); }
  if (now >= prNextAt) { prNextAt = prNext(now).at; if (view === 'prayer' || view === 'dash') render(); }
  const el = document.getElementById('pcd'), el2 = document.getElementById('pcd2'); if (el || el2) { const c = fcd(prNextAt - now); if (el && el.textContent !== c) el.textContent = c; if (el2 && el2.textContent !== c) el2.textContent = c; }
}
function prCheck() {
  const P = S.pr; if (!P || !P.on || !P.loc) return; const now = Date.now(), td = ldate(now, P.loc.tz); let hit = false;
  for (const k of Object.keys(P.fired)) if (!k.startsWith(td) && !k.startsWith(addDay(td, 1))) delete P.fired[k];
  for (const ds of [td, addDay(td, 1)]) { const D = prDay(ds); for (const k of PRN) { const r = P.rem[k], at = D[k]; if (!r || !r.on) continue; const kb = ds + k + 'b', ka = ds + k + 'a';
    if (P.before > 0 && !P.fired[kb] && now >= at - P.before * 6e4 && now < at) { P.fired[kb] = 1; hit = true; notify('ARISE', `${PRL[k][0]} in ${Math.max(1, Math.round((at - now) / 6e4))} min (${ftime(at)})`, 'start'); }
    if (r.at && !P.fired[ka] && now >= at && now < at + 5 * 6e4) { P.fired[ka] = 1; hit = true; notify('ARISE', `It is time for ${PRL[k][0]} (${ftime(at)})`, 'end'); } } }
  if (hit) save();
}
/* ---- prayer knowledge ---- */
const PRI = {
  fajr: { win: 'From true dawn until sunrise.', rows: [['Sunnah (before)', 2, 'Sunnah mu\u2019akkadah, strongly emphasized'], ['Fard', 2, 'Recited aloud']], note: 'The 2 Sunnah before Fajr are among the most emphasized voluntary prayers.' },
  dhuhr: { win: 'From just after the sun passes its highest point until Asr begins.', rows: [['Sunnah (before)', 4, 'Sunnah mu\u2019akkadah'], ['Fard', 4, 'Recited quietly'], ['Sunnah (after)', 2, 'Sunnah mu\u2019akkadah'], ['Nafl (after)', 2, 'Optional']], note: 'On Friday, Jumu\u2019ah (2 fard rak\u2019ah after the khutbah) replaces Dhuhr. The Sunnah before and after Jumu\u2019ah differs by school.' },
  asr: { win: 'From when an object\u2019s shadow equals its length (Shafi\u2019i, Maliki, Hanbali) or twice its length (Hanafi) until sunset.', rows: [['Sunnah (before)', 4, 'Ghayr mu\u2019akkadah (optional)'], ['Fard', 4, 'Recited quietly']], note: 'It is disliked to delay Asr until the sun turns yellow without a valid reason.' },
  maghrib: { win: 'From sunset until the red twilight disappears (Isha begins).', rows: [['Fard', 3, 'First two rak\u2019ah aloud, the third quietly'], ['Sunnah (after)', 2, 'Sunnah mu\u2019akkadah'], ['Nafl (after)', 2, 'Optional']], note: 'This time is shorter than the others. Pray soon after sunset.' },
  isha: { win: 'From when the twilight disappears until Fajr (best before Islamic midnight).', rows: [['Sunnah (before)', 4, 'Ghayr mu\u2019akkadah (optional)'], ['Fard', 4, 'First two rak\u2019ah aloud, last two quietly'], ['Sunnah (after)', 2, 'Sunnah mu\u2019akkadah'], ['Nafl (after)', 2, 'Optional'], ['Witr', 3, 'Wajib in the Hanafi school, Sunnah mu\u2019akkadah in others']], note: 'Witr is prayed after Isha and before Fajr.' }
};
const prInfo = k => { const I = PRI[k], fard = I.rows.filter(r => r[0] === 'Fard').reduce((a, r) => a + r[1], 0), tot = I.rows.reduce((a, r) => a + r[1], 0); return `<p><b>Time:</b> ${I.win}</p><table class="prt"><tr><th>Part</th><th>Rak\u2019ah</th><th>Notes</th></tr>${I.rows.map(r => `<tr class="${r[0] === 'Fard' ? 'fd' : ''}"><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}<tr><td><b>Total</b></td><td><b>${tot}</b></td><td>${fard} fard</td></tr></table><p class="mute">${I.note}</p>`; };
/* ---- views ---- */
let prRes = [], prNote = '', prChange = false;
const tzOk = tz => { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; } };
const prSetLoc = (name, lat, lon, tz) => { const P = prS(); P.loc = { name: String(name).slice(0, 60), lat: +(+lat).toFixed(4), lon: +(+lon).toFixed(4), tz }; P.cache = null; P.fired = {}; prChange = false; prRes = []; prNote = ''; prNextAt = 0; prDate = ''; prRefresh(true); };
const prLocForm = () => `<div class="win"><h3>Choose your location</h3><p class="mute">Prayer times depend on where you are. Nothing is sent until you press a button.</p>
  <div class="row"><input id="prq" placeholder="Search a city, e.g. Sylhet" size="26"><button class="btn" data-act="pr_search">Search</button><button class="btn q" data-act="pr_ip">Detect by internet (uses your IP)</button></div>
  ${prRes.map((r, i) => `<div class="item"><span>${esc(r.name)}${r.admin1 ? ', ' + esc(r.admin1) : ''}, ${esc(r.country || '')} <small>${esc(r.timezone || '')}</small></span><button class="btn" data-act="pr_pick" data-id="${i}">Use</button></div>`).join('')}
  <div class="row"><small>Or enter manually:</small><input id="prla" placeholder="Latitude" size="9"><input id="prlo" placeholder="Longitude" size="9"><input id="prtz" placeholder="Time zone" value="${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}" size="18"><button class="btn q" data-act="pr_manual">Use</button></div>
  <small>${esc(prNote)}</small>${prS().loc ? '<div class="row"><button class="btn q" data-act="pr_cancel">Cancel</button></div>' : ''}</div>`;
function vPrayer() {
  const P = prS(); if (!P.on) return '<h1>Prayer</h1><div class="win"><p>The prayer feature is off. Turn it on in Settings, Prayer.</p><button class="btn" data-go="set">Open Settings</button></div>';
  if (!P.loc || prChange) return '<h1>Prayer</h1>' + prLocForm();
  const now = Date.now(), tz = P.loc.tz, td = ldate(now, tz), D = prDay(td), W = prWin(td), nx = prNext(now), cur = prCur(now), M = PM[P.method];
  prNextAt = nx.at; const hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: tz, day: 'numeric', month: 'long', year: 'numeric' }).format(now), greg = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now);
  const mid = D.sunset + (prDay(addDay(td, 1)).fajr - D.sunset) / 2, devTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return `<h1>Prayer</h1><div class="win"><div class="row" style="justify-content:space-between"><div><b>${esc(P.loc.name)}</b> <small>${esc(tz)}${tz !== devTz ? ' (times shown in this zone)' : ''}</small><br><small>${greg} · ${hijri}</small></div><div class="row"><button class="btn q" data-act="pr_chg">Change location</button><button class="btn q" data-act="pr_ref">Refresh</button></div></div>
  <small>Source: ${D.src === 'api' ? 'Aladhan (cached monthly)' : 'calculated on this device'} · ${esc(M.n)} · Asr ${P.school ? 'Hanafi' : 'Standard'}${prMsg ? ' · ' + esc(prMsg) : ''}</small></div>
  <div class="win prnext"><small>Next prayer</small><h2>${PRL[nx.k][0]} <span class="ar">${PRL[nx.k][1]}</span> at ${ftime(nx.at)}</h2><div class="timer" id="pcd" style="font-size:54px">${fcd(nx.at - now)}</div></div>
  <div class="win"><table class="prt"><tr><th>Prayer</th><th>Starts</th><th>Ends</th><th></th><th>Remind</th></tr>${PRN.map(k => `<tr class="${k === cur ? 'now' : ''}"><td><b>${PRL[k][0]}</b> <span class="ar">${PRL[k][1]}</span></td><td>${ftime(W[k][0])}</td><td>${ftime(W[k][1])}</td><td>${k === cur ? '<span class="tag act">NOW</span>' : k === nx.k ? '<span class="tag upcoming">NEXT</span>' : W[k][1] <= now ? '<span class="tag fin">DONE</span>' : ''}</td><td><button class="btn q" data-act="pr_rem" data-k="${k}">${P.rem[k].on ? 'On' : 'Off'}</button></td></tr>`).join('')}
  <tr class="mute"><td>Sunrise</td><td>${ftime(D.sunrise)}</td><td></td><td></td><td></td></tr><tr class="mute"><td>Islamic midnight</td><td>${ftime(mid)}</td><td></td><td></td><td></td></tr></table></div>
  <div class="win"><h3>Reminders</h3><div class="row"><label>Remind me <input id="prb" type="number" min="0" max="120" value="${P.before}" style="width:70px"> minutes before (0 = off)</label></div><div class="row">${PRN.map(k => `<label><input type="checkbox" class="pra" data-k="${k}" ${P.rem[k].at ? 'checked' : ''}> ${PRL[k][0]} at prayer time</label>`).join(' ')}</div><div class="row"><button class="btn" data-act="pr_save">Save reminders</button><small>Reminders work while ARISE is open or in the tray.</small></div></div>
  <div class="win"><h3>Prayer details and rak\u2019ah</h3>${PRN.map(k => `<details><summary>${PRL[k][0]} <span class="ar">${PRL[k][1]}</span></summary>${prInfo(k)}</details>`).join('')}</div>
  <div class="win"><h3>Rules at a glance</h3><details open><summary>Conditions</summary><p>Be Muslim and of sound mind. The time has entered. Ritual purity (wudu, or ghusl when needed). Clean body, clothes and place. Cover the awrah. Face the Qibla. Make the intention in the heart.</p></details>
  <details><summary>Main parts of the prayer</summary><p>Standing (if able), opening takbir, reciting Al-Fatihah, ruku, sujud, sitting, final tashahhud, and salam to end. Exact lists differ slightly by school.</p></details>
  <details><summary>Times when voluntary prayer is disliked or forbidden</summary><p>While the sun is rising (about ${ftime(D.sunrise)} to ${ftime(D.sunrise + 15 * 6e4)}), when the sun is at its highest point (a few minutes before ${ftime(D.dhuhr)}), and while it is setting (about ${ftime(D.maghrib - 15 * 6e4)} to ${ftime(D.maghrib)}). These are approximate guides.</p></details>
  <details><summary>Travellers and missed prayers</summary><p>Travellers may shorten 4-rak\u2019ah fard prayers to 2 and may combine some prayers, with conditions that differ by school. A missed prayer should be made up as soon as it is remembered.</p></details>
  <p class="mute">General guidance only. Rules and times differ between schools and local authorities. Calculated times can differ from your mosque timetable by a few minutes. Ask a qualified scholar for rulings. The Hijri date may differ by a day from local moon sighting.</p></div>`;
}
const prCard = () => { const P = S.pr; if (!P || !P.on) return ''; if (!P.loc) return '<div class="win"><h3>Prayer</h3><small>Set your location to see prayer times. <a href="#" data-go="prayer">Open Prayer</a></small></div>'; const nx = prNext(Date.now()); prNextAt = nx.at;
  return `<div class="win"><h3>Next prayer</h3><b style="font-size:20px">${PRL[nx.k][0]}</b> at ${ftime(nx.at)} <span class="timer" id="pcd2" style="font-size:22px;margin-left:8px">${fcd(nx.at - Date.now())}</span> <small><a href="#" data-go="prayer">All times</a></small></div>`; };
const prSettings = () => { const P = prS(); return `<div class="win"><h3>Prayer (optional)</h3><div class="row"><label><input type="checkbox" id="spr" ${P.on ? 'checked' : ''}> Enable prayer times, countdown and reminders</label></div>
  <div class="row"><label>Method <select id="spm">${Object.entries(PM).map(([k, m]) => `<option value="${k}" ${P.method === k ? 'selected' : ''}>${m.n}</option>`).join('')}</select></label><label>Asr <select id="spa"><option value="1" ${P.school ? 'selected' : ''}>Hanafi (later Asr)</option><option value="0" ${!P.school ? 'selected' : ''}>Standard (Shafi\u2019i, Maliki, Hanbali)</option></select></label><label><input type="checkbox" id="sph" ${P.h24 ? 'checked' : ''}> 24-hour clock</label></div>
  <div class="row"><button class="btn" data-act="pr_cfg">Save prayer settings</button>${P.on ? '<button class="btn q" data-go="prayer">Open Prayer</button>' : ''}</div><small>Times are calculated on your device and refreshed from an online service once a month when internet is available. Choose your location on the Prayer page.</small></div>`; };
const prOn = () => !!prS().on;
const prMirror = () => { const P = prS(); if (P.on === prMirror.on) return; prMirror.on = P.on; };
EXT.pr_ = b => {
  const a = b.dataset.act, P = prS(), g = i => (document.getElementById(i) || {});
  if (a === 'pr_cfg') { const was = P.on; P.on = !!g('spr').checked; P.method = PM[g('spm').value] ? g('spm').value : 'karachi'; P.school = g('spa').value === '0' ? 0 : 1; P.h24 = !!g('sph').checked; P.cache = null; P.fired = {}; prNextAt = 0; prDate = ''; for (const k in calcMemo) delete calcMemo[k]; if (P.on) prRefresh(true); say('PRAYER SETTINGS SAVED', P.on ? 'Prayer is on.' : 'Prayer is off.'); return true; }
  if (a === 'pr_search') { const q = String(g('prq').value || '').trim(); if (q.length < 2) { prNote = 'Type at least 2 letters.'; return true; } prNote = 'Searching…'; window.arise.net('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=6&language=en&format=json').then(r => { prRes = r.ok && r.json && Array.isArray(r.json.results) ? r.json.results.filter(x => x.timezone && isFinite(x.latitude)) : []; prNote = prRes.length ? '' : (r.ok ? 'No city found.' : 'Search needs internet. You can enter coordinates manually.'); render(); }); return true; }
  if (a === 'pr_pick') { const r = prRes[+b.dataset.id]; if (r) { prSetLoc(r.name + (r.country ? ', ' + r.country : ''), r.latitude, r.longitude, r.timezone); return true; } return false; }
  if (a === 'pr_ip') { prNote = 'Detecting…'; window.arise.net('https://ipwho.is/').then(r => { const j = r.json; if (r.ok && j && j.success !== false && isFinite(j.latitude) && j.timezone && j.timezone.id) prSetLoc((j.city || 'My location') + (j.country ? ', ' + j.country : ''), j.latitude, j.longitude, j.timezone.id); else prNote = 'Could not detect your location. Search a city instead.'; render(); }); return true; }
  if (a === 'pr_manual') { const la = +g('prla').value, lo = +g('prlo').value, tz = String(g('prtz').value || '').trim(); if (!(g('prla').value !== '' && la >= -90 && la <= 90 && g('prlo').value !== '' && lo >= -180 && lo <= 180)) { prNote = 'Latitude must be -90 to 90 and longitude -180 to 180.'; return true; } if (!tzOk(tz)) { prNote = 'Unknown time zone. Example: Asia/Dhaka.'; return true; } prSetLoc('Custom location', la, lo, tz); return true; }
  if (a === 'pr_chg') { prChange = true; return true; } if (a === 'pr_cancel') { prChange = false; return true; }
  if (a === 'pr_ref') { prRefresh(true); return true; }
  if (a === 'pr_rem') { const k = b.dataset.k; if (P.rem[k]) P.rem[k].on = !P.rem[k].on; return true; }
  if (a === 'pr_save') { const v = Math.round(+g('prb').value); if (!(v >= 0 && v <= 120)) { say('INPUT NEEDED', 'Minutes must be 0 to 120.'); return false; } P.before = v; document.querySelectorAll('.pra').forEach(c => { if (P.rem[c.dataset.k]) P.rem[c.dataset.k].at = c.checked; }); say('REMINDERS SAVED', 'Prayer reminders updated.'); return true; }
  return false;
};
NAV.splice(NAV.findIndex(n => n[0] === 'log'), 0, ['prayer', 'Prayer', 'M20 14a8 8 0 01-10-10 8 8 0 1010 10z']);
V.prayer = () => vPrayer();
