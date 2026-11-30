// 페이지 결론 로직 그대로 검증: index.html의 스크립트를 불러와서, 지난 경기마다 그 날짜 이전 데이터만으로
// 일반·핸디 결론(강함/보통/약함/없음)을 내고 실제 결과와 비교
// 사용: node scripts/bt_page.js <페이지 스크립트.js> <soccer|basketball|baseball|volleyball> <경기 수> [시작 YYYYMMDD]
const fs = require('fs'), path = require('path');
const [MAIN, SP, NG = '300', FROM = '20250101'] = process.argv.slice(2);
const ROOT = path.join(__dirname, '..') + '/';
const P = new Proxy(function () { }, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : P, apply: () => P, construct: () => P });
Object.assign(global, { document: P, window: global, location: { search: '', hash: '' }, localStorage: { getItem: () => null, setItem() { } },
  addEventListener() { }, matchMedia: () => ({ matches: false, addEventListener() { } }), setInterval: () => 0, setTimeout: () => 0, requestAnimationFrame: () => 0 });
for (const k of ['IntersectionObserver', 'ResizeObserver', 'MutationObserver', 'Image', 'Notification', 'BroadcastChannel']) global[k] = P;
global.fetch = async u => { u = u.split('?')[0]; const b = fs.readFileSync(ROOT + u); return { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b), text: async () => b.toString() } };
let src = fs.readFileSync(MAIN, 'utf8') + ';global.__T={sheetAll,singleAll,loadPairs,loadSingle,matchVerdicts,SALL,SALL1};';
try { eval(src) } catch (e) { }
const T = global.__T;
const KO = { soccer: '축구', basketball: '농구', baseball: '야구', volleyball: '배구' }[SP];
const pct = (o, t) => { const js = t ? [0, 1, 2] : [0, 2], s = js.reduce((a, j) => a + 1 / o[j], 0); return [0, 1, 2].map(j => js.includes(j) ? 1 / o[j] / s : 0) };
(async () => {
  const pairs = (await T.loadPairs(SP)).filter(x => x.nf[0] > 1 && x.nf[2] > 1 && x.hf[0] > 1 && x.hf[2] > 1).sort((a, b) => a.dt < b.dt ? -1 : 1);
  const n3 = SP === 'soccer', aN = await T.loadSingle(`${SP}_normal_${n3 ? 3 : 2}`);
  const aH3 = await T.loadSingle(`${SP}_handicap_3`).catch(() => []), aH2 = await T.loadSingle(`${SP}_handicap_2`).catch(() => []);
  for (const A of [aN, aH3, aH2]) A.sort((a, b) => a.dt < b.dt ? -1 : 1);
  const cand = pairs.filter(x => x.dt.slice(0, 8) >= FROM && x.r1 >= 0 && x.r2 >= 0 && x.nv.reduce((a, b) => a + (b || 0), 0) > 50);
  const step = Math.max(1, Math.floor(cand.length / +NG)), test = cand.filter((_, i) => i % step === 0).slice(0, +NG);
  const ST = {}, rec = (mk, v, odds, res) => { const g = v.none ? '없음' : v.grade[0]; const t = ST[mk + '|' + g] || (ST[mk + '|' + g] = { n: 0, hit: 0, exp: 0, big: 0 }); t.n++; if (v.none) return; const j = v.best.x.j, p = pct(odds, odds[1] > 1)[j]; t.exp += p; if (res === j) t.hit++; t.big += v.best.x.max >= 30 ? 1 : 0 };
  const pre = (A, day) => { let lo = 0, hi = A.length; while (lo < hi) { const m = (lo + hi) >> 1; if (A[m].dt.slice(0, 8) < day) lo = m + 1; else hi = m } return A.slice(0, lo) };
  let day = '', P0, N0, H30, H20, k = 0; const t0 = Date.now();
  for (const x of test) {
    const d = x.dt.slice(0, 8); if (d !== day) { day = d; P0 = pre(pairs, d); N0 = pre(aN, d); H30 = pre(aH3, d); H20 = pre(aH2, d) }
    const h3 = x.hf[1] > 1;
    const N = { s: 'N' + k, sp: KO, ty: n3 ? '승무패' : '승패', o: x.nf, i: x.ni, c: x.nch, v: x.nv, res: x.r1 };
    const H = { s: 'H' + k, sp: KO, ty: '핸디캡', ln: x.ln, il: x.ihc, o: x.hf, i: x.hi, c: x.hch, v: x.hv, res: x.r2 }; k++;
    T.SALL[N.s + ':' + H.s] = T.sheetAll(P0, N, H, 999999);
    T.SALL1[N.s] = T.singleAll(N0, N, 999999); T.SALL1[H.s] = T.singleAll(h3 ? H30 : H20, H, 999999);
    const out = T.matchVerdicts(N, [H]);
    rec('일반', out[0], x.nf, x.r1); rec('핸디', out[1], x.hf, x.r2);
    delete T.SALL[N.s + ':' + H.s]; delete T.SALL1[N.s]; delete T.SALL1[H.s];
  }
  fs.writeFileSync(`/tmp/bt_${path.basename(MAIN, '.js')}_${SP}.json`, JSON.stringify({ n: test.length, sec: (Date.now() - t0) / 1000, ST }));
  console.log(SP, test.length, '경기', ((Date.now() - t0) / 1000).toFixed(0) + 's');
})().catch(e => console.log('err', e.stack));
