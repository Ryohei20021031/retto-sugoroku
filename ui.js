// 列島地価すごろく：画面と進行
{
const E = Engine, $ = id => document.getElementById(id), W8 = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const COL = ['#ff4d8d', '#2f6bff', '#ff8a00', '#8a3ffc'];
const KIND = {study:['学','#b9a3ff'],rail:['駅','#8fd0ff'],shop:['店','#ffb05c'],car:['車','#b9d3dd'],solo:['縁','#ff9dbf'],kids:['子','#ffe14d'],quiet:['静','#9be0b0']};
const KTXT = {study:'学び直しの街',rail:'大きな駅の街',shop:'店の多い街',car:'車社会の街',solo:'一人ぐらしの街',kids:'子どもの多い街',quiet:'静かな街'};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const man = x => { x = Math.round(x); const a = Math.abs(x), s = x < 0 ? '−' : ''; if (a < 10000) return s + a.toLocaleString() + '万円';
  const o = Math.floor(a / 10000), m = a % 10000; return s + o.toLocaleString() + '億' + (m && o < 100 ? m.toLocaleString() + '万' : '') + '円'; };
const sg = x => (x >= 0 ? '+' : '') + man(x);
const pc = x => `<span class="${x > .0005 ? 'up' : x < -.0005 ? 'dn' : ''}">${x >= 0 ? '+' : '−'}${Math.abs(x * 100).toFixed(1)}%</span>`;
const era = y => y < 1989 ? `昭和${y - 1925}年` : y < 2019 ? `平成${y === 1989 ? '元' : y - 1988}年` : `令和${y === 2019 ? '元' : y - 2018}年`;
const KEY = 'chika-sugoroku-1', OPT = 'chika-sugoroku-opt';
const store = {get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} }};
let TR = null, handlers = null, S = null, phase = 'title', real = true, speed = (store.get(OPT) || {}).speed ?? 1;           // 0ふつう 1はやい 2とばす

// ============ 地図 ============
const cv = $('map'), g = cv.getContext('2d'), KX = .8, KY = .8;
let W = 0, H = 0, dpr = 1, cam = {x:137.6, y:37.2, s:40}, tgt = null, wide = false, showY = 1983, toY = 1983, dirty = true, IMG = new Image(), BG = null, tok = {}, hop = null, hover = null;
const sx = x => (x - cam.x) * KX * cam.s + W / 2, sy = y => (cam.y - y) * KY * cam.s + H / 2;
function size() { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; dirty = true; if (phase === 'title') home(); }
const small = () => W <= 820;
const nearS = () => small() ? 270 : 330;
function free() {                                  // カードなどに隠れない範囲の中心
  const c = !$('card').hidden, t = small() ? 165 : 70;
  if (small()) return {x:W / 2, y:c ? t + Math.max(60, (H - $('card').offsetHeight - t)) / 2 : (t + H - 110) / 2};
  return {x:c ? (W - 440 + 190) / 2 : (W + (W > 1000 ? 190 : 0)) / 2, y:(t + H - 90) / 2};
}
function look(x, y, s, ms = 420) { const f = free(); s = s || nearS();
  const to = {x:x - (f.x - W / 2) / (KX * s), y:y + (f.y - H / 2) / (KY * s), s};
  if (!ms || calm) { cam = to; tgt = null; dirty = true; } else tgt = {a:{...cam}, b:to, t:performance.now(), ms}; }
function home() { const s = small() ? Math.min(W / 13, H / 13) : Math.min(H / 11, W / 21); cam = {x:small() ? 136.4 : 139.7, y:36.9, s}; if (small()) cam.y = 37 - (H / 2 - 260) / (KY * s); dirty = true; }
function nation() { const f = free(), s = Math.min((small() ? W : W - 200) / 15.5, (H - 190) / 13); look(136.3, 38, s, 600); }
const priceAt = (c, k, y) => { const a = Math.floor(y), f = y - a, v = c[k].v; const p = v[Math.max(0, Math.min(43, a - 1983))], q = v[Math.max(0, Math.min(43, a + 1 - 1983))]; return p + (q - p) * f; };
const SHADE = [['#c81e17','#8f120d','#ff7a66'],['#ff7348','#c04a26','#ffb59b'],['#fff7da','#cdbf8e','#ffffff'],['#86b6ff','#4a7ccb','#c4dcff'],['#2558d6','#163a94','#7fa4ff']];
const shade = r => r > .06 ? 0 : r > .004 ? 1 : r > -.004 ? 2 : r > -.05 ? 3 : 4;
function column(x, y, w, h, k, line) { const c = SHADE[k], d = w * .45;
  g.fillStyle = c[0]; g.fillRect(x - w / 2, y - h, w, h);
  if (w > 3) { g.fillStyle = c[1]; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2 + d, y - d * .6); g.lineTo(x + w / 2 + d, y - h - d * .6); g.lineTo(x + w / 2, y - h); g.fill();
    g.fillStyle = c[2]; g.beginPath(); g.moveTo(x - w / 2, y - h); g.lineTo(x - w / 2 + d, y - h - d * .6); g.lineTo(x + w / 2 + d, y - h - d * .6); g.lineTo(x + w / 2, y - h); g.fill();
    if (line) { g.strokeStyle = '#1c1b3a'; g.lineWidth = 1.2; g.strokeRect(x - w / 2, y - h, w, h); } } }
function flag(x, y, c, b) { g.fillStyle = '#1c1b3a'; g.fillRect(x - 1, y - 24, 2.5, 24); g.fillStyle = c; g.strokeStyle = '#1c1b3a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + 1, y - 24); g.lineTo(x + 15, y - 19); g.lineTo(x + 1, y - 13); g.closePath(); g.fill(); g.stroke();
  if (b) { g.fillStyle = c; g.fillRect(x - 4, y - 9, 9, 9); g.strokeRect(x - 4, y - 9, 9, 9); } }
