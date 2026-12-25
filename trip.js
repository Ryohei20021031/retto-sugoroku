// リアル旅モード：ルーレットで決まった街の、実在のスーパーまで本当に行く
{
const U = GameUI, E = Engine, {$, esc, card, shut, click, toast, look, ll} = U, KEY = 'retto-real-1';
const PREF = '北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県'.split(' ');
const COURSE = [['庶民コース', '1店 1,000円くらい'], ['小金持ちコース', '1店 5,000円くらい'], ['大富豪コース', '1店 30,000円くらい。おとな向け']];
const PACE = {3:'日帰り', 6:'週末', 10:'本気の全国旅'};
let ST = {}, T = null, NB = {}, tok = null;
const pick = (a, n) => { a = a.slice(); const o = []; while (a.length && o.length < n) o.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); return o; };
const yen = x => Math.round(x).toLocaleString() + '円', num = v => Math.max(0, Math.min(1e8, Math.round(+String(v).replace(/[^\d.]/g, '') || 0)));
const store = {get() { try { const t = JSON.parse(localStorage.getItem(KEY)); return t && t.v === 1 && NB[t.node] ? t : null; } catch { return null; } }, set() { try { localStorage.setItem(KEY, JSON.stringify(T)); return true; } catch { toast('この端末に保存できません。「きろく」のコードを控えてください', 5000); } }, del() { try { localStorage.removeItem(KEY); } catch {} }};
const km = (a, b) => { const r = Math.PI / 180, h = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); };
const ship = (a, b) => (E.poly(a, b) || E.poly(b, a)).ferry;
const legKm = (a, b) => { const p = (E.poly(a, b) || E.poly(b, a)).p; let s = 0; for (let i = 2; i < p.length; i += 2) s += km([p[i - 2] / 1e3, p[i - 1] / 1e3], [p[i] / 1e3, p[i + 1] / 1e3]); return s; };
function init(data, stores) { ST = stores; for (const c of E.cities) NB[c.id] = []; for (const [a, b] of data.edges) { NB[a].push(b); NB[b].push(a); } }
function reach(from, n) {                               // 最短でちょうど n マス先の街と、その道すじ
  const prev = {[from]:null}; let f = [from]; for (let i = 0; i < n; i++) { const g = []; for (const a of f) for (const b of pick(NB[a], 9)) if (!(b in prev)) { prev[b] = a; g.push(b); } if (!g.length) break; f = g; }
  return f.map(id => { const path = [id]; while (prev[path[0]]) path.unshift(prev[path[0]]); let d = 0; for (let i = 1; i < path.length; i++) d += legKm(path[i - 1], path[i]); return {id, path, km:Math.round(d)}; }); }
