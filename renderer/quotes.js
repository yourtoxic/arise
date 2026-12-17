/* Dashboard quote ticker: reads renderer/quotes.txt (one quote per line, # = comment) and shows them one by one with a typing animation. */
let QS = [], qi = -1, qDone = -1, qUntil = 0, qTy = null, qOut = null;
const quoteCard = () => QS.length ? '<div class="win qbox"><small class="mute">SYSTEM VOICE</small><p class="qtx" id="qtx"></p></div>' : '';
const qParse = t => String(t || '').split(/\r?\n/).map(s => s.trim().replace(/^["\u201C\u201D']+|["\u201C\u201D']+$/g, '').trim()).filter(s => s.length > 2 && s[0] !== '#');
const qShuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const qCalm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function qType(el, text, animate) {
  clearInterval(qTy); el.classList.remove('out', 'typing');
  const full = '\u201C' + text + '\u201D';
  if (!animate || qCalm()) { el.textContent = full; return; }
  let n = 0; el.textContent = ''; el.classList.add('typing');
  qTy = setInterval(() => { n++; el.textContent = full.slice(0, n); if (n >= full.length) { clearInterval(qTy); el.classList.remove('typing'); } }, 26);
}
function qTick() {
  const el = document.getElementById('qtx'); if (!el || !QS.length || qOut) return;
  if (qi < 0) qi = 0;
  if (el.dataset.k !== String(qi)) {
    el.dataset.k = qi; const fresh = qDone !== qi; qDone = qi; qType(el, QS[qi], fresh);
    if (fresh) qUntil = Date.now() + QS[qi].length * 26 + 2500 + QS[qi].length * 45;
  } else if (Date.now() >= qUntil) {
    el.classList.add('out');
    qOut = setTimeout(() => { qOut = null; qi = (qi + 1) % QS.length; }, 600);
  }
}
setInterval(qTick, 400);
try { pageLoaded.then(() => window.arise.quotes()).then(t => { QS = qShuffle(qParse(t)); if (QS.length && typeof view !== 'undefined' && view === 'dash') render(); }); } catch {}