function train(x, y, p, on, dir) {                 // コマ：家族がふえると窓の顔がふえる
  const n = 1 + E.family(p), w = 34 + Math.max(0, n - 2) * 11, h = 25, c = COL[p.i];
  g.save(); g.translate(x, y - 7); if (dir < 0) g.scale(-1, 1);
  g.fillStyle = 'rgba(28,27,58,.28)'; g.beginPath(); g.ellipse(0, 7, w * .6, 5, 0, 0, 7); g.fill();
  g.strokeStyle = '#1c1b3a'; g.lineWidth = 2.4;
  g.fillStyle = '#1c1b3a'; for (const q of [-.3, .3]) { g.beginPath(); g.arc(w * q, 3, 4.5, 0, 7); g.fill(); }
  g.fillStyle = c; g.beginPath(); g.roundRect(-w / 2, -h, w, h, [7, 12, 5, 5]); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.fillRect(-w / 2 + 1.5, -7, w - 3, 3.5);
  g.fillStyle = '#e9fbff'; g.beginPath(); g.roundRect(-w / 2 + 4, -h + 4, w - 8, 12, 3); g.fill(); g.lineWidth = 1.4; g.stroke();
  for (let i = 0; i < n; i++) { const fx = w / 2 - 11 - i * 11, kid = i > (p.spouse ? 1 : 0), r = kid ? 3.4 : 4.4;
    g.fillStyle = '#ffd7b0'; g.beginPath(); g.arc(fx, -h + 16 - r, r, 0, 7); g.fill(); g.fillStyle = ['#35241c', '#7a4a24', '#1c1b3a'][i % 3]; g.beginPath(); g.arc(fx, -h + 15 - r, r, Math.PI, 0); g.fill(); }
  g.fillStyle = '#ffd52e'; g.beginPath(); g.arc(w / 2 - 3, -9, 2.6, 0, 7); g.fill();
  g.restore();
  if (on) { const t = y - 46; g.fillStyle = '#e6332a'; g.strokeStyle = '#1c1b3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 8, t); g.lineTo(x + 8, t); g.lineTo(x, t + 10); g.closePath(); g.fill(); g.stroke(); }
}
function draw() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#22b8c8'; g.fillRect(0, 0, W, H);
  const s = cam.s, near = s > 130;
  // 海の波もよう
  g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; const st = s * (near ? .3 : 1.4), ox = ((-cam.x * KX * s) % st + st) % st, oy = ((cam.y * KY * s) % st + st) % st;
  g.beginPath(); for (let y = oy - st, r = 0; y < H + st; y += st / 2, r++) for (let x = ox - st + (r % 2) * st / 2; x < W + st; x += st) { g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 6, x + 12, y); g.quadraticCurveTo(x + 18, y - 6, x + 24, y); } g.stroke();
  g.imageSmoothingEnabled = !near; if (IMG.width) g.drawImage(IMG, sx(122), sy(46), 24 * KX * s, 22 * KY * s);
  // 路線
  const lines = f => { g.beginPath(); for (const e of EDGE) { if (e[2] !== f) continue; const p = e[3]; let any = false; for (let i = 0; i < p.length; i += 2) { const x = sx(p[i] / 1000), y = sy(p[i + 1] / 1000); if (x > -80 && x < W + 80 && y > -80 && y < H + 80) any = true; } if (!any) continue;
    for (let i = 0; i < p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](sx(p[i] / 1000), sy(p[i + 1] / 1000)); } };
  g.lineJoin = 'round'; const lw = near ? 7 : Math.max(1.6, s / 26);
  if (phase !== 'title' || near || real) { lines(0); g.strokeStyle = '#1c1b3a'; g.lineWidth = lw; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = lw * .55; g.setLineDash([lw * 1.7, lw * 1.7]); g.stroke();
    lines(1); g.strokeStyle = '#fff'; g.lineWidth = lw * .6; g.setLineDash([2, lw * 1.6]); g.lineCap = 'round'; g.stroke(); g.setLineDash([]); g.lineCap = 'butt'; }
  if (TR?.path) { g.beginPath(); for (let i = 1; i < TR.path.length; i++) { const q = E.poly(TR.path[i - 1], TR.path[i]) || E.poly(TR.path[i], TR.path[i - 1]); for (let j = 0; j < q.p.length; j += 2) g[j ? 'lineTo' : 'moveTo'](sx(q.p[j] / 1000), sy(q.p[j + 1] / 1000)); } g.strokeStyle = '#1c1b3a'; g.lineWidth = near ? 13 : 8; g.stroke(); g.strokeStyle = '#ff4d8d'; g.lineWidth = near ? 8 : 4.5; g.stroke(); }
  // 柱（1527市区町村＋盤の131都市）
  const hk = near ? 2.5 : Math.max(.95, s / 34), a = Math.max(0, Math.min(42, Math.floor(showY - 1983))), f = Math.min(1, showY - 1983 - a), pv = Math.max(0, a - 1 + (f > 0 ? 1 : 0)), L = [];
  const w0 = near ? 5 : Math.max(1.6, s / 26);
  for (let i = 0; i < BG.n; i++) { const x = sx(BG.x[i]), y = sy(BG.y[i]); if (x < -20 || x > W + 20 || y < 0 || y > H + 170) continue;
    const u = BG.v[i * 44 + a], v = u + (BG.v[i * 44 + a + 1] - u) * f, r = BG.v[i * 44 + pv + (f > 0 ? 1 : 1)] / BG.v[i * 44 + pv] - 1; L.push([y, x, Math.sqrt(v / 1e4) * hk, shade(showY <= 1983 ? 0 : f > 0 ? BG.v[i * 44 + a + 1] / u - 1 : v / BG.v[i * 44 + Math.max(0, a - 1)] - 1), w0, 0]); }
  if (near) for (const c of E.cities) { const x = sx(c.x), y = sy(c.y); if (x < -40 || x > W + 40 || y < -10 || y > H + 190) continue;
    const v = priceAt(c, 'c', showY), q = priceAt(c, 'c', showY - 1 + (f > 0 ? 1 - f : 0)); L.push([y - 10, x, Math.sqrt(v / 100) * hk, shade(showY <= 1983 ? 0 : f > 0 ? c.c.v[a + 1] / c.c.v[a] - 1 : v / q - 1), 13, c]); }
  L.sort((p, q) => p[0] - q[0]); for (const c of L) column(c[1], c[0], c[4], Math.max(1.5, c[2]), c[3], c[5]);
  if (phase === 'title' && !real) return;
  // 街のマス
  const seen = [], tx = (t, x, y, sz, col = '#1c1b3a') => { g.font = `900 ${sz}px "Zen Maru Gothic",sans-serif`; g.lineWidth = 4.5; g.strokeStyle = '#fff'; g.lineJoin = 'round'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y); };
  g.textAlign = 'center'; g.textBaseline = 'middle'; const lab = [], here = TR ? TR.node : S && S.players[S.turn] ? S.players[S.turn].node : null, nx = TR ? [TR.dest, ...TR.cand] : here ? E.next(here) : [];
  const own = {}; if (S) for (const p of S.players) for (const l of p.lots) (own[l.c] = own[l.c] || []).push([COL[p.i], l.b]);
  for (const c of E.cities) { const x = sx(c.x), y = sy(c.y); if (x < -60 || x > W + 60 || y < -40 || y > H + 60) continue;
    const r = near ? 13 : Math.max(3, s / 13); g.fillStyle = KIND[c.k][1]; g.strokeStyle = '#1c1b3a'; g.lineWidth = near ? 2.5 : 1.2; g.beginPath(); g.ellipse(x, y, r, r * .88, 0, 0, 7); g.fill(); g.stroke();
    if (near) { g.fillStyle = '#1c1b3a'; g.font = '400 14px "Dela Gothic One",sans-serif'; g.fillText(KIND[c.k][0], x, y + 1); }
    if (TR) { const hot = nx.includes(c.id); if (hot || TR.seen.has(c.id)) { g.strokeStyle = hot ? '#ff4d8d' : '#e6332a'; g.lineWidth = hot ? 5 : 4; g.beginPath(); g.ellipse(x, y, r + (hot ? 7 : 4), r * .88 + (hot ? 7 : 4), 0, 0, 7); g.stroke(); } if (hot && !near) lab.push([1, c, x, y + 20]); }
    (own[c.id] || []).forEach((o, i) => near ? flag(x + 14 + i * 13, y + 2, o[0], o[1]) : (g.fillStyle = o[0], g.fillRect(x + 3 + i * 5, y - 9, 5, 6)));
    if (near) lab.push([c.id === here ? 0 : nx.includes(c.id) ? 1 : 3 - c.town, c, x, y + 24]); }
  lab.sort((p, q) => p[0] - q[0]);
  for (const [, c, x, y] of lab) { const w = c.n.length * 8 + 4; if (seen.some(b => Math.abs(b[0] - x) < b[2] + w && Math.abs(b[1] - y) < 17)) continue; seen.push([x, y, w]); tx(c.n, x, y, 15); }
  // コマ
  if (TR) { for (const q of [...TR.riv, TR.me]) { const me = q === TR.me; train(sx(q.x) - (me ? 0 : 16), sy(q.y) - (me ? 8 : 14), {i:me ? q.i : q.color, spouse:false, kids:Array(me ? q.faces - 1 : 0)}, me, q.d || 1); } }
  if (S) { const order = S.players.map((p, i) => i).sort((a, b) => (a === S.turn) - (b === S.turn)); const cnt = {};
    for (const i of order) { const p = S.players[i], t = tok[i]; if (!t) continue; const on = i === S.turn && !S.over; const k = t.x.toFixed(2) + t.y.toFixed(2), n = cnt[k] = (cnt[k] || 0) + 1;
      const px = sx(t.x) - (on ? 0 : n * 13), py = sy(t.y) - 8 - (on ? 0 : n * 5) - (hop && on ? Math.abs(Math.sin(hop * Math.PI)) * 6 : 0);
      if (near) train(px, py, p, on, t.d || 1); else { g.fillStyle = COL[i]; g.strokeStyle = '#1c1b3a'; g.lineWidth = 2; g.beginPath(); g.arc(px, py - 4, on ? 9 : 6.5, 0, 7); g.fill(); g.stroke(); } } }
}
let EDGE = [], lastT = 0, titleY = 1983;
function frame(t) {
  const dt = Math.min(60, t - lastT); lastT = t;
  if (tgt) { const k = Math.min(1, (t - tgt.t) / tgt.ms), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2, q = (a, b) => a + (b - a) * e; const s = Math.exp(q(Math.log(tgt.a.s), Math.log(tgt.b.s))); cam = {x:q(tgt.a.x, tgt.b.x), y:q(tgt.a.y, tgt.b.y), s}; dirty = true; if (k >= 1) tgt = null; }
  if (phase === 'title' && real) { if (showY !== 2026) { showY = 2026; dirty = true; } }
  else if (phase === 'title' && BG && !calm) { titleY += dt / 620; if (titleY > 2030) titleY = 1983; showY = Math.min(2026, titleY); $('ty').textContent = Math.floor(showY) + '年'; dirty = true; }
  else if (phase !== 'title' && Math.abs(showY - toY) > .001) { showY = calm ? toY : Math.min(toY, showY + dt / 650); if (showY > toY) showY = toY; dirty = true; }
  if (dirty && BG) { dirty = false; draw(); }
  requestAnimationFrame(frame);
}
// 地図の操作
const ptr = new Map(); let moved = 0, pin = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; pin = 0; });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p || phase === 'title') return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 1) { cam.x -= dx / (KX * cam.s); cam.y += dy / (KY * cam.s); tgt = null; }
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pin); pin = d; } dirty = true; });
const up = e => { if (ptr.size === 1 && moved < 8 && e.type === 'pointerup' && phase !== 'title') tapCity(e.clientX, e.clientY); ptr.delete(e.pointerId); pin = 0; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
function zoomAt(x, y, k) { const s = Math.max(24, Math.min(900, cam.s * k)), wx = cam.x + (x - W / 2) / (KX * cam.s), wy = cam.y - (y - H / 2) / (KY * cam.s); cam = {s, x:wx - (x - W / 2) / (KX * s), y:wy + (y - H / 2) / (KY * s)}; tgt = null; dirty = true; }
cv.addEventListener('wheel', e => { e.preventDefault(); if (phase !== 'title') zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0016)); }, {passive:false});
function tapCity(x, y) { if (!$('card').hidden && !cardInfo) return; let b = null, d = 26; for (const c of E.cities) { const q = Math.hypot(sx(c.x) - x, sy(c.y) - y); if (q < d) { d = q; b = c; } } if (b) cityInfo(b); else if (cardInfo) shut(); }

