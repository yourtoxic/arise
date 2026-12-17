/* ARISE Vocu: a daily vocabulary list written by the AI assistant (Nyxis).
   Words stay for the whole day. Done words go to Saved, unfinished words go to Draft at midnight (-5 XP each). */
const VC_SYS = 'You are a vocabulary tutor inside the ARISE app. Reply with ONLY a JSON array and nothing else: no Markdown, no code fences, no commentary. ' +
  'Each item is an object with these string fields: "word", "pos" (noun, verb, adj, adv...), "ipa" (pronunciation, may be empty), "mean" (simple clear English meaning, max 20 words), "bn" (the meaning in Bangla, or empty string if not requested), "ex" (one natural example sentence using the word). ' +
  'Words must be real English words, useful for learners, all different from each other and from any word listed as already known.';
const vcS = () => {
  const v = S.vocu = S.vocu || {};
  v.limit = Math.min(20, Math.max(1, Math.round(+v.limit) || 5)); v.type = String(v.type || ''); if (v.bn === undefined) v.bn = true; v.day = v.day || '';
  ['words', 'saved', 'draft'].forEach(k => { if (!Array.isArray(v[k])) v[k] = []; });
  return v;
};
const foldOpen = (k, d) => fold[k] === undefined ? d : fold[k];
let vcBusy = false, vcMsg = '', vcT = null;

/* A new day started: unfinished words move to Draft and cost 5 XP each. */
function vcRoll() {
  const v = vcS(), t = today(); if (!v.day || v.day >= t) return false;
  const miss = v.words.filter(w => !w.done), day = v.day;
  miss.forEach(w => v.draft.unshift({ ...w, day }));
  v.words = []; v.day = '';
  if (miss.length) { addXp(-5 * miss.length, `Vocabulary not completed (${miss.length})`); say('VOCAB PENALTY', `${miss.length} word${miss.length > 1 ? 's' : ''} not finished. -${5 * miss.length} XP. Moved to Draft.`); }
  return true;
}
function vcInit() { vcS(); if (vcRoll()) save(); vcSync(); }
setInterval(() => { if (vcRoll()) { save(); vcSync(); render(); } }, 30000);

const vcTxt = (title, list) => `ARISE Vocabulary - ${title} (${list.length})\nExported ${ds(new Date())}\n\n` +
  list.map((w, i) => `${i + 1}. ${w.w}${w.pos ? ' (' + w.pos + ')' : ''}${w.ipa ? '  ' + w.ipa : ''}\n   Meaning: ${w.mean}\n${w.bn ? '   Bangla: ' + w.bn + '\n' : ''}   Example: ${w.ex}\n   Day: ${w.day || ''}\n`).join('\n');
function vcSync() { clearTimeout(vcT); vcT = setTimeout(() => { const v = vcS(); try { window.arise.vocuSync(vcTxt('Saved', v.saved), vcTxt('Draft', v.draft)); } catch {} }, 400); }

