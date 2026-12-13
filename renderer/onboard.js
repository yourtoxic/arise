/* ARISE first-run onboarding: Name > Age > Height > Weight > Hobbies. Saves into Profile > About you. */
const ONB = ['name', 'age', 'height', 'weight', 'hobbies'];
const onbOn = () => !!(S.onb && !S.onb.done);
let onbDraft = { u: '' };
const onbHtml = () => {
  const st = S.onb.step, P = S.profile, k = ONB[st], hi = P.hu === 'ft' ? Math.round((P.heightCm || 0) / 2.54) : 0, u = onbDraft.u || (k === 'height' ? P.hu : P.wu) || (k === 'height' ? 'cm' : 'kg');
  const body = {
    name: `<h2>What should we call you?</h2><p class="mute">This name appears on your dashboard.</p><input id="onbv" maxlength="24" placeholder="Your name" value="${esc(P.name)}" autocomplete="off">`,
    age: `<h2>How old are you?</h2><p class="mute">Optional. Whole years, 5 to 120.</p><input id="onbv" type="number" min="5" max="120" placeholder="Age" value="${P.age || ''}">`,
    height: `<h2>How tall are you?</h2><p class="mute">Optional.</p><div class="row" style="justify-content:center"><select id="onbu" data-act="ob_unit"><option value="cm" ${u !== 'ft' ? 'selected' : ''}>cm</option><option value="ft" ${u === 'ft' ? 'selected' : ''}>ft / in</option></select><input id="onbv" type="number" step="any" placeholder="${u === 'ft' ? 'ft' : 'cm'}" value="${P.heightCm ? (u === 'ft' ? Math.floor(hi / 12) : P.heightCm) : ''}" style="width:90px">${u === 'ft' ? `<input id="onbv2" type="number" step="any" placeholder="in" value="${P.heightCm ? hi % 12 : ''}" style="width:80px">` : ''}</div>`,
    weight: `<h2>How much do you weigh?</h2><p class="mute">Optional.</p><div class="row" style="justify-content:center"><select id="onbu"><option value="kg" ${u !== 'lb' ? 'selected' : ''}>kg</option><option value="lb" ${u === 'lb' ? 'selected' : ''}>lb</option></select><input id="onbv" type="number" step="any" placeholder="${u}" value="${P.weightKg ? (u === 'lb' ? (P.weightKg * 2.20462).toFixed(1) : P.weightKg) : ''}" style="width:110px"></div>`,
    hobbies: `<h2>What do you enjoy?</h2><p class="mute">Optional. Add hobbies one by one.</p><div class="row" style="justify-content:center"><input id="onbv" maxlength="30" placeholder="A hobby" autocomplete="off"><button class="btn q" data-act="ob_add">Add</button></div><div id="onbch" class="row" style="justify-content:center"></div>`
  }[k];
  return `<div class="onb"><div class="onbin win"><small class="mute">Step ${st + 1} of ${ONB.length}</small><div class="onbdots">${ONB.map((_, i) => `<i class="${i === st ? 'on' : i < st ? 'done' : ''}"></i>`).join('')}</div>${body}<p class="onberr" id="onberr"></p>
  <div class="row" style="justify-content:center">${st ? '<button class="btn q" data-act="ob_back">Back</button>' : ''}<button class="btn q" data-act="ob_skip">Skip</button><button class="btn" data-act="ob_next">${st === ONB.length - 1 ? 'Finish' : 'Next'}</button></div><small><a href="#" data-act="ob_skipall">Skip setup</a></small></div></div>`;
};
function onbChips() { const c = document.getElementById('onbch'); if (c) c.innerHTML = (S.profile.hobbies || []).map((h, i) => `<span class="chipx">${esc(h)} <button class="btn q" data-act="ob_del" data-id="${i}" title="Remove">x</button></span>`).join(''); }
<<<<<<< HEAD
function onbPaint() {
  const b = box('onbbox'); if (!setH(b, onbOn() ? onbHtml() : '')) return;
  if (onbOn()) { onbChips(); const f = document.getElementById('onbv'); if (f) f.focus(); }
=======
let onbWas = false;
function onbPaint() {
  const on = onbOn(), b = box('onbbox'); if (!setH(b, on ? onbHtml() : '')) return;
  if (on) {
    // fade in only when the overlay first appears; re-fading on every step let the dashboard show through
    if (!onbWas && b.firstElementChild && b.firstElementChild.animate) b.firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease' });
    onbChips(); const f = document.getElementById('onbv'); if (f) f.focus();
  }
  onbWas = on;
>>>>>>> master
}
const onbErr = m => { const e = document.getElementById('onberr'); if (e) e.textContent = m || ''; };
function onbNext(skip) {
  const st = S.onb.step, k = ONB[st], P = S.profile, v = (document.getElementById('onbv') || {}).value || '', v2 = (document.getElementById('onbv2') || {}).value || '', u = (document.getElementById('onbu') || {}).value || '';
  if (!skip) {
    if (k === 'name') { const n = v.trim().slice(0, 24); if (!n) return onbErr('Enter a name or press Skip.'); P.name = n; }
    else if (k === 'age' && v !== '') { const r = parseAbout({ age: v, hu: P.hu, h1: '', w: '', wu: P.wu }, P); if (r.err) return onbErr(r.err); P.age = r.data.age; }
    else if (k === 'height' && v !== '') { const r = parseAbout({ age: '', hu: u || 'cm', h1: v, h2: v2, w: '', wu: P.wu }, P); if (r.err) return onbErr(r.err); P.heightCm = r.data.heightCm; P.hu = r.data.hu; }
    else if (k === 'weight' && v !== '') { const r = parseAbout({ age: '', hu: P.hu, h1: '', w: v, wu: u || 'kg' }, P); if (r.err) return onbErr(r.err); P.weightKg = r.data.weightKg; P.wu = r.data.wu; }
    else if (k === 'hobbies' && v.trim()) onbAdd();
  }
  onbDraft = { u: '' }; onbErr('');
  if (st >= ONB.length - 1) { S.onb.done = true; say('WELCOME, ' + (P.name || 'HUNTER').toUpperCase(), 'Your profile is saved. Edit it anytime in Profile.', 1); } else S.onb.step = st + 1;
  save(); render();
}
function onbAdd() {
  const el = document.getElementById('onbv'), h = ((el && el.value) || '').trim().slice(0, 30); if (!h) return onbErr('Type a hobby first.');
  const l = S.profile.hobbies = S.profile.hobbies || []; if (l.length >= 12) return onbErr('Up to 12 hobbies.');
  if (!l.some(x => x.toLowerCase() === h.toLowerCase())) l.push(h); el.value = ''; onbErr(''); onbChips(); save();
}
EXT.ob_ = b => {
  const a = b.dataset.act;
  if (a === 'ob_next') onbNext(false); else if (a === 'ob_skip') onbNext(true);
  else if (a === 'ob_back') { if (S.onb.step > 0) { S.onb.step--; onbDraft = { u: '' }; return true; } }
  else if (a === 'ob_skipall') { S.onb.done = true; return true; }
  else if (a === 'ob_add') onbAdd();
  else if (a === 'ob_del') { S.profile.hobbies.splice(+b.dataset.id, 1); onbChips(); save(); }
  return false;
};
document.addEventListener('change', e => { if (e.target.id === 'onbu' && onbOn()) { onbDraft = { u: e.target.value }; const k = ONB[S.onb.step]; if (k === 'height') S.profile.hu = e.target.value; else S.profile.wu = e.target.value; const b = box('onbbox'); b.__h = null; onbPaint(); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && onbOn() && /^onbv/.test(e.target.id)) { e.preventDefault(); if (ONB[S.onb.step] === 'hobbies' && e.target.value.trim()) onbAdd(); else onbNext(false); } });