// ============ ルーレット ============
const WC = ['#e6332a', '#ffd52e', '#22b8c8', '#ffffff', '#ff8fb8'];
let WN = 10, WL = 10;
function wheel(max) { WL = max; WN = max < 5 ? max * 3 : max; const st = 360 / WN; let h = '<g id="disc"><circle cx="100" cy="100" r="96" fill="#1c1b3a"/>';
  for (let i = 0; i < WN; i++) { const a = (i * st - 90 - st / 2) * Math.PI / 180, b = a + st * Math.PI / 180, m = (a + b) / 2, P = (t, r) => (100 + Math.cos(t) * r).toFixed(1) + ' ' + (100 + Math.sin(t) * r).toFixed(1);
    h += `<path d="M100 100L${P(a, 90)}A90 90 0 0 1 ${P(b, 90)}Z" fill="${WC[WN === 6 && i === 5 ? 2 : i % 5]}" stroke="#1c1b3a" stroke-width="3"/><text x="${(100 + Math.cos(m) * 66).toFixed(1)}" y="${(100 + Math.sin(m) * 66).toFixed(1)}" transform="rotate(${i * st} ${P(m, 66)})" text-anchor="middle" dominant-baseline="central" font-family="Dela Gothic One,sans-serif" font-size="29" fill="${i % 5 === 0 ? '#fff' : '#1c1b3a'}">${i % max + 1}</text>`; }
  h += '</g><circle cx="100" cy="100" r="24" fill="#fff" stroke="#1c1b3a" stroke-width="5"/><path d="M84 0H116L100 27Z" fill="#fff" stroke="#1c1b3a" stroke-width="5" stroke-linejoin="round"/>';
  $('wheel').innerHTML = h; }
wheel(10);
let ang = 0;
async function spin(n, ms) { const el = $('disc'), st = 360 / WN, k = n - 1 + WL * Math.floor(Math.random() * WN / WL), to = Math.ceil(ang / 360) * 360 + 360 * (ms > 900 ? 4 : 2) - k * st + (Math.random() - .5) * st * .6;
  if (calm || ms < 50) { ang = to; el.style.transition = ''; el.style.transform = `rotate(${ang}deg)`; return W8(ms ? 200 : 0); }
  $('wheel').classList.add('big'); el.style.transition = `transform ${ms}ms cubic-bezier(.12,.7,.2,1)`; ang = to; el.style.transform = `rotate(${ang}deg)`; await W8(ms + 320); $('wheel').classList.remove('big'); }