function vcParse(t, n) {
  const s = String(t || '').replace(/```(?:json)?/gi, '').trim(), i = s.indexOf('['), j = s.lastIndexOf(']'); if (i < 0 || j < i) return null;
  let arr; try { arr = JSON.parse(s.slice(i, j + 1)); } catch { return null; } if (!Array.isArray(arr)) return null;
  const seen = new Set(), out = [], cut = (x, m) => String(x == null ? '' : x).trim().slice(0, m);
  for (const x of arr) {
    if (!x || typeof x !== 'object') continue;
    const w = cut(x.word || x.w, 60), mean = cut(x.mean || x.meaning, 300); if (!w || !mean || seen.has(w.toLowerCase())) continue; seen.add(w.toLowerCase());
    out.push({ id: crypto.randomUUID(), w, pos: cut(x.pos, 20), ipa: cut(x.ipa, 60), mean, bn: cut(x.bn || x.bangla, 300), ex: cut(x.ex || x.example, 300), done: false });
  }
  return out.slice(0, n);
}
async function vcGen() {
  const v = vcS(); vcRoll(); if (vcBusy) return;
  if (!ready()) { vcMsg = 'Choose a provider and add its key in Nyxis first (Provider and key).'; return render(); }
  if (!v.type.trim()) { vcMsg = 'Type a topic first, for example: historical.'; return render(); }
  const n = v.limit, avoid = [...v.words, ...v.saved, ...v.draft].map(w => w.w).slice(0, 150).join(', ');
  vcBusy = true; vcMsg = ''; render();
  const ask = `Give exactly ${n} English vocabulary words about this topic or type: "${v.type}".${v.bn ? ' Include the Bangla meaning in "bn".' : ' Leave "bn" as an empty string.'}${avoid ? ' Already known, do not repeat: ' + avoid + '.' : ''}`;
  let r; try { r = await window.arise.chat(prov(), model(), '', [{ role: 'user', content: ask }], VC_SYS); } catch { r = { ok: false, error: 'Request failed.' }; }
  vcBusy = false;
  if (!r || !r.ok) { vcMsg = (r && r.error) || 'Request failed.'; return render(); }
  const list = vcParse(r.text, n); if (!list || !list.length) { vcMsg = `${aiName()} did not return a usable list. Try again or pick a stronger model.`; return render(); }
  v.words = list; v.day = today(); vcMsg = list.length < n ? `Got ${list.length} of ${n} words. You can regenerate.` : '';
  save(); vcSync(); render(); say('VOCU READY', `${list.length} new word${list.length > 1 ? 's' : ''} for today.`);
}

const vcCard = (w, mode) => `<div class="vw ${w.done ? 'dn' : ''}">${mode === 'today' ? `<button class="vck ${w.done ? 'on' : ''}" data-act="vc_chk" data-id="${w.id}" role="checkbox" aria-checked="${!!w.done}" aria-label="Mark ${esc(w.w)} as learned">${w.done ? '\u2713' : ''}</button>` : mode === 'draft' ? `<button class="vck" data-act="vc_learn" data-id="${w.id}" role="checkbox" aria-checked="false" aria-label="Mark ${esc(w.w)} as learned" title="Mark as learned (+1 XP)"></button>` : ''}` +
  `<div class="vwb"><div class="vwh"><b>${esc(w.w)}</b>${w.pos ? `<small>${esc(w.pos)}</small>` : ''}${w.ipa ? `<small>${esc(w.ipa)}</small>` : ''}${mode !== 'today' && w.day ? `<small class="mute">${esc(w.day)}</small>` : ''}</div><p>${esc(w.mean)}</p>${w.bn ? `<p class="vbn">${esc(w.bn)}</p>` : ''}<p class="vex">${esc(w.ex)}</p></div>` +
  `${mode !== 'today' ? `<button class="btn q sm" data-act="vc_del" data-id="${w.id}" data-l="${mode}">Remove</button>` : ''}</div>`;
const vcFold = (key, dflt, title, sub, body) => `<details class="win fold" data-fold="${key}" ${foldOpen(key, dflt) ? 'open' : ''}><summary><h3>${title}</h3><small>${sub}</small></summary>${body}</details>`;

function vVocu() {
  const v = vcS(); if (vcRoll()) setTimeout(() => { save(); vcSync(); }, 0);
  const has = v.day === today() && v.words.length, done = v.words.filter(w => w.done).length, any = done > 0, nm = esc(aiName());
  const form = has
    ? `<p>Today's words are ready. New words can be generated tomorrow.</p>${any ? '' : '<div class="row"><button class="btn q" data-act="vc_regen">Regenerate</button><small class="mute">Possible until you finish your first word.</small></div>'}`
    : `<div class="row"><label>Type <input id="vct" maxlength="80" placeholder="e.g. historical, business, nature" value="${esc(v.type)}" size="34"></label><label>Words <input id="vcn" type="number" min="1" max="20" value="${v.limit}" style="width:70px"></label><label><input type="checkbox" id="vcb" ${v.bn ? 'checked' : ''}> Bangla meaning</label></div><div class="row"><button class="btn" data-act="vc_gen" ${vcBusy ? 'disabled' : ''}>${vcBusy ? nm + ' is writing...' : 'Generate with ' + nm}</button></div>`;
  const list = (l, mode, empty) => l.length ? l.map(w => vcCard(w, mode)).join('') : `<p class="mute">${empty}</p>`;
  return `<h1>Vocu</h1><p class="mute">Daily vocabulary by ${nm}. +1 XP for every word you finish, -5 XP for every word left unfinished when the day ends.</p>` +
    (vcMsg ? `<div class="win sys"><p>${esc(vcMsg)}</p></div>` : '') +
    vcFold('vcGen', !has, 'Generate', has ? `${v.words.length} words today` : `${v.limit} words`, form) +
    vcFold('vcToday', true, 'Today', `${done}/${v.words.length} done`, has ? list(v.words, 'today') : '<p class="mute">No words yet. Generate today\'s list above.</p>') +
    vcFold('vcSaved', false, 'Saved', `${v.saved.length} words`, `<div class="row"><button class="btn q" data-act="vc_exp" data-l="saved" ${v.saved.length ? '' : 'disabled'}>Export .txt</button><button class="btn q" data-act="vc_dir">Open folder</button></div>${list(v.saved, 'saved', 'Finished words appear here.')}`) +
    vcFold('vcDraft', false, 'Draft', `${v.draft.length} words`, `<div class="row"><button class="btn q" data-act="vc_exp" data-l="draft" ${v.draft.length ? '' : 'disabled'}>Export .txt</button><button class="btn q" data-act="vc_dir">Open folder</button></div>${list(v.draft, 'draft', 'Words you did not finish in time land here. Tick one to mark it learned.')}`);
}
const vcDash = () => { const v = vcS(); if (!(v.day === today() && v.words.length)) return ''; const d = v.words.filter(w => w.done).length; return `<div class="win"><div class="row" style="justify-content:space-between"><div><small class="mute">VOCU</small><div>Today's words: <b>${d}/${v.words.length}</b></div></div><button class="btn q" data-go="vocu">Open</button></div></div>`; };

EXT.vc_ = b => {
  const a = b.dataset.act, v = vcS(), id = b.dataset.id;
  if (a === 'vc_gen') { vcGen(); return false; }
  if (a === 'vc_regen') { if (v.words.some(w => w.done)) return false; v.words = []; v.day = ''; vcGen(); return true; }
  if (a === 'vc_chk') {
    const w = v.words.find(x => x.id === id); if (!w || v.day !== today()) return false;
    w.done = !w.done; v.saved = v.saved.filter(s => s.id !== w.id);
    if (w.done) { v.saved.unshift({ ...w, doneAt: Date.now(), day: v.day }); addXp(1, 'Vocabulary: ' + w.w); } else addXp(-1, 'Vocabulary unchecked: ' + w.w, true);
    vcSync(); return true;
  }
  if (a === 'vc_learn') { const i = v.draft.findIndex(x => x.id === id); if (i < 0) return false; const w = v.draft.splice(i, 1)[0]; w.done = true; w.doneAt = Date.now(); v.saved.unshift(w); addXp(1, 'Vocabulary (late): ' + w.w); vcSync(); return true; }
  if (a === 'vc_del') { const l = b.dataset.l === 'draft' ? 'draft' : 'saved'; askConfirm('Remove this word from ' + (l === 'draft' ? 'Draft' : 'Saved') + '?', 'Remove').then(ok => { if (!ok) return; v[l] = v[l].filter(x => x.id !== id); save(); vcSync(); render(); }); return false; }
  if (a === 'vc_exp') { const l = b.dataset.l === 'draft' ? 'draft' : 'saved'; window.arise.saveTxt(`arise-vocabulary-${l}.txt`, vcTxt(l === 'draft' ? 'Draft' : 'Saved', v[l])).then(r => { if (r && r.ok) say('EXPORTED', 'Saved to ' + r.path); }); return false; }
  if (a === 'vc_dir') { window.arise.vocuDir(); return false; }
  return false;
};
document.addEventListener('input', e => {
  const t = e.target; if (!t || !t.id) return;
  if (t.id === 'vct') vcS().type = t.value.slice(0, 80);
  else if (t.id === 'vcn') { const n = Math.round(+t.value); if (n >= 1) vcS().limit = Math.min(20, n); }
});
document.addEventListener('change', e => { if (e.target && e.target.id === 'vcb') { vcS().bn = !!e.target.checked; save(); } if (e.target && (e.target.id === 'vct' || e.target.id === 'vcn')) { if (e.target.id === 'vcn') e.target.value = vcS().limit; save(); } });
NAV.splice(NAV.findIndex(n => n[0] === 'guide'), 0, ['vocu', 'Vocu', 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM8 7h7M8 11h5']);
V.vocu = () => vVocu();
