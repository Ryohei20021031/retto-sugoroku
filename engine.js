// 列島地価すごろく：ルール部分（画面には触らない）。金額の単位はすべて「万円」
const Engine = (() => {
  const BASE = 1983, LAST = 2026, AREA = {r: 100, c: 50}, KN = {r: '住宅地', c: '商業地'};
  // 長期プライムレート（各年7月1日時点・日本銀行）
  const RATE = [8.4,7.9,7.5,6.4,4.9,5.5,5.7,7.9,7.9,6.1,5.4,4.4,3.1,3.3,2.9,2.3,1.9,2.15,1.6,1.95,1.25,1.9,1.45,2.45,2.45,2.45,2.1,1.45,1.5,1.3,1.3,1.2,1.15,.95,.95,1,1,1.05,1,1.2,1.3,1.8,2.25,3.15];
  // 平均給与（1年勤続者・万円）。国税庁の調査をもとにした概数。2026年は2025年を据え置き
  const AVG = [329,341,352,363,372,385,402,425,447,455,452,456,457,461,467,465,461,461,454,448,444,439,437,435,437,430,406,412,409,408,414,415,420,422,432,441,436,433,443,458,460,478,487,487];
  const at = (a, y) => a[Math.max(0, Math.min(LAST, y) - BASE)];
  const NEWS = {1983:'東京ディズニーランドが開園',1984:'福沢諭吉の一万円札が登場',1985:'プラザ合意。円高がはじまる',1986:'男女雇用機会均等法が施行',1987:'国鉄が分割民営化、JRが発足',1988:'青函トンネルと瀬戸大橋が開通',1989:'平成はじまる。消費税3％',1990:'不動産融資の総量規制',1991:'上越・東北新幹線が東京駅へ',1992:'公示地価の全国平均が下落に転じる',1993:'Jリーグが開幕',1994:'関西国際空港が開港',1995:'阪神・淡路大震災',1996:'「たまごっち」が発売',1997:'消費税が5％に',1998:'長野冬季オリンピック',1999:'日銀がゼロ金利政策を開始',2000:'二千円札が登場',2001:'東証に不動産投資信託（REIT）が初上場',2002:'サッカーW杯、日韓で開催',2003:'六本木ヒルズが開業',2004:'九州新幹線 新八代―鹿児島中央が開業',2005:'愛知万博が開催',2006:'日銀がゼロ金利を解除',2007:'郵政民営化がスタート',2008:'リーマン・ショック',2009:'高速道路の休日上限1,000円',2010:'東北新幹線が新青森まで全線開業',2011:'東日本大震災',2012:'東京スカイツリーが開業',2013:'日銀が「異次元」の金融緩和',2014:'消費税が8％に',2015:'北陸新幹線が金沢まで延伸',2016:'マイナス金利政策と北海道新幹線',2017:'銀座の公示地価がバブル期を超える',2018:'築地市場が豊洲へ移転',2019:'令和はじまる。消費税10％',2020:'新型コロナウイルスの感染が拡大',2021:'東京オリンピック・パラリンピック',2022:'西九州新幹線が開業',2023:'新型コロナが5類へ移行',2024:'マイナス金利を解除。北陸新幹線は敦賀へ',2025:'大阪・関西万博が開催',2026:'いま。2026年の公示地価で精算'};
  const JOBS = {
    office:{n:'会社員', d:'日本の平均給与どおり。良くも悪くも時代と一緒', f:() => 1},
    public:{n:'公務員', d:'給料は平均どおり。ローン金利が0.5％安い', f:() => 1},
    bank:{n:'銀行員', d:'1997年までは花形。そのあとは…', f:y => y <= 1997 ? 1.35 : y < 2013 ? 1 : 1.15},
    build:{n:'建設業', d:'好景気に強く、不景気にめっぽう弱い', f:y => y < 1986 ? 1.05 : y <= 1992 ? 1.7 : y < 2013 ? .82 : 1.1},
    it:{n:'エンジニア', d:'はじめは薄給。時代が追いつくのを待つ', f:y => y < 1995 ? .88 : y < 2010 ? 1.2 : 1.5},
    teach:{n:'教師', d:'平均より少し上。学び直しが半額', f:() => 1.05},
    cook:{n:'料理人', d:'給料は低め。店の多い街で3倍かせぐ', f:() => .9},
    manga:{n:'漫画家', d:'年収は毎年ルーレット。0.4倍から2.4倍', f:() => 1},
    farm:{n:'農家', d:'収入は控えめ、生活費は4割引き', f:() => .85},
    guide:{n:'観光ガイド', d:'地味に始まり、2013年ごろから客が増える', f:y => y < 2013 ? .9 : y === 2020 || y === 2021 ? .6 : 1.4},
  };
  const CPU = [
    {n:'バブ夫', s:'bull', d:'上がっている街ほど欲しくなる'},
    {n:'堅子', s:'safe', d:'住宅地をコツコツ。借金はきらい'},
    {n:'逆太郎', s:'contra', d:'下がった街だけ拾う'},
    {n:'バブ美', s:'bull', d:'商業地に夢を見る'},
  ];
  let CITY = [], IDX = {}, NEXT = {}, POLY = {};
  function init(data) {
    CITY = data.cities; IDX = {}; NEXT = {}; POLY = {};
    CITY.forEach((c, i) => { IDX[c.id] = i; c.shops = c.sh.reduce((a, b) => a + b, 0);
      c.town = Math.max(0, Math.min(1, (Math.log10(c.pop) - 4.3) / 1.7)); });
    for (const [a, b, ferry, p] of data.edges) { (NEXT[a] = NEXT[a] || []).push(b); POLY[a + '>' + b] = {ferry, p}; }
  }
  const city = id => CITY[IDX[id]];
  const price = (id, k, y) => Math.max(1, Math.round(at(city(id)[k].v, y) * AREA[k] / 100));   // 万円
  const unit = (id, k, y) => at(city(id)[k].v, y) * 100;                                          // 円/m²
  const guess = (id, k, y) => y - BASE < city(id)[k].m;                                           // 推計年か
  const BUILD = {r:{n:'アパート', cost:1200}, c:{n:'ビル', cost:3500}};
  const buildYield = id => .06 + .08 * city(id).town;

  // ---- 乱数（保存しても続きが同じになる）
  let S = null;
  const rnd = () => { let t = S.seed = (S.seed + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, 1 | t);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = a => a[Math.floor(rnd() * a.length)];

  function start({y0, y1, players, seed}) {
    S = {v:1, y0, y1, year:y0, turn:0, seed:seed ?? (Date.now() | 0), over:false, players:[]};
    players.forEach((p, i) => S.players.push({name:p.name, cpu:p.cpu || null, i, node:'tokyo', job:null, rank:1, luck:1,
      cash:Math.round(at(AVG, y0) * .6), debt:0, spouse:false, kids:[], car:false, lots:[], hist:[], deals:[], visits:[], laps:0, broke:0}));
    return S;
  }
  const load = s => (S = s);
  const age = (y = S.year) => 22 + y - S.y0;
  const cur = () => S.players[S.turn];
  const rateOf = (p, y = S.year) => Math.max(.3, at(RATE, y) - (p.job === 'public' ? .5 : 0));
  const curve = a => a < 50 ? .68 + (a - 22) * .021 : a < 60 ? 1.27 : 1.0;
  const gross = (p, y = S.year) => Math.round(at(AVG, y) * JOBS[p.job].f(y) * p.rank * curve(age(y)) * (p.job === 'manga' ? p.luck : 1));
  const lotVal = (l, y = S.year) => price(l.c, l.k, y);
  const land = p => p.lots.reduce((a, l) => a + lotVal(l), 0);
  const bld = p => p.lots.reduce((a, l) => a + (l.b || 0), 0);
  const worth = p => Math.round(p.cash + land(p) + bld(p) - p.debt);
  const family = p => (p.spouse ? 1 : 0) + p.kids.length;
  const score = p => worth(p) + family(p) * 1000;
  const lotRent = l => Math.round(lotVal(l) * (l.k === 'c' ? .038 : .03) + (l.b ? BUILD[l.k].cost * buildYield(l.c) : 0));
  const rents = p => p.lots.reduce((a, l) => a + lotRent(l), 0);
  const owner = (id, k) => { for (const p of S.players) for (const l of p.lots) if (l.c === id && l.k === k) return {p, l}; return null; };

  // ---- 1年の家計
  function settle(p) {
    const y = S.year, A = at(AVG, y), out = [];
    if (p.job === 'manga') p.luck = [.4, .6, .8, 1, 1.2, 1.5, 2.4][Math.floor(rnd() * 7)];
    const pay = Math.round(gross(p) * .8), sp = p.spouse ? Math.round(A * .44 * curve(age()) * .8) : 0;
    const small = p.kids.filter(b => y - b < 22).length;
    const live = Math.round(A * (Math.min(.6, .4 + (age() - 22) * .01) + (p.spouse ? .2 : 0) + small * .12) * (p.job === 'farm' ? .6 : 1)) + (p.car ? 12 : 0);
    const rent = rents(p), it = Math.round(p.debt * rateOf(p) / 100), pr = Math.min(p.debt, Math.round(p.debt * .03));
    out.push(['手取り', pay + sp], ['生活費', -live]);
    if (rent) out.push(['家賃収入', rent]);
    if (p.debt) out.push(['ローン返済', -(it + pr)]);
    p.cash += pay + sp - live + rent - it - pr; p.debt -= pr;
    for (const l of p.lots) if (l.b) l.b = Math.max(BUILD[l.k].cost * .1, Math.round(l.b - BUILD[l.k].cost * .03));
    const notes = [];
    p.kids.forEach(b => { if (y - b === 22) { p.cash += 50; notes.push('子どもが社会人に。初任給で50万円の贈りもの'); } });
    cover(p, notes);
    return {items:out, notes, net:out.reduce((a, r) => a + r[1], 0)};
  }
  function cover(p, notes = []) {               // 現金が足りないとき
    if (p.cash >= 0) return notes;
    notes.push(`現金が${-p.cash}万円たりず、借金でうめた`); p.debt += -p.cash; p.cash = 0;
    const lim = () => land(p) + bld(p) + gross(p) * 2;
    while (p.debt > lim() && p.lots.length) {
      const l = p.lots.slice().sort((a, b) => lotVal(b) - lotVal(a))[0], n = city(l.c).n;
      const g = sell(p, l); const q = Math.min(p.cash, p.debt); p.cash -= q; p.debt -= q; notes.push(`${n}の${KN[l.k]}を手ばなした（${g}万円）`);
    }
    if (!p.lots.length && p.debt > gross(p) * 3) { p.debt = 0; p.cash = 0; p.broke++; notes.push('債務整理。借金ゼロから出直し'); }
    return notes;
  }

  // ---- 土地
  const loose = (y = S.year) => y >= 1986 && y <= 1990;            // バブル期は頭金1割・審査もゆるい
  const down = () => loose() ? .1 : .2;
  const loanOf = (p, cost) => Math.round(cost * (1 - down()));
  function canLoan(p, id, k) {
    const cost = price(id, k, S.year), ln = loanOf(p, cost);
    if (p.cash < cost - ln) return '頭金がたりない';
    const inc = gross(p) + (p.spouse ? at(AVG, S.year) * .4 : 0) + rents(p) + cost * (k === 'c' ? .038 : .03);
    return (p.debt + ln) * (rateOf(p) / 100 + .03) > inc * (loose() ? .9 : .5) ? '審査に落ちた' : '';
  }
  function buy(p, id, k, loan) {
    const cost = price(id, k, S.year), ln = loan ? loanOf(p, cost) : 0;
    p.cash -= cost - ln; p.debt += ln; p.lots.push({c:id, k, y:S.year, p:cost, b:0}); return cost;
  }
  function sell(p, l) {
    const v = lotVal(l) + (l.b || 0), got = Math.round(v * .97);
    p.lots.splice(p.lots.indexOf(l), 1); p.cash += got;
    p.deals.push({c:l.c, k:l.k, y0:l.y, p0:l.p, y1:S.year, p1:lotVal(l)}); return got;
  }
  function build(p, l) { p.cash -= BUILD[l.k].cost; l.b = BUILD[l.k].cost; }
  function repay(p, x) { const q = Math.min(x, p.cash, p.debt); p.cash -= q; p.debt -= q; return q; }

  // ---- できごと。amt は平均給与に対する比
  const POOL = [
    [1983,1986,'テレビゲームに夢中で三連休が消えた',-.02],[1984,1987,'深夜ラジオに投稿、番組特製グッズをもらう',.01],
    [1986,1990,'タクシーがつかまらず、一万円札を振って止めた',-.03],[1986,1991,'会社の忘年会のビンゴでハワイ旅行が当たる',.08],
    [1986,1991,'「絶対もうかる」とすすめられたゴルフ会員権を買った',-.35],[1987,1990,'ボーナス袋が封筒のまま立った',.3],
    [1987,1991,'スキーのウェアと板とワゴン車の割り勘',-.12],[1991,1994,'使わなくなったゴルフ会員権をやっと売った',.06],
    [1992,1996,'残業がなくなり、残業代もなくなった',-.12],[1995,1997,'パソコンを徹夜で設定。職場で頼られる人に',-.05,'rank'],
    [1997,2002,'ボーナスが商品券になった',-.1],[1998,2003,'リサイクル店で値札のない壺が大当たり',.15],
    [2000,2005,'ホームページの作成をたのまれた',.12],[2003,2008,'デイトレードに手を出して寝不足',-.15],
    [2005,2012,'ブログの記事がなぜか100万回読まれた',.14],[2009,2011,'家電のポイントで冷蔵庫を新調',.05],
    [2010,2018,'スマホを湯船に落とす',-.03],[2013,2019,'空き部屋を旅行者に貸して国際交流',.12],
    [2015,2022,'ふるさと納税の返礼品で冷凍庫が満員',.04],[2020,2022,'在宅勤務でスーツ代とランチ代が浮いた',.08],
    [2020,2026,'押し入れのカードゲームが高く売れた',.16],[2022,2026,'電気代の請求書を二度見した',-.05],
    [2023,2026,'AIに仕事を手伝わせて定時に帰る',0,'rank'],
    [1983,2026,'宝くじ。3,000円当たって5,000円使った',-.005],[1983,2026,'親知らずが痛む。4本とも',-.03],
    [1983,2026,'駅のホームで財布を拾って届けた。お礼をもらう',.02],[1983,2026,'町内会のくじで米一俵',.02],
    [1983,2026,'引っ越しを手伝ったら古いギターをもらった',.03],[1983,2026,'友人の結婚式が一か月に4件',-.08],
    [1983,2026,'つい乗りすごして終点。駅前の旅館に一泊',-.03],[1983,2026,'受験料をはらった資格試験に一発合格',-.02,'rank'],
  ];
  const nf = x => Math.round(x).toLocaleString('ja-JP');
  const MOVERS = ['office', 'bank', 'public', 'build'];
  // 到着。自動で起きることは適用し、選択が必要なら choices を返す
  function arrive(p) {
    const c = city(p.node), y = S.year, A = at(AVG, y), a = age(), ev = {fees:[], choices:[], amt:0};
    p.visits.push([c.id, y]);
    for (const k of ['r', 'c']) { const o = owner(c.id, k); if (o && o.p !== p) {
      const fee = Math.min(Math.round(lotVal(o.l) * (k === 'c' ? .025 : .012) + (o.l.b ? 40 : 0)), Math.round(gross(p) * .35));
      p.cash -= fee; o.p.cash += fee; ev.fees.push({k, who:o.p.i, fee}); } }
    const give = (t, x, m, amt) => { ev.tag = t; ev.title = x; ev.text = m; ev.amt = Math.round(amt || 0); p.cash += ev.amt; };
    const sta = c.sta ? c.sta[1] : 0;
    const special = () => {
      if (c.k === 'study' && a < 60) { const cost = Math.round(A * (p.job === 'teach' ? .13 : .26));
        give('学', '学び直しの誘い', `半径5kmの大卒率は${c.uni}％。なんだか勉強したくなる街だ。`);
        ev.choices = [{id:'study', cost, l:'学ぶ', d:`${cost}万円はらって、年収がずっと8％アップ`}, {id:'no', l:'今はいい', d:'飲みに行く'}]; return true; }
      if (c.k === 'rail' && rnd() < .65) { give('駅', '駅前で一日店長', `${c.sta[0]}駅は1日${nf(sta / 1000) / 10}万人が乗り降り。人の数だけ売れた。`, (12 + 9 * Math.sqrt(sta / 1e4)) * A / 420); return true; }
      if (c.k === 'shop' && (p.job === 'cook' || rnd() < .6)) { const m = p.job === 'cook' ? 3 : 1;
        give('店', m > 1 ? '料理の腕がなる' : '特売のはしご', `半径5kmに店が${nf(c.shops)}軒。人口のわりに店が多い街だ。`, (8 + 2.2 * Math.sqrt(c.shops)) * m * A / 420); return true; }
      if (c.k === 'car' && !p.car) { const cost = Math.round(A * .32);
        give('車', 'マイカーを買う？', `通勤・通学の${c.car}％が車。車があれば、出た目を1つ増やすか減らせる。`);
        ev.choices = [{id:'car', cost, l:'買う', d:`${cost}万円。維持費は年12万円`}, {id:'no', l:'電車が好き', d:'買わない'}]; return true; }
      if (c.k === 'solo' && !p.spouse && a >= 23) { const cost = Math.round(A * .3);
        give('縁', '気の合う人に出会った', `世帯の${c.sin}％が一人ぐらし。となりの席の人も一人だった。`);
        ev.choices = [{id:'marry', cost, l:'結婚する', d:`式に${cost}万円。全員からご祝儀。収入がふえる`}, {id:'no', l:'一人が気楽', d:'友だちでいる'}]; return true; }
      if (c.k === 'kids' && p.spouse && p.kids.length < 4 && a < 50) {
        give('子', '家族がふえる？', `人口の${c.kid}％が未就学児。公園がにぎやかな街だ。`);
        ev.choices = [{id:'kid', l:'むかえる', d:'全員からお祝い。22歳まで養育費がかかる'}, {id:'no', l:'今のままで', d:'二人の時間を大切に'}]; return true; }
      if (c.k === 'quiet' && a < 60) { const o = Object.keys(JOBS).filter(j => j !== p.job), x = o.splice(Math.floor(rnd() * o.length), 1)[0], z = pick(o);
        give('静', '働き方を考え直す', `半径5kmに${nf(c.pop)}人。静かで、頭がよくまわる。いまは${JOBS[p.job].n}。`);
        ev.choices = [x, z].map(j => ({id:'job:' + j, l:JOBS[j].n + 'に転職', d:JOBS[j].d})).concat({id:'no', l:'今の仕事を続ける', d:JOBS[p.job].d}); return true; }
      return false;
    };
    if (!special()) {
      if (MOVERS.includes(p.job) && a < 58 && rnd() < .14) {
        const to = pick(CITY.filter(q => q.town > .75 && q.id !== c.id)); p.node = to.id;
        give('転', '転勤の辞令', `${c.n}に着いたとたん電話が鳴る。「来週から${to.n}で」。支度金つき。`, A * .1); ev.moved = to.id;
      } else { const e = pick(POOL.filter(q => y >= q[0] && y <= q[1])); if (e[4]) p.rank *= 1.03;
        give('暮', e[4] ? '腕が上がった' : e[3] >= 0 ? 'ちょっといいこと' : 'こんな年もある', e[2] + '。' + (e[4] ? '年収が3％アップ。' : ''), e[3] * A || 0); }
    }
    ev.notes = cover(p);
    return ev;
  }
  function choose(p, id, cost = 0) {
    const others = S.players.filter(q => q !== p), A = at(AVG, S.year);
    if (id === 'no') return '';
    p.cash -= cost;
    if (id === 'study') { p.rank *= 1.08; return '年収が8％アップした'; }
    if (id === 'car') { p.car = true; return '車が手に入った。出た目を±1できる'; }
    if (id === 'marry') { p.spouse = true; const g = Math.round(A * .06); others.forEach(q => { q.cash -= g; cover(q); }); p.cash += g * others.length; return `結婚おめでとう。ご祝儀 ${g * others.length}万円`; }
    if (id === 'kid') { p.kids.push(S.year); const g = Math.round(A * .03); others.forEach(q => { q.cash -= g; cover(q); }); p.cash += g * others.length; return `ようこそ！ お祝い ${g * others.length}万円`; }
    if (id.startsWith('job:')) { p.job = id.slice(4); return `${JOBS[p.job].n}になった`; }
  }
  function pass(p) { p.laps++; const b = Math.round(at(AVG, S.year) * .3); p.cash += b; return b; }
  function endTurn() {                          // 次の人へ。全員おわると翌年。戻り値：年が変わったか
    S.turn++;
    if (S.turn < S.players.length) return false;
    S.players.forEach(p => p.hist.push(worth(p))); S.turn = 0; S.year++;
    if (S.year >= S.y1) { S.over = true; S.players.forEach(p => { settle(p); p.hist.push(worth(p)); }); }
    return true;
  }

  // ---- CPU
  const mom = (id, k, n) => price(id, k, S.year) / price(id, k, Math.max(BASE, S.year - n)) - 1;
  function cpuChoice(p, ev) {
    const c = ev.choices; if (!c.length) return null;
    const f = c[0]; if (f.id.startsWith('job:')) return rnd() < .3 ? f : c[2];
    return p.cash >= (f.cost || 0) && rnd() < .85 ? f : c[c.length - 1];
  }
  function cpuTrade(p, evn = {}) {              // 売り → 買い → 建てる。したことの一覧を返す
    const did = [], s = p.cpu;
    for (const l of p.lots.slice()) { const m = mom(l.c, l.k, 2), gain = lotVal(l) / l.p - 1;
      const out = s === 'bull' ? m < -.12 && rnd() < .35 : s === 'safe' ? p.debt > land(p) * .7 && m < -.1 && rnd() < .3 : gain > .6 && rnd() < .4;
      if (out) { sell(p, l); did.push({t:'sell', c:l.c, k:l.k}); const q = repay(p, p.debt * .8); } }
    const id = p.node, spare = at(AVG, S.year) * .25;
    for (const k of s === 'safe' ? ['r', 'c'] : ['c', 'r']) { if (owner(id, k)) continue;
      const m = mom(id, k, 3), cost = price(id, k, S.year);
      const want = s === 'bull' ? (m > .04 || rnd() < .2) : s === 'safe' ? (k === 'r' && m < .4 && rnd() < .8) || (S.year > 2003 && m > -.1) : m < -.03 || (S.year < 1987 && rnd() < .4);
      if (!want) continue;
      if (p.cash > cost + spare) { buy(p, id, k, s === 'bull'); did.push({t:'buy', c:id, k}); }
      else if (!canLoan(p, id, k) && p.cash - cost * down() > spare * (s === 'bull' ? .1 : .6) && (s !== 'safe' || p.debt < gross(p) * 2.5)) { buy(p, id, k, true); did.push({t:'buy', c:id, k}); } }
    const b = p.lots.filter(l => !l.b && city(l.c).town > .5 && p.cash > BUILD[l.k].cost + spare * 2)[0];
    if (b && rnd() < .5) { build(p, b); did.push({t:'build', c:b.c, k:b.k}); }
    if (p.debt && p.cash > at(AVG, S.year) * 1.5 && s !== 'bull') repay(p, p.cash - at(AVG, S.year));
    return did;
  }
  return {BASE, LAST, RATE, AVG, NEWS, JOBS, CPU, BUILD, KN, AREA, at, loose, down, init, city, get cities() { return CITY; }, next:id => NEXT[id], poly:(a, b) => POLY[a + '>' + b],
    price, unit, guess, buildYield, start, load, get S() { return S; }, rnd, pick, age, cur, rateOf, gross, land, bld, worth, family, score, lotVal, lotRent, rents, owner, settle, canLoan, loanOf, buy, sell, build, repay,
    arrive, choose, pass, endTurn, cpuChoice, cpuTrade, mom, cover};
})();
if (typeof module !== 'undefined') module.exports = Engine;