// ============ 表示 ============
function hud() {
  const y = S.year, p = E.cur() || S.players[0]; $('yr').textContent = y; $('era').textContent = `${era(y)}・${E.age()}歳`; $('news').textContent = E.NEWS[y];
  const med = k => { const a = E.cities.map(c => E.unit(c.id, k, y) / E.unit(c.id, k, y - 1) - 1).sort((a, b) => a - b); return a[a.length >> 1]; }, t = x => (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(1) + '%';
  $('idx').textContent = (y > 1983 ? `街の地価 商業地${t(med('c'))} 住宅地${t(med('r'))}・` : '') + `金利${E.at(E.RATE, y)}%`;
  $('who').innerHTML = S.players.map((q, i) => `<div class="pl${i === S.turn && !S.over ? ' on' : ''}" style="border-left-color:${COL[i]}"><b>${esc(q.name)}<i style="font-style:normal">${q.job ? E.JOBS[q.job].n : ''}</i></b><div class="num">${man(E.worth(q))}</div><span>土地${q.lots.length}・家族${1 + E.family(q)}人${q.car ? '・車' : ''}</span></div>`).join('');
  if (p.job) { $('dn').textContent = p.name + 'の番'; $('money').innerHTML = `現金 ${man(p.cash)}<br>借金 ${man(p.debt)}`; }
  dirty = true;
}
let tt; function toast(m, ms = 2200) { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), ms); }
let cardInfo = false;
function card({han, title, sub, color, body, foot, info, fit}) { cardInfo = !!info; $('card').classList.toggle('fit', !!fit); $('card').style.setProperty('--c', color || '#ffd52e'); $('han').textContent = han; $('ct').textContent = title; $('cs').textContent = sub || ''; $('body').innerHTML = body; $('foot').innerHTML = foot || ''; $('foot').hidden = !foot; $('card').hidden = false; $('dock').style.visibility = small() ? 'hidden' : ''; document.body.classList.add('open'); $('body').scrollTop = 0; }
function shut() { document.body.classList.remove('open'); $('card').hidden = true; cardInfo = false; $('dock').style.visibility = ''; }
const click = sel => new Promise(r => { const on = e => { const b = e.target.closest(sel); if (b && !b.disabled) { $('card').removeEventListener('click', on); r(b.dataset); } }; $('card').addEventListener('click', on); });
function spark(c, k) { const v = c[k].v.slice(0, S.year - 1983 + 1), n = v.length, hi = Math.max(...v), lo = Math.min(...v) * .85; if (n < 2) return '<small>値動きは来年から</small>';
  const X = i => 3 + i * 112 / Math.max(1, n - 1), Y = q => 52 - (q - lo) / Math.max(1, hi - lo) * 44, up = v[n - 1] >= v[n - 2], col = v[n - 1] === v[n - 2] ? '#1c1b3a' : up ? '#d6241c' : '#1f5bd8';
  const pts = v.map((q, i) => X(i).toFixed(1) + ',' + Y(q).toFixed(1)).join(' '); return `<svg viewBox="0 0 120 58" role="img" aria-label="1983年からの値動き"><polygon points="3,56 ${pts} ${X(n - 1)},56" fill="${col}" opacity=".15"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round"/><circle cx="${X(n - 1)}" cy="${Y(v[n - 1])}" r="4.5" fill="${col}"/></svg>`; }
function lotBox(c, k, btns) { const y = S.year, u = E.unit(c.id, k, y), o = E.owner(c.id, k);
  return `<div class="lot"><div class="h"><span>${E.KN[k]} ${E.AREA[k]}m²</span><span>${o ? `<span style="color:${COL[o.p.i]}">■</span> ${esc(o.p.name)}` : '売り出し中'}</span></div><div class="m"><div><div class="num">${man(E.price(c.id, k, y))}</div><small>${esc(c[k].a)}</small><small>1m²あたり${(u / 1e4).toLocaleString('ja-JP', {maximumFractionDigits:1})}万円${E.guess(c.id, k, y) ? '（推計）' : ''}${y > 1983 ? '　前年' + pc(u / E.unit(c.id, k, y - 1) - 1) : ''}</small></div><div>${spark(c, k)}</div></div>${btns ? `<div class="bt">${btns}</div>` : ''}</div>`; }
const cityHead = c => ({han:KIND[c.k][0], color:KIND[c.k][1], title:c.n, sub:`${KTXT[c.k]}・半径5kmに${(c.pop / 1e4).toFixed(1)}万人・店${c.shops.toLocaleString()}軒`});
function cityInfo(c) { const nx = E.next(c.id).map(i => E.city(i).n).join('、'); if (TR) S = {year:2026, players:[], turn:0}; const lots = lotBox(c, 'c') + lotBox(c, 'r'); if (TR) S = null; card({...cityHead(c), info:true, fit:true, body:lots + `<p class="fine">次のマス：${nx}</p>`, foot:'<button data-x="1">閉じる</button>'}); click('[data-x]').then(() => { if (cardInfo) shut(); }); }

// ============ 進行 ============
const cpuMs = () => [1, .42, 0][speed];
async function walk(p, to, ms) { const {p:pl} = E.poly(p.node, to), n = pl.length / 2; let L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot((pl[i * 2] - pl[i * 2 - 2]) * KX, pl[i * 2 + 1] - pl[i * 2 - 1]));
  const T = tok[p.i], c = E.city(to); if (ms > 20 && !calm) { const t0 = performance.now(); if (pl[n * 2 - 2] !== pl[0]) T.d = Math.sign(pl[n * 2 - 2] - pl[0]);
    await new Promise(res => { const st = t => { const k = Math.max(0, Math.min(1, (t - t0) / ms)), q = k * L[n - 1]; let i = 1; while (i < n - 1 && L[i] < q) i++; const f = (q - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); T.x = (pl[i * 2 - 2] + (pl[i * 2] - pl[i * 2 - 2]) * f) / 1000; T.y = (pl[i * 2 - 1] + (pl[i * 2 + 1] - pl[i * 2 - 1]) * f) / 1000; hop = (k * 2) % 1;
      if (!wide) { const fr = free(); cam.x += (T.x - (fr.x - W / 2) / (KX * cam.s) - cam.x) * .16; cam.y += (T.y + (fr.y - H / 2) / (KY * cam.s) - cam.y) * .16; } dirty = true; k < 1 ? requestAnimationFrame(st) : res(); }; requestAnimationFrame(st); }); }
  p.node = to; T.x = c.x; T.y = c.y; hop = null; dirty = true; }
