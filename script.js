const $ = i => document.getElementById(i);
const EPS = ['eps', 'epsilon', 'ε', 'λ'];
const W = 900, H = 520, R = 24;

const PRESETS = {
  'DFA: berakhiran ab': { str: 'aab', def:
`state: q0,q1,q2
awal: q0
akhir: q2
alfabet: a,b
transisi:
q0,a -> q1
q0,b -> q0
q1,a -> q1
q1,b -> q2
q2,a -> q1
q2,b -> q0` },
  'NFA: mengandung aba': { str: 'bbabaa', def:
`state: q0,q1,q2,q3
awal: q0
akhir: q3
alfabet: a,b
transisi:
q0,a -> q0,q1
q0,b -> q0
q1,b -> q2
q2,a -> q3
q3,a -> q3
q3,b -> q3` },
  'ε-NFA: a* diikuti b*': { str: 'aabb', def:
`state: s0,s1,s2
awal: s0
akhir: s2
alfabet: a,b
transisi:
s0,a -> s0
s0,eps -> s1
s1,b -> s1
s1,eps -> s2` }
};

let M = null, P = {}, hist = [], idx = 0, str = '', drag = null;
const svg = $('svg');
const esc = s => s.replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const list = v => v.split(/[\s,|]+/).filter(Boolean);