const chains = () => new Set(T.log.map(l => l.shop[0])), prefs = () => new Set([T.home, ...T.log.map(l => l.id)].map(i => E.city(i).p));
const total = k => T.log.reduce((a, l) => a + (l[k] || 0), 0);
const rankName = p => p >= 1500 ? '列島の生き字引' : p >= 900 ? 'スーパー大富豪' : p >= 500 ? '売り場の達人' : p >= 250 ? '旅する買いもの客' : p >= 100 ? '見習いバイヤー' : '旅のはじまり';
const mapUrl = (s, c) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${s[0]} ${s[1]} ${PREF[c.p - 1]} ${c.n}`);
const link = (s, c) => `<a class="btn" target="_blank" rel="noopener" href="${esc(mapUrl(s, c))}">地図アプリでさがす</a>`;

// ---- 地図の上の見た目
function view() { const c = E.city(T.node); U.trip = {me:{i:T.color, x:tok ? tok.x : c.x, y:tok ? tok.y : c.y, d:tok?.d || 1, faces:T.mem}, node:T.node, dest:T.go?.id, path:T.go?.path, seen:new Set([T.home, ...T.log.map(l => l.id)]), cand:T.cand?.map(x => x.id) || [], riv:(T.riv || []).map(r => ({...r, ...(({x, y}) => ({x, y}))(E.city(r.node))}))}; U.redraw(); }
function hud() {
  const n = T.log.length; $('yr').textContent = T.pt; $('era').textContent = 'ポイント'; $('news').textContent = rankName(T.pt); $('idx').textContent = `${n}店・${prefs().size}都道府県・${total('km').toLocaleString()}km・${chains().size}チェーン`;
  const me = [{name:T.name, color:T.color, pt:T.pt, n, km:total('km')}, ...(T.riv || [])].map((r, i) => ({...r, me:!i})).sort((a, b) => b.pt - a.pt);
  $('who').innerHTML = me.slice(0, 4).map(r => `<div class="pl${r.me ? ' on' : ''}" style="border-left-color:${U.COL[r.color] || '#888'}"><b>${esc(r.name)}</b><div class="num">${r.pt}点</div><span>${r.n}店・${Math.round(r.km).toLocaleString()}km</span></div>`).join('');
  const c = E.city(T.node); $('dn').textContent = T.go ? `${E.city(T.go.id).n}へ移動中` : T.cand ? '行き先をえらぶ' : `いま ${c.n}`;
  $('money').innerHTML = T.go ? `${esc(T.go.shop[0])} ${esc(T.go.shop[1])}<br>あと${T.go.path.length - 1}マス・約${T.go.km}km` : `${COURSE[T.course][0]}・${PACE[T.max]}<br>使ったお金 ${yen(total('tr') + total('buy'))}`;
  $('go').textContent = T.go ? '行き先を見る' : T.cand ? 'えらぶ' : '回す'; $('go').disabled = false; view(); }
const save = () => { store.set(); hud(); };
let busy = false;
async function go() { if (busy || !$('card').hidden && !U.info) return; busy = true; try { if (U.info) shut(); if (T.go) await travel(); else { if (!T.cand) await roll(); await choose(); } } finally { busy = false; } }
async function roll() {
  const fx = T.fx || {}; let n; $('go').disabled = true;
  if (fx.pick) { card({han:'福', title:'好きな出目をえらぶ', sub:'「ラッキー」の効果', fit:true, body:'<div class="grid5">' + Array.from({length:T.max}, (_, i) => `<button data-n="${i + 1}">${i + 1}</button>`).join('') + '</div>'}); n = +(await click('[data-n]')).n; shut(); }
  else { n = 1 + Math.floor(Math.random() * T.max); await U.spin(n, 1700); }
  n = Math.min(12, n + (fx.add || 0)); let r = reach(T.node, n); const fresh = r.filter(x => !T.log.some(l => l.id === x.id)); if (fresh.length >= 2) r = fresh;
  T.cand = pick(r, fx.cand || 3).sort((a, b) => a.km - b.km); T.n = n; save(); }
async function choose() {
  const fx = T.fx || {}, far = Math.max(...T.cand.map(c => c.km)); U.wide = true; U.fit(T.cand.map(c => c.id).concat(T.node));
  card({han:String(T.n), title:`${T.n}マス先の街`, sub:fx.far ? '辞令：いちばん遠い街へ' : 'どこへ行く？', body:'<div class="ch" style="margin:0">' + T.cand.map((x, i) => { const c = E.city(x.id), boat = x.path.some((q, j) => j && ship(x.path[j - 1], q)); return `<button data-i="${i}" ${fx.far && x.km < far ? 'disabled' : ''}>${c.n}<small>${PREF[c.p - 1]}・約${x.km}km・${U.KTXT[c.k]}${boat ? '・海をわたる' : ''}</small></button>`; }).join('') + '</div><p class="fine">距離は盤の線路にそった目安です。行く時間がない日は、画面を閉じても候補は残ります。</p>', foot:(T.re > 0 ? `<button data-re="1">引き直す×${T.re}</button>` : '') + '<button data-x="1">あとで</button>'});
  const d = await click('[data-i]:not(:disabled),[data-x],[data-re]'); if (d.x) { shut(); return; }
  if (d.re) { T.re--; const r = reach(T.node, T.n); T.cand = pick(r, fx.cand || 3).sort((a, b) => a.km - b.km); save(); return choose(); }
  const x = T.cand[+d.i], sh = ST[x.id], cs = chains(), nw = sh.map((s, i) => i).filter(i => !cs.has(sh[i][0])), top = nw.length ? nw.slice(0, 4) : sh.map((s, i) => i).slice(0, 4), si = pick(top, 1)[0];
  T.go = {...x, si, shop:sh[si], n:T.n, at:Date.now()}; T.cand = null; save(); shut(); await travel(); }
async function travel() {
  const g = T.go, c = E.city(g.id), sh = ST[g.id], fx = T.fx || {}; U.wide = true; U.fit(g.path);
  card({han:'行', color:U.KIND[c.k][1], title:c.n, sub:`${PREF[c.p - 1]}・約${g.km}km・${g.path.length - 1}マス`, body:`<div class="shop"><small>目的地のスーパー</small><h3>${esc(g.shop[0])}</h3><p>${esc(g.shop[1])}${g.shop[4] ? ' <b class="tag">ご当地</b>' : ''}</p>${link(g.shop, c)}</div>
    ${fx.slow ? `<div class="fee"><b>指令「各駅停車」</b> 特急・新幹線・飛行機・高速道路なしで着けたら +${fx.slow}点</div>` : ''}<p>${g.path.map(i => E.city(i).n).join(' → ')}</p>
    <p class="fine">店の情報は掲載時点のものです。閉店や休業もあるので、出発まえに営業時間を確認してください。閉まっていたら別の店に変えられます。お題は着いてからのお楽しみ。</p><button data-sw="1">別の店にする</button>`, foot:'<button data-x="1">地図にもどる</button><button data-ok="1" class="main">店に着いた！</button>'});
  const d = await click('[data-x],[data-ok],[data-sw]'); if (d.x) { shut(); return; }
  if (d.sw) { card({han:'店', color:U.KIND[c.k][1], title:'どの店にする？', sub:c.n + 'のまわり', body:'<div class="ch" style="margin:0">' + sh.map((s, i) => `<button data-i="${i}" class="${i === g.si ? 'main' : ''}">${esc(s[0])}<small>${esc(s[1])}${s[4] ? '・ご当地' : ''}</small></button>`).join('') + '</div>'}); const q = +(await click('[data-i]')).i; g.si = q; g.shop = sh[q]; save(); return travel(); }
  if (!g.q) { toast('現在地をたしかめています…', 6000); g.gps = await near(g, c); deal(g, c); save(); toast(g.gps ? '到着を確認！ +5点' : '自己申告で到着。位置は確認していません', 3200); }
  await quest(); }
const pos = () => new Promise(r => { if (!navigator.geolocation) return r(null); let t = setTimeout(() => r(null), 9000); navigator.geolocation.getCurrentPosition(p => { clearTimeout(t); r([p.coords.longitude, p.coords.latitude]); }, () => { clearTimeout(t); r(null); }, {enableHighAccuracy:true, timeout:8000, maximumAge:60000}); });
async function near(g, c) { const p = await pos(); return !!p && (km(p, [g.shop[2], g.shop[3]]) < 5 || km(p, [c.x, c.y]) < 8); }   // 店の位置は最寄り駅基準のものがあるので広めに見る
function deal(g, c) { const used = new Set(T.log.flatMap(l => l.q || []).map(q => q.t)), B = QUESTS.buy.filter(q => q[0] <= T.course), rich = B.filter(q => q[0] === T.course && !used.has(q[1])), rest = B.filter(q => !used.has(q[1]));
  const b = pick(rich.length && Math.random() < .6 ? rich : rest.length ? rest : B, 1)[0], t = pick(QUESTS.town[c.k], 1)[0], o = pick(QUESTS.order, 1)[0], m = T.fx?.dbl ? 2 : 1;
  g.q = [{k:'買いもの', t:b[1], d:b[2], p:b[3] * m}, {k:`${U.KTXT[c.k]}`, t:'街のお題', d:t[0], p:t[1] * m}, {k:'指令', t:o[0], d:o[1], p:o[2] * m, fx:o[3], e:o[4]}]; }
async function quest() {
  const g = T.go, c = E.city(g.id), isNew = !chains().has(g.shop[0]), fx = T.fx || {}; g.ok = g.ok || [0, 0, 0]; U.wide = false; look(c.x, c.y);
  const base = () => 10 + g.n * 3 + (g.gps ? 5 : 0) + (isNew ? g.shop[4] ? 15 : 10 : 0) + (fx.far || 0) + (fx.slow && g.slow ? fx.slow : 0), sum = () => base() + g.q.reduce((a, q, i) => a + (g.ok[i] ? q.p : 0), 0);
  const read = () => { for (const k of ['tr', 'buy', 'memo']) if ($('q' + k)) g[k] = $('q' + k).value; };
  const show = () => { const keep = $('body').scrollTop; card({han:'着', color:U.KIND[c.k][1], title:g.shop[0], sub:`${g.shop[1]}・${c.n}`, body:`${isNew ? `<div class="stamp"><b>${esc(g.shop[0].slice(0, 8))}</b><span>はじめてのチェーン<br>スタンプ +${g.shop[4] ? 15 : 10}点</span></div>` : ''}
      ${g.q.map((q, i) => `<div class="qq${g.ok[i] ? ' ok' : ''}"><small>${q.k}</small><h3>${q.t}</h3><p>${q.d}</p>${q.e ? `<p class="eff">${q.p ? 'できたら' : '引き受けると'} ${q.e}</p>` : ''}<button data-t="${i}" aria-pressed="${!!g.ok[i]}" class="${g.ok[i] ? 'main' : ''}">${q.p ? g.ok[i] ? '達成！' : 'できたら押す' : g.ok[i] ? '引き受けた！' : '引き受ける'}${q.p ? `　+${q.p}点` : ''}</button></div>`).join('')}
      ${fx.slow ? `<div class="qq${g.slow ? ' ok' : ''}"><small>前の街からの指令</small><h3>各駅停車</h3><p>特急・新幹線・飛行機・高速道路を使わずに来た</p><button data-slow="1" class="${g.slow ? 'main' : ''}">${g.slow ? '達成！' : '守れたら押す'}　+${fx.slow}点</button></div>` : ''}
      <div class="inp"><label>交通費（円）<input id="qtr" inputmode="numeric" value="${esc(g.tr || '')}" placeholder="0"></label><label>買いもの・宿など（円）<input id="qbuy" inputmode="numeric" value="${esc(g.buy || '')}" placeholder="0"></label><label class="w">旅のひとこと<input id="qmemo" maxlength="60" value="${esc(g.memo || '')}" placeholder="買ったもの、会った人、天気"></label></div>
      <p class="fine">店内の撮影は、お店のルールにしたがってください。無理なお題は飛ばして大丈夫です。</p>`, foot:`<button data-x="1">あとで</button><button data-ok="1" class="main">${sum()}点で記録</button>`}); $('body').scrollTop = keep; };
  $('body').scrollTop = 0; show();
  for (;;) { const d = await click('[data-t],[data-slow],[data-x],[data-ok]'); read(); if (d.t) { g.ok[+d.t] ^= 1; store.set(); show(); continue; } if (d.slow) { g.slow = !g.slow; store.set(); show(); continue; } if (d.x) { save(); shut(); return; } break; }
  const pt = sum(), o = g.q[2]; T.pt += pt; T.log.push({id:g.id, shop:g.shop, n:g.n, km:g.km, at:Date.now(), gps:g.gps, pt, tr:num(g.tr), buy:num(g.buy), memo:g.memo || '', q:g.q.map((q, i) => ({t:q.t, d:q.d, ok:g.ok[i]})), path:g.path});
  T.node = g.id; T.fx = g.ok[2] ? o.fx : {}; T.re = Math.min(3, T.re + (T.log.length % 3 === 0 ? 1 : 0)); const path = g.path; T.go = null; store.set(); shut(); tok = null; await ride(path); tok = null; save();
  toast(`+${pt}点！${g.ok[2] ? ' ' + o.e : ''}`, 3600); }
async function ride(path) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; U.wide = true; U.fit(path); await U.wait(450);
  for (let i = 1; i < path.length; i++) { const a = E.city(path[i - 1]), b = E.city(path[i]), t0 = performance.now(); await new Promise(r => { const f = t => { const k = Math.max(0, Math.min(1, (t - t0) / 260)); tok = {x:a.x + (b.x - a.x) * k, y:a.y + (b.y - a.y) * k, d:Math.sign(b.x - a.x) || 1}; view(); k < 1 ? requestAnimationFrame(f) : r(); }; requestAnimationFrame(f); }); } U.wide = false; look(...ll(path[path.length - 1])); }

// ---- きろくとライバル
const enc = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))), dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0))));
const code = () => 'RETTO1.' + enc({name:T.name, color:T.color, pt:T.pt, node:T.node, n:T.log.length, km:total('km'), id:T.uid});
async function book() { if (busy) return; busy = true; try { for (let msg = '', cls = 'done';;) { const cs = [...T.log.reduce((m, l) => m.set(l.shop[0], (m.get(l.shop[0]) || 0) + 1), new Map())];
  card({han:'録', color:U.COL[T.color], title:T.name + 'の旅', sub:rankName(T.pt) + '・' + T.pt + '点', body:`${msg ? `<div class="${cls}">${msg}</div>` : ''}<dl><dt>めぐった店</dt><dd>${T.log.length}店</dd><dt>都道府県</dt><dd>${prefs().size} / 47</dd><dt>旅した距離（目安）</dt><dd>${total('km').toLocaleString()}km</dd><dt>交通費</dt><dd>${yen(total('tr'))}</dd><dt>買いもの・宿など</dt><dd>${yen(total('buy'))}</dd></dl>
    <h3 class="hh">チェーンのスタンプ帳</h3>${cs.length ? `<div class="sts">${cs.map(([n, k]) => `<span>${esc(n)}${k > 1 ? ` ×${k}` : ''}</span>`).join('')}</div>` : '<p>はじめての店に着くと、ここにスタンプがたまります。</p>'}
    <h3 class="hh">ライバルとくらべる</h3><p class="fine">自分のコードを相手に送り、相手のコードを貼ると、地図と順位に出ます。チーム名・いまの街・点数・店数・距離だけが入ります。</p><div class="cp"><input id="mycode" readonly value="${esc(code())}" aria-label="自分のコード"><button data-cp="1">コピー</button></div><div class="cp"><input id="rvcode" placeholder="相手のコードを貼る" aria-label="相手のコード"><button data-add="1">くわえる</button></div>
    ${T.log.length ? '<h3 class="hh">旅のあしあと</h3>' + T.log.slice().reverse().map(l => `<div class="lg"><b>${E.city(l.id).n}</b>　${esc(l.shop[0])} ${esc(l.shop[1])}<small>${new Date(l.at).toLocaleDateString('ja-JP')}・${l.n}マス・+${l.pt}点${l.gps ? '・位置を確認' : ''}${l.memo ? '<br>「' + esc(l.memo) + '」' : ''}</small></div>`).join('') : ''}<button data-end="1">この旅を終えて、新しく始める</button>`, foot:'<button data-x="1" class="main">閉じる</button>'});
  const d = await click('[data-x],[data-cp],[data-add],[data-end]'); cls = 'done'; if (d.x) break;
  if (d.cp) { try { await navigator.clipboard.writeText(code()); msg = 'コードをコピーしました'; } catch { $('mycode').select(); toast('長押しか Ctrl+C でコピーしてください'); await click('[data-x]'); break; } }
  if (d.add) { try { const s = $('rvcode').value.trim(); if (!s.startsWith('RETTO1.')) throw 0; const r = dec(s.slice(7)); if (!NB[r.node]) throw 0; if (r.id === T.uid) { cls = 'fee'; msg = 'それは自分のコードです'; continue; } T.riv = (T.riv || []).filter(q => q.id !== r.id).concat({id:String(r.id).slice(0, 20), name:String(r.name).slice(0, 10), color:Math.abs(r.color | 0) % 4, pt:r.pt | 0, node:r.node, n:r.n | 0, km:+r.km || 0}).slice(-8); save(); msg = esc(r.name).slice(0, 40) + 'をくわえました'; } catch { cls = 'fee'; msg = 'コードを読めませんでした。全部コピーできているか確認してください'; } }
  if (d.end) { card({han:'終', title:'旅を終える？', sub:'この端末の記録は消えます', fit:true, body:`<p>${T.log.length}店・${T.pt}点の記録を消して、タイトルにもどります。</p>`, foot:'<button data-no="1" class="main">まだ続ける</button><button data-yes="1">消して終える</button>'}); if ((await click('[data-no],[data-yes]')).yes) { store.del(); location.hash = ''; location.reload(); return; } msg = ''; } } shut(); } finally { busy = false; } }
function rules() { if (busy && !U.info) return; card({han:'？', title:'リアル旅の遊び方', sub:'本当に行く、すごろく', info:true, body:`<ul><li>ルーレットを回し、出た数だけ先の街から行き先をえらぶ。</li><li>目的地は実在のスーパー。電車でも車でも、好きな方法で本当に行く。</li><li>店に着いたら「店に着いた！」。お題が3つ開く。できたものだけ押せばいい。</li><li>指令をこなすと、次の旅が少し変わる。</li><li>はじめてのチェーンはスタンプに。ご当地スーパーは点が高い。</li><li>閉まっていたら、近くの別の店に変えてよい。</li></ul><div class="fee"><b>安全のために</b><br>運転中は操作しない。お酒は運転しない人だけ、宿に着いてから。お店や街の人の迷惑になるお題は飛ばす。</div><p class="fine"><b>位置情報</b>は「店に着いた！」と「現在地から」を押したときだけ使い、この端末の外には送りません。使わなくても遊べます。<br><b>データ</b> 店：トクバイ掲載店舗（位置は最寄り駅を基準にした目安をふくむ）。街の性格：令和2年国勢調査、駅別乗降客数。柱：2026年の公示地価。</p>`, foot:'<button data-home="1">タイトルへ</button><button data-x="1" class="main">閉じる</button>'}); click('[data-x],[data-home]').then(d => { if (d.home) { location.hash = ''; location.reload(); } else if (U.info) shut(); }); }

function open(t) { T = t; U.wheel(T.max); U.enter('trip', {go, have:book, rule:rules}); $('bHave').textContent = 'きろく'; U.wide = false; look(...ll(T.node), null, 0); hud(); try { navigator.storage?.persist?.(); } catch {} if (location.hash !== '#trip') try { history.replaceState(null, '', '#trip'); } catch {} }
const start = o => { T = {v:1, uid:Math.random().toString(36).slice(2, 12), pt:0, log:[], fx:{}, re:1, riv:[], node:o.home, ...o}; store.set(); open(T); toast(`${E.city(T.home).n}から出発！ ルーレットを回そう`, 3500); };
async function here() { const p = await pos(); if (!p) return null; return E.cities.map(c => [km(p, [c.x, c.y]), c.id]).sort((a, b) => a[0] - b[0])[0]; }
self.Trip = {init, open, start, here, saved:store.get, PREF, COURSE, code};
}