const VIA = {tokyo:{omiya:'東北・信州へ北上', funabashi:'房総から常磐線'}, omiya:{oyama:'東北本線をまっすぐ', kumagaya:'高崎・信州のほうへ'}, takasaki:{karuizawa:'軽井沢から長野', yuzawa:'トンネルをぬけて越後'}, koriyama:{fukushima:'仙台・青森へ', aizu:'会津から新潟へ近道'}, sendai:{ichinoseki:'青森・北海道へ', yamagata:'山形から日本海へ近道'}, aomori:{hirosaki:'秋田のほうへ南下', hakodate:'北海道をぐるり一周'}, iwamizawa:{asahikawa:'オホーツク海まわり', furano:'富良野から帯広へ近道'}, tsuruga:{maizuru:'山陰の長い旅', nagahama:'岐阜・名古屋へ近道'}, yonago:{matsue:'出雲・萩のほうへ', niimi:'山をこえて倉敷へ近道'}, shimonoseki:{kokura:'九州をめぐる', yamaguchi:'山陽へ折り返す'}, hakata:{saga:'長崎・島原まわり', kurume:'熊本へまっすぐ'}, kagoshima:{amami:'船と空路で沖縄へ', miyakonojo:'宮崎へまっすぐ'}, beppu:{yawatahama:'船で四国へ', shunan:'船で山陽へ'}, yawatahama:{matsuyama:'瀬戸内海ぞい', uwajima:'四万十・高知まわり'}, osaka:{kyoto:'京都から岐阜へ', nara:'奈良・伊賀・四日市へ'}, nagoya:{toyohashi:'東海道で東京へ', tajimi:'中央線で東京へ'}};
async function branch(p, opts, left) { look(...ll(p.node), null, 300);
  card({han:'岐', title:'どっちへ進む？', sub:`${E.city(p.node).n}・残り${left}マス`, fit:true, body:'<div class="ch" style="margin:0">' + opts.map(o => `<button data-to="${o}">${E.city(o).n}方面<small>${VIA[p.node]?.[o] || ''}</small></button>`).join('') + '</div>'});
  const d = await click('[data-to]'); shut(); return d.to; }
const ll = id => { const c = E.city(id); return [c.x, c.y]; };
const statement = r => r.items.map(i => `<span>${i[0]} <b class="${i[1] < 0 ? 'dn' : ''}">${sg(i[1])}</b></span>`).join('');
let waitGo = null; $('go').onclick = $('wheel').onclick = () => { if (handlers) return handlers.go(); if (waitGo && !$('go').disabled) { const f = waitGo; waitGo = null; f(); } };
let run = 0;
async function loop() { const me = ++run;
  while (!S.over && me === run) { store.set(KEY, S); const p = E.cur(); p.cpu ? await cpuTurn(p) : await myTurn(p); if (me !== run) return;
    if (E.endTurn()) { toY = S.year; hud(); if (!S.over) { const all = S.players.every(q => q.cpu) || speed < 2; await W8(speed === 2 ? 250 : 750); } } }
  if (me !== run) return; store.set(KEY, null); hud(); await W8(900); finish(); }
async function myTurn(p) {
  const r = E.settle(p); hud(); $('go').disabled = false; $('go').textContent = '回す'; $('bHave').disabled = false; if (!wide) look(...ll(p.node));
  $('money').innerHTML += `<div id="flow">${r.items.map(i => `<span>${i[0]} <b class="${i[1] < 0 ? 'dn' : 'up'}">${sg(i[1]).replace('円', '')}</b></span>`).join('')}</div>`;
  if (r.notes.length) toast(r.notes.join('。'), 4500);
  await new Promise(f => waitGo = f); if (cardInfo) shut(); $('go').disabled = true; $('bHave').disabled = true; $('go').textContent = '…';
  let n = 1 + Math.floor(E.rnd() * 10); await spin(n, 1700);
  if (p.car) { const o = [n - 1, n, n + 1].filter(x => x >= 1);
    card({han:'車', color:'#b9d3dd', title:`出た目は${n}`, sub:'車があるので1マス動かせる', fit:true, body:'<div class="ch" style="margin:0">' + o.map(x => `<button data-n="${x}" class="${x === n ? 'main' : ''}">${x}マス進む<small>${dests(p.node, x)}</small></button>`).join('') + '</div>'}); n = +(await click('[data-n]')).n; shut(); }
  if (wide) { wide = false; $('bZoom').textContent = '全国を見る'; look(...ll(p.node)); await W8(420); }
  for (let i = n; i > 0; i--) { $('go').textContent = `あと${i}`; const o = E.next(p.node); await walk(p, o.length > 1 ? await branch(p, o, i) : o[0], 330); if (p.node === 'tokyo') toast(`東京へ帰ってきた！ ボーナス ${man(E.pass(p))}`, 3000); }
  $('go').textContent = '到着'; await landing(p); hud(); }
function dests(id, n) { let s = new Set([id]); while (n--) { const t = new Set(); s.forEach(i => E.next(i).forEach(j => t.add(j))); s = t; } const a = [...s].map(i => E.city(i).n); return a.slice(0, 4).join('、') + (a.length > 4 ? ' ほか' : '') + 'に止まる'; }
async function landing(p) {
  const c = E.city(p.node), ev = E.arrive(p); let picked = ev.choices.length ? null : '', msg = '';
  const show = () => { hud(); const done = picked !== null; let h = '';
    for (const f of ev.fees) h += `<div class="fee"><span style="color:${COL[f.who]}">■</span> ここの${E.KN[f.k]}は${esc(S.players[f.who].name)}のもの。使用料 <b>${man(f.fee)}</b> をはらった</div>`;
    h += `<div class="ev"><h3>${ev.title}</h3><p>${ev.text}</p>${ev.amt ? `<div class="amt ${ev.amt > 0 ? 'up' : 'dn'}">${sg(ev.amt)}</div>` : ''}`;
    if (!done) h += '<div class="ch">' + ev.choices.map((x, i) => `<button data-c="${i}" class="${i || x.id.startsWith('job') ? '' : 'main'}" ${x.cost > p.cash ? 'disabled' : ''}>${x.l}<small>${x.cost > p.cash ? `${man(x.cost)}必要。お金がたりない` : x.d}</small></button>`).join('') + '</div>'; else if (msg) h += `<div class="done">${msg}</div>`;
    h += '</div>'; if (ev.notes.length) h += `<div class="fee">${ev.notes.join('。')}</div>`;
    if (!ev.moved) h += '<h3 style="font:400 17px/1.3 var(--d)">この街の土地</h3>' + ['r', 'c'].map(k => { const o = E.owner(c.id, k), cost = E.price(c.id, k, S.year); let b = '';
      if (o && o.p === p) b = mine(p, o.l, true); else if (!o) { const no = E.canLoan(p, c.id, k), ln = E.loanOf(p, cost);
        b = `<button data-b="${k}1" ${no ? 'disabled' : ''} class="${no ? '' : 'main'}">ローンで買う<br><small>${no || '頭金' + man(cost - ln)}</small></button><button data-b="${k}0" ${p.cash < cost ? 'disabled' : ''}>現金で買う<br><small>${p.cash < cost ? '現金がたりない' : '家賃 年' + man(E.lotRent({c:c.id, k, b:0}))}</small></button>`; }
      return lotBox(c, k, b); }).join('') + `<p class="fine">現金 ${man(p.cash)}・借金 ${man(p.debt)}・金利${E.rateOf(p)}%${E.loose() ? '・銀行がいまだけ太っ腹（頭金1割）' : '・頭金2割'}</p>`;
    card({...cityHead(c), body:h, foot:`<button data-end="1" class="main" ${done ? '' : 'disabled'}>${done ? 'この年をおえる' : '上の選択をえらぶ'}</button>`}); };
  show(); if (ev.moved) { const m = E.city(ev.moved); tok[p.i].x = m.x; tok[p.i].y = m.y; } look(c.x, c.y);
  for (;;) { const d = await click('button'); const top = $('body').scrollTop;
    if (d.end) break;
    if (d.c) { const x = ev.choices[+d.c]; msg = E.choose(p, x.id, x.cost) || ''; picked = x.id; }
    if (d.b) { const k = d.b[0]; E.buy(p, c.id, k, d.b[1] === '1'); toast(`${c.n}の${E.KN[k]}を買った！`); }
    act(p, d); show(); $('body').scrollTop = top; }
  shut(); if (ev.moved) { look(...ll(p.node)); await W8(450); } }