/* ---------- Parser ---------- */
function parse(text) {
  const m = { states: [], start: '', finals: [], alpha: [], tr: [] }, errs = [];
  let inT = false, n = 0;
  for (const raw of text.split('\n')) {
    n++;
    let l = raw.replace(/#.*/, '').trim();
    if (!l) continue;
    const k = l.match(/^(states?|start|awal|final|akhir|alphabet|alfabet|transitions?|transisi)\s*:\s*(.*)$/i);
    if (k) {
      const key = ({state:'states',states:'states',start:'start',awal:'start',final:'final',akhir:'final',alphabet:'alphabet',alfabet:'alphabet',transition:'transitions',transitions:'transitions',transisi:'transitions'})[k[1].toLowerCase()], v = k[2];
      inT = key === 'transitions';
      if (key === 'states') m.states = [...new Set(list(v))];
      else if (key === 'start') m.start = list(v)[0] || '';
      else if (key === 'final') m.finals = list(v);
      else if (key === 'alphabet') m.alpha = list(v);
      if (!inT || !v.trim()) continue;
      l = v.trim();
    } else if (!inT) { errs.push(`Baris ${n}: tidak dikenali "${l}"`); continue; }
    const x = l.match(/^([^\s,]+)\s*,\s*([^\s,]+?)\s*->\s*(.+)$/);
    if (!x) { errs.push(`Baris ${n}: format transisi salah (contoh: q0,a -> q1)`); continue; }
    m.tr.push({ n, from: x[1], sym: EPS.includes(x[2]) ? 'eps' : x[2], to: list(x[3]) });
  }
  const S = new Set(m.states), A = new Set(m.alpha);
  if (!m.states.length) errs.push('Himpunan state masih kosong.');
  if (!m.start) errs.push('State awal belum diisi.');
  else if (!S.has(m.start)) errs.push(`State awal "${m.start}" tidak ada di himpunan state.`);
  m.finals.forEach(f => { if (!S.has(f)) errs.push(`State akhir "${f}" tidak ada di himpunan state.`); });
  m.tr.forEach(t => {
    if (!S.has(t.from)) errs.push(`Baris ${t.n}: state asal "${t.from}" tidak ada di himpunan state.`);
    if (!t.to.length) errs.push(`Baris ${t.n}: state tujuan kosong.`);
    t.to.forEach(y => { if (!S.has(y)) errs.push(`Baris ${t.n}: state tujuan "${y}" tidak ada di himpunan state.`); });
    if (t.sym !== 'eps' && !A.has(t.sym)) errs.push(`Baris ${t.n}: simbol "${t.sym}" tidak ada di alfabet.`);
  });
  if (errs.length) return { errs };

  const delta = {}, groups = new Map();
  let eps = false;
  m.tr.forEach(t => t.to.forEach(y => {
    const k = t.from + '|' + t.sym;
    (delta[k] = delta[k] || []);
    if (!delta[k].includes(y)) delta[k].push(y);
    if (t.sym === 'eps') eps = true;
    const gk = t.from + '|' + y;
    let g = groups.get(gk);
    if (!g) groups.set(gk, g = { from: t.from, to: y, labels: new Set() });
    g.labels.add(t.sym);
  }));
  const nd = Object.values(delta).some(a => a.length > 1);
  const partial = m.states.some(s => m.alpha.some(a => !delta[s + '|' + a]));
  const type = eps ? 'ε-NFA' : nd ? 'NFA' : partial ? 'DFA (parsial)' : 'DFA';
  return { M: { ...m, finals: new Set(m.finals), delta, groups, type } };
}

/* ---------- Simulasi ---------- */
function closure(arr) {
  const r = new Set(arr), st = [...arr];
  while (st.length) {
    const x = st.pop();
    (M.delta[x + '|eps'] || []).forEach(y => { if (!r.has(y)) { r.add(y); st.push(y); } });
  }
  return r;
}
function move(set, sym) {
  const r = new Set();
  set.forEach(x => (M.delta[x + '|' + sym] || []).forEach(y => r.add(y)));
  return closure([...r]);
}
function init() {
  str = $('str').value.trim();
  idx = 0;
  hist = M ? [closure([M.start])] : [];
  refresh();
}
function fwd() { if (!M || idx >= str.length) return; hist[idx + 1] = move(hist[idx], str[idx]); idx++; refresh(); }
function back() { if (M && idx > 0) { idx--; refresh(); } }
function runAll() { if (!M) return; while (idx < str.length) { hist[idx + 1] = move(hist[idx], str[idx]); idx++; } refresh(); }
function refresh() { info(); draw(); }

/* ---------- Panel info ---------- */
function info() {
  const res = $('res');
  ['bBack', 'bFwd', 'bRun', 'bStart'].forEach(b => $(b).disabled = !M);
  if (!M) {
    $('tape').innerHTML = ''; $('trace').innerHTML = '';
    res.className = 'res'; res.textContent = 'Definisi mesin belum valid.';
    return;
  }
  const n = str.length, done = idx === n, cur = hist[idx];
  const acc = [...cur].some(s => M.finals.has(s));
  $('tape').innerHTML = n
    ? [...str].map((c, i) => `<span class="${i < idx ? 'd' : i === idx ? 'c' : ''}">${esc(c)}</span>`).join('')
    : '<i>(string kosong)</i>';
  if (done) { res.className = 'res ' + (acc ? 'ok' : 'no'); res.textContent = acc ? 'DITERIMA (ACCEPTED)' : 'DITOLAK (REJECTED)'; }
  else {
    res.className = 'res run';
    res.textContent = `Langkah ${idx} dari ${n}` + (cur.size ? '' : '. Tidak ada state aktif, string pasti ditolak.');
  }
  $('trace').innerHTML = hist.slice(0, idx + 1).map((s, i) =>
    `<li><b>${i ? `baca “${esc(str[i - 1])}”` : 'awal'}</b> → {${[...s].map(esc).join(', ') || '∅'}}</li>`).join('');
  $('trace').scrollTop = 1e6;
  $('bBack').disabled = idx === 0;
  $('bFwd').disabled = $('bRun').disabled = done;
}

/* ---------- Diagram ---------- */
function layout() {
  const old = P; P = {};
  const st = [M.start, ...M.states.filter(s => s !== M.start)], n = st.length;
  st.forEach((s, i) => {
    const a = Math.PI + 2 * Math.PI * i / n;
    P[s] = old[s] || (n === 1 ? { x: W / 2, y: H / 2 } : { x: W / 2 + (W / 2 - 100) * Math.cos(a), y: H / 2 + (H / 2 - 80) * Math.sin(a) });
  });
}
const U = t => [Math.cos(t), Math.sin(t)];
const add = (p, [x, y], r) => ({ x: p.x + x * r, y: p.y + y * r });
const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

function draw() {
  if (!M) { svg.innerHTML = ''; return; }
  const cur = hist[idx], done = idx === str.length;
  const acc = [...cur].some(s => M.finals.has(s));
  const prev = idx > 0 ? hist[idx - 1] : null, sym = idx > 0 ? str[idx - 1] : null;
  const pts = Object.values(P);
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  let h = '<defs>' + [['m', '#46556b'], ['mh', '#e8590c']].map(([id, c]) =>
    `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join('') + '</defs>';
  let labels = '';
  for (const g of M.groups.values()) {
    const a = P[g.from], b = P[g.to];
    const used = prev && [...g.labels].includes(sym) && prev.has(g.from) && (M.delta[g.from + '|' + sym] || []).includes(g.to);
    const lab = [...g.labels].map(x => x === 'eps' ? 'ε' : x).sort().join(',');
    const cls = used ? ' hot' : '', mk = used ? 'mh' : 'm';
    let d, lx, ly;
    if (g.from === g.to) {
      let ang = Math.hypot(a.x - cx, a.y - cy) < 5 ? -Math.PI / 2 : Math.atan2(a.y - cy, a.x - cx);
      if (g.from === M.start && Math.cos(ang) < -0.5) ang = -Math.PI / 2;
      const p1 = add(a, U(ang - .5), R), p2 = add(a, U(ang + .5), R);
      const c1 = add(a, U(ang - .4), R + 62), c2 = add(a, U(ang + .4), R + 62), L = add(a, U(ang), R + 62);
      d = `M${p1.x} ${p1.y}C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y}`;
      lx = L.x; ly = L.y;
    } else {
      const rev = M.groups.has(g.to + '|' + g.from);
      const [ux, uy] = unit(b.x - a.x, b.y - a.y), nx = -uy, ny = ux, off = rev ? 56 : 0;
      const C = { x: (a.x + b.x) / 2 + nx * off, y: (a.y + b.y) / 2 + ny * off };
      const s = add(a, unit(C.x - a.x, C.y - a.y), R), e = add(b, unit(C.x - b.x, C.y - b.y), R);
      d = `M${s.x} ${s.y}Q${C.x} ${C.y} ${e.x} ${e.y}`;
      const k = rev ? 14 : -13;
      lx = .25 * a.x + .5 * C.x + .25 * b.x + nx * k; ly = .25 * a.y + .5 * C.y + .25 * b.y + ny * k;
    }
    h += `<path class="e${cls}" d="${d}" marker-end="url(#${mk})"/>`;
    labels += `<text class="lb${cls}" x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="central">${esc(lab)}</text>`;
  }
  const sp = P[M.start];
  h += `<path class="e" d="M${sp.x - R - 48} ${sp.y}L${sp.x - R} ${sp.y}" marker-end="url(#m)"/>` + labels;
  for (const s of Object.keys(P)) {
    let c = '';
    if (cur.has(s)) c = done ? (acc ? (M.finals.has(s) ? 'acc' : 'act') : 'rej') : 'act';
    h += `<g class="node ${c}" data-s="${esc(s)}" transform="translate(${P[s].x} ${P[s].y})"><circle r="${R}"/>` +
      (M.finals.has(s) ? `<circle class="in" r="${R - 5}"/>` : '') + `<text>${esc(s)}</text></g>`;
  }
  svg.innerHTML = h;
}

svg.addEventListener('pointerdown', e => {
  const g = e.target.closest('.node');
  if (!g) return;
  drag = g.dataset.s; svg.setPointerCapture(e.pointerId);
});
svg.addEventListener('pointermove', e => {
  if (!drag) return;
  const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
  const q = p.matrixTransform(svg.getScreenCTM().inverse());
  P[drag] = { x: Math.max(R, Math.min(W - R, q.x)), y: Math.max(R, Math.min(H - R, q.y)) };
  draw();
});
svg.addEventListener('pointerup', () => drag = null);

/* ---------- Kontrol ---------- */
function apply() {
  const r = parse($('def').value), e = $('err');
  if (r.errs) {
    e.textContent = r.errs.join('\n'); e.hidden = false;
    $('type').textContent = '–'; M = null; init(); return;
  }
  e.hidden = true; M = r.M; $('type').textContent = M.type;
  layout(); init();
}
let timer;
$('def').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(apply, 350); });
$('str').addEventListener('input', init);
$('bStart').onclick = init; $('bFwd').onclick = fwd; $('bBack').onclick = back; $('bRun').onclick = runAll;
$('preset').innerHTML = Object.keys(PRESETS).map(k => `<option>${k}</option>`).join('');
$('preset').onchange = () => {
  const p = PRESETS[$('preset').value];
  $('def').value = p.def; $('str').value = p.str; P = {}; apply();
};
$('preset').onchange();