const mine = (p, l) => { const i = p.lots.indexOf(l), v = E.lotVal(l) + (l.b || 0), B = E.BUILD[l.k];
  return `<button data-sell="${i}">売る<br><small>手取り${man(v * .97)}</small></button>` + (l.b ? '' : `<button data-bld="${i}" ${p.cash < B.cost ? 'disabled' : ''}>${B.n}を建てる<br><small>${man(B.cost)}・家賃+${man(B.cost * E.buildYield(l.c))}</small></button>`); };
function act(p, d) { if (d.sell) { const l = p.lots[+d.sell], g = E.lotVal(l) - l.p; E.sell(p, l); toast(`${E.city(l.c).n}の${E.KN[l.k]}を売った。買値から${sg(g)}`, 3200); } if (d.bld) { E.build(p, p.lots[+d.bld]); toast('建てた！ 家賃がふえる'); } if (d.pay) toast(`${man(E.repay(p, d.pay === 'all' ? 1e12 : +d.pay))}返した`); }
async function assets() { const p = E.cur(); if (!p || p.cpu) return; cardInfo = false;
  const show = () => { hud(); const L = p.lots.slice().sort((a, b) => E.lotVal(b) - E.lotVal(a));
    card({han:'財', color:COL[p.i], title:p.name + 'の持ちもの', sub:`${E.JOBS[p.job].n}・年収${man(E.gross(p))}・家族${1 + E.family(p)}人`, body:`<dl><dt>現金</dt><dd>${man(p.cash)}</dd><dt>土地と建物</dt><dd>${man(E.land(p) + E.bld(p))}</dd><dt>借金（金利${E.rateOf(p)}%）</dt><dd>${man(-p.debt)}</dd><dt>純資産</dt><dd>${man(E.worth(p))}</dd><dt>家賃（年）</dt><dd>${man(E.rents(p))}</dd></dl>` +
      (p.debt ? `<div class="bt" style="padding:0"><button data-pay="100" ${p.cash < 1 ? 'disabled' : ''}>100万円返す</button><button data-pay="all" ${p.cash < 1 ? 'disabled' : ''}>返せるだけ返す</button></div>` : '') +
      (L.length ? L.map(l => { const c = E.city(l.c), v = E.lotVal(l); return `<div class="lot"><div class="h"><span>${c.n}・${E.KN[l.k]}${l.b ? '・' + E.BUILD[l.k].n : ''}</span><span>${pc(v / l.p - 1)}</span></div><div class="m"><div><div class="num">${man(v)}</div><small>${l.y}年に${man(l.p)}で購入</small><small>家賃 年${man(E.lotRent(l))}</small></div><div>${spark(c, l.k)}</div></div><div class="bt">${mine(p, l)}</div></div>`; }).join('') : '<p>まだ土地がありません。止まった街で買えます。</p>'), foot:'<button data-end="1" class="main">閉じる</button>'}); };
  show(); for (;;) { const d = await click('button'); const t = $('body').scrollTop; if (d.end) break; act(p, d); show(); $('body').scrollTop = t; } shut(); hud(); }
async function cpuTurn(p) { const k = cpuMs(); const r = E.settle(p); $('go').disabled = true; $('bHave').disabled = true; $('go').textContent = 'CPU'; hud(); if (k && !wide) { look(...ll(p.node), null, 380 * k + 60); await W8(420 * k); }
  const n = 1 + Math.floor(E.rnd() * 10); if (k) await spin(n, 800 * k); for (let i = n; i > 0; i--) { const o = E.next(p.node); await walk(p, o[Math.floor(E.rnd() * o.length)], 190 * k); if (p.node === 'tokyo') E.pass(p); }
  const c = E.city(p.node), ev = E.arrive(p), ch = E.cpuChoice(p, ev); if (ch) E.choose(p, ch.id, ch.cost); if (ev.moved) { const m = E.city(p.node); tok[p.i].x = m.x; tok[p.i].y = m.y; }
  const did = E.cpuTrade(p), W0 = {buy:'を買った', sell:'を売った', build:'に建物を建てた'}; hud();
  const what = [ch && {marry:'結婚した', kid:'子どもが生まれた', car:'車を買った', study:'学び直した'}[ch.id] || (ch && ch.id.startsWith('job:') ? E.JOBS[p.job].n + 'に転職' : ''), ...did.slice(0, 2).map(d => `${E.city(d.c).n}の${E.KN[d.k]}${W0[d.t]}`)].filter(Boolean);
  toast(`${p.name}：${c.n}に到着${what.length ? '。' + what.join('、') : ''}`, k ? 2200 : 3000); if (k) await W8(950 * k + 100); else await W8(30); }
async function jobs() { for (const p of S.players) if (!p.job) { const o = Object.keys(E.JOBS); if (p.cpu) { p.job = E.pick(o); continue; } S.turn = p.i; const x = []; for (let i = 0; i < 3; i++) x.push(o.splice(Math.floor(E.rnd() * o.length), 1)[0]);
  look(...ll('tokyo')); $('dock').hidden = true; card({han:'職', fit:true, color:COL[p.i], title:`${p.name}の就職`, sub:`${S.y0}年春、東京。3社から内定が出た`, body:'<div class="ch" style="margin:0">' + x.map(j => `<button data-j="${j}">${E.JOBS[j].n}<small>${E.JOBS[j].d}</small></button>`).join('') + '</div><p class="fine">1年に1回ルーレットを回し、止まった街で土地が買えます。値段はその街のその年の公示地価。いつ売るかが勝負です。</p>'}); p.job = (await click('[data-j]')).j; shut(); }
  S.turn = 0; $('dock').hidden = false; }
function place() { tok = {}; S.players.forEach(p => { const c = E.city(p.node); tok[p.i] = {x:c.x, y:c.y, d:1}; }); }
function board() { phase = 'play'; $('title').hidden = $('end').hidden = true; for (const i of ['top', 'who', 'dock']) $(i).hidden = false; place(); showY = toY = S.year; wide = false; $('bZoom').textContent = '全国を見る'; look(...ll((E.cur() || S.players[0]).node), null, 0); hud(); }

// ============ 結果 ============
const RANKT = w => w >= 100000 ? '列島の大地主' : w >= 50000 ? '億ションの主' : w >= 25000 ? '駅前の名士' : w >= 10000 ? '悠々自適' : w >= 4000 ? '堅実な一国一城' : w >= 1000 ? 'つつましく元気' : '身軽がいちばん';
function finish() { phase = 'end'; shut(); $('end').hidden = false; $('end').scrollTop = 0; const R = S.players.slice().sort((a, b) => E.score(b) - E.score(a)), win = R[0];
  $('eh').textContent = `${S.y1}年、優勝は${win.name}`;
  $('rank').innerHTML = R.map((p, i) => `<div class="rk"><div class="num" style="color:${COL[p.i]}">${i + 1}</div><div><b>${esc(p.name)}</b> ${RANKT(E.score(p))}<small>現金${man(p.cash)}・土地建物${man(E.land(p) + E.bld(p))}・借金${man(p.debt)}・家族${E.family(p)}人ぶん+${man(E.family(p) * 1000)}</small></div><div class="num v">${man(E.score(p))}</div></div>`).join('') + '<p style="font-size:14px;margin-top:8px">家族は本来プライスレスですが、ゲームなので一人1,000万円に換算しました。</p>';
  chart(); const D = []; S.players.forEach(p => { p.deals.forEach(d => D.push({...d, p, g:d.p1 - d.p0})); p.lots.forEach(l => D.push({c:l.c, k:l.k, y0:l.y, p0:l.p, y1:S.year, p1:E.lotVal(l), p, g:E.lotVal(l) - l.p, hold:true})); }); D.sort((a, b) => b.g - a.g);
  const say = d => `<p><b>${esc(d.p.name)}</b>：${d.y0}年に${E.city(d.c).n}の${E.KN[d.k]}を${man(d.p0)}で買い、${d.hold ? `${d.y1}年も所有` : `${d.y1}年に売却`}。<br><span class="num ${d.g >= 0 ? 'up' : 'dn'}" style="font-size:24px">${sg(d.g)}</span></p>`;
  $('best').innerHTML = D.length ? say(D[0]) + (D.length > 1 && D[D.length - 1].g < 0 ? '<p style="font-weight:900">いちばん痛かったのは</p>' + say(D[D.length - 1]) : '') : '<p>だれも土地を買わなかった。</p>';
  const me = R.find(p => !p.cpu) || win; let b = null; for (const [id, y] of me.visits) for (const k of ['c', 'r']) for (let z = y + 1; z <= S.y1; z++) { const q = E.price(id, k, z) / E.price(id, k, y); if (!b || q > b.q) b = {q, id, k, y, z}; }
  $('ifs').innerHTML = b ? `<p>${esc(me.name)}が止まった街でいちばん化けたのは、${b.y}年の<b>${E.city(b.id).n}・${E.KN[b.k]}</b>。${b.z}年まで持っていれば</p><p class="num up" style="font-size:34px;line-height:1.1">${b.q.toFixed(1)}倍</p><p>${man(E.price(b.id, b.k, b.y))}が${man(E.price(b.id, b.k, b.z))}になっていた。</p>` : ''; }
function chart() { const el = $('cv'), w = el.clientWidth || 800, h = el.clientHeight || 300, A = S.players.map(p => p.hist), n = A[0].length, all = A.flat(), hi = Math.max(1000, ...all) * 1.05, lo = Math.min(0, ...all) * 1.1, X = i => 70 + i * (w - 150) / Math.max(1, n - 1), Y = v => 10 + (hi - v) / (hi - lo) * (h - 40);
  const step = [500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1e6].find(s => hi / s < 5) || 2e6; let s = '';
  for (let v = 0; v < hi; v += step) s += `<line x1="70" x2="${w - 80}" y1="${Y(v)}" y2="${Y(v)}" stroke="#d3e2e8"/><text x="64" y="${Y(v) + 5}" text-anchor="end" font-size="13" font-weight="700">${v ? man(v).replace('円', '') : 0}</text>`;
  for (let i = 0; i < n; i++) { const y = S.y0 + i + 1; if (y % (n > 25 ? 10 : 5) === 0) s += `<text x="${X(i)}" y="${h - 6}" text-anchor="middle" font-size="13" font-weight="700">${y}</text>`; }
  const ends = A.map((a, i) => ({i, y:Y(a[n - 1])})).sort((a, b) => a.y - b.y); ends.forEach((e, j) => { if (j) e.y = Math.max(e.y, ends[j - 1].y + 17); });
  A.forEach((a, i) => s += `<polyline points="${a.map((v, j) => X(j).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}" fill="none" stroke="${COL[i]}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`);
  ends.forEach(e => s += `<text x="${w - 72}" y="${e.y + 5}" font-size="14" font-weight="900" fill="${COL[e.i]}">${esc(S.players[e.i].name.slice(0, 5))}</text>`); el.setAttribute('viewBox', `0 0 ${w} ${h}`); el.innerHTML = s; }

// ============ 遊び方・起動 ============
function rules() { if (!$('card').hidden && !cardInfo) return; card({han:'？', title:'遊び方', sub:'1ターンが1年', info:true, body:`<ul><li>ルーレットの数だけ進み、止まった街でできごとと土地に出会う。</li><li>土地はローンでも買える。家賃が毎年入り、ほかの人が止まると使用料ももらえる。</li><li>「持ちもの」から、自分の番ならいつでも売れる（手数料3％）。建物を建てると家賃がふえ、人の多い街ほど有利。</li><li>柱の高さが商業地の値段。赤は前の年より上がった街、青は下がった街。</li><li>最後の年に、現金＋土地＋建物−借金＋家族1人1,000万円で順位が決まる。</li></ul>
<div><b>CPUの速さ</b><div class="bt" style="padding:6px 0 0">${['ふつう', 'はやい', 'とばす'].map((t, i) => `<button data-sp="${i}" class="${i === speed ? 'main' : ''}">${t}</button>`).join('')}</div></div>
<button data-quit="1">タイトルにもどる（続きから再開できます）</button>
<p class="fine"><b>本物のデータ</b><br>地価：公示地価1983〜2026年。各街の実在する標準地で、選定前の年は同じ街・県の変動率でさかのぼった推計（「推計」と表示）。<br>街の性格：令和2年国勢調査の1kmメッシュ、駅別乗降客数、トクバイ掲載店舗の半径5km集計。年代が変わっても最近の値のまま。<br>金利：日本銀行の長期プライムレート（各年7月1日時点）。給与：国税庁「民間給与実態統計調査」をもとにした概数で、2026年は2025年と同じ。</p><p class="fine"><b>ゲーム用に決めた数字</b><br>生活費、職業の差、家賃、審査、できごとの金額。税金はありません。実際の不動産の価値や投資の判断には使えません。</p>`, foot:'<button data-x="1" class="main">閉じる</button>'});
  click('[data-x],[data-sp],[data-quit]').then(d => { if (d.sp) { speed = +d.sp; store.set(OPT, {speed}); cardInfo = true; rules(); } else if (d.quit) { run++; location.reload(); } else if (cardInfo) shut(); }); }
$('bRule').onclick = () => handlers ? handlers.rule() : rules(); $('bHave').onclick = () => { if (handlers) { if ($('card').hidden || cardInfo) handlers.have(); return; } if ($('card').hidden || cardInfo) assets(); };
$('bZoom').onclick = () => { wide = !wide; $('bZoom').textContent = wide ? '近くを見る' : '全国を見る'; wide ? nation() : look(...ll(TR ? TR.node : (E.cur() || S.players[0]).node), null, 600); };
$('again').onclick = () => location.reload(); $('look').onclick = () => { $('end').hidden = true; $('dock').hidden = true; wide = true; $('bZoom').textContent = '近くを見る'; nation(); toast('街をタップすると43年の値動きが見られます', 4000); };
const defs = [['あなた', ''], ['バブ夫', 'bull'], ['堅子', 'safe'], ['逆太郎', 'contra']];
$('prows').innerHTML = defs.map((d, i) => `<div class="prow"><i style="background:${COL[i]}"></i><input id="pn${i}" maxlength="8" value="${d[0]}" aria-label="${i + 1}人目の名前"><select id="pt${i}" aria-label="${i + 1}人目の種類">${[['', '人'], ['bull', '強気CPU'], ['safe', '堅実CPU'], ['contra', '逆張CPU'], ['-', 'なし']].slice(0, i ? 5 : 4).map(o => `<option value="${o[0]}" ${o[0] === d[1] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select></div>`).join('');
const mode = () => { real = $('mr').checked; $('fReal').hidden = !real; $('fHome').hidden = real; $('ty').textContent = real ? '実在のスーパーへ' : '1983年'; $('lead').textContent = real ? 'ルーレットで決まった街へ、本当に行く。着いたスーパーでお題をこなす、日本列島まるごとの人生ゲーム。' : '1983年、22歳。本物の公示地価の波に乗って、65歳の2026年まで生きぬく。'; titleY = 1983; dirty = true; resumes(); };
$('mr').onchange = $('mh').onchange = mode;
$('setup').onsubmit = async e => { e.preventDefault(); if (real) { S = null; return Trip.start({name:$('tn').value.trim() || 'わが家', mem:+$('tm').value, color:+document.querySelector('[name=tc]:checked').value, home:$('th').value, max:+$('tp').value, course:+document.querySelector('[name=co]:checked').value}); } const [a, b] = document.querySelector('[name=md]:checked').value.split('-').map(Number), pl = defs.map((d, i) => ({name:$('pn' + i).value.trim() || d[0], cpu:$('pt' + i).value})).filter(p => p.cpu !== '-'); S = E.start({y0:a, y1:b, players:pl}); board(); await jobs(); hud(); loop(); };
$('resume').onclick = () => { if (real) return Trip.open(Trip.saved()); S = E.load(store.get(KEY)); board(); loop(); };
function resumes() { const b = $('resume'); b.hidden = true; if (!BG) return; if (real) { const t = Trip.saved(); if (t) { b.hidden = false; b.textContent = `旅のつづき（${t.name}・${E.city(t.node).n}・${t.pt}点）`; } } else { const sv = store.get(KEY); if (sv && sv.v === 1 && !sv.over && sv.players.every(p => p.job)) { b.hidden = false; b.textContent = `続きから（${sv.year}年、${sv.players.map(p => p.name).join('・')}）`; } }
  $('start').textContent = real ? b.hidden ? '旅に出る' : '新しい旅に出る' : 'はじめる'; }
$('loc').onclick = async () => { $('loc').textContent = 'さがしています…'; const h = await Trip.here(); $('loc').textContent = '現在地から'; if (h) { $('th').value = h[1]; $('locm').textContent = `いちばん近い街は${E.city(h[1]).n}（約${Math.round(h[0])}km）`; } else $('locm').textContent = '現在地を使えませんでした。街をえらんでください'; };
function fit(ids) { const P = ids.map(i => E.city(i)), a = Math.min(...P.map(c => c.x)), b = Math.max(...P.map(c => c.x)), c0 = Math.min(...P.map(c => c.y)), d = Math.max(...P.map(c => c.y)); setTimeout(() => { const o = !$('card').hidden, fw = small() ? W - 90 : o ? W - 520 : W - 260, fh = small() ? (o ? Math.max(90, H - $('card').offsetHeight - 250) : H - 360) : H - 300; look((a + b) / 2, (c0 + d) / 2, Math.max(26, Math.min(nearS(), fw / ((b - a) * KX + .01), fh / ((d - c0) * KY + .01)))); }, 0); }
self.GameUI = {$, esc, card, shut, click, toast, look, ll, spin, wheel, fit, COL, KIND, KTXT, wait:W8, redraw() { dirty = true; }, get info() { return cardInfo; }, set trip(t) { TR = t; }, get wide() { return wide; }, set wide(v) { wide = v; $('bZoom').textContent = v ? '近くを見る' : '全国を見る'; },
  enter(p, h) { phase = p; handlers = h; $('title').hidden = $('end').hidden = true; for (const i of ['top', 'who', 'dock']) $(i).hidden = false; showY = toY = 2026; } };
addEventListener('resize', () => { size(); if (phase === 'end') chart(); });
self.claude?.hot?.snapshot?.(() => S && phase !== 'title' ? {s:store.get(KEY)} : {});
(async () => { size(); requestAnimationFrame(frame); try { const [D, ST] = await Promise.all(['data.json', 'stores.json'].map(async f => { const r = await fetch(f); if (!r.ok) throw Error(r.status); return r.json(); })); E.init(D); EDGE = D.edges; Trip.init(D, ST);
    const raw = Uint8Array.from(atob(D.bg.v), c => c.charCodeAt(0)), n = raw.length / 44; BG = {n, x:new Float32Array(n), y:new Float32Array(n), v:Float32Array.from(raw, q => 10 ** (q / 48 + 2.5))}; for (let i = 0; i < n; i++) { BG.x[i] = D.bg.xy[i * 2] / 1000; BG.y[i] = D.bg.xy[i * 2 + 1] / 1000; }
    IMG.onload = () => dirty = true; IMG.src = 'map.png'; dirty = true; $('start').disabled = false;
    $('th').innerHTML = Trip.PREF.map((p, i) => `<optgroup label="${p}">${E.cities.filter(c => c.p === i + 1).map(c => `<option value="${c.id}">${c.n}</option>`).join('')}</optgroup>`).join(''); $('th').value = 'tokyo'; mode();
    if (location.hash === '#trip' && Trip.saved()) Trip.open(Trip.saved()); }
  catch (e) { console.error(e); $('start').textContent = '読みこみに失敗。再読み込みしてください'; } document.fonts?.ready.then(() => dirty = true); })();
// アプリとしてインストール（GitHub Pages などに置いたとき）
let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('inst').hidden = false; }); $('inst').onclick = async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; $('inst').hidden = true; };
if ('serviceWorker' in navigator && !self.claude && /^(https:$|http:$)/.test(location.protocol) && !/claude/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
