// 흔적 효과 측정(학습 기간) + 검증 기간 판정 / 효과표 저장
// 사용: node scripts/traces_bt.js            → 2013~2025 학습, 2026 검증
//       OUT=1 node scripts/traces_bt.js      → 전체 기간으로 효과표 data/traces.json 저장 (페이지용)
const fs = require('fs'), zlib = require('zlib'), T = require('./tracesdef');
const SPLIT = process.env.SPLIT || '20260101', SHR = +process.env.SHR || 300, SUB = process.env.SUB !== '0', K = +process.env.K || 300; // 효과를 표본 크기만큼만 믿기: n/(n+SHR)
const G = [], seen = new Set(), LINES = zlib.gunzipSync(fs.readFileSync('data/history/pair_soccer.csv.gz')).toString().split('\n');
if (process.env.OUT) { let idx = {}; try { idx = JSON.parse(fs.readFileSync('data/history_new/index.json', 'utf8')) } catch (e) { }
  for (const rd of (idx.soccer || []).filter(r => !process.env.MAXRD || r < +process.env.MAXRD)) { const f = `data/history_new/${rd}/pair_soccer.csv`; if (fs.existsSync(f)) LINES.push(...fs.readFileSync(f, 'utf8').split('\n')) } }
for (const l of LINES) {
  const a = l.split(','); if (a.length < 28) continue; const mk = a[0] + '|' + a[2] + '|' + a[3]; if (seen.has(mk)) continue; const n = i => a[i] === '' ? NaN : +a[i]; // 경기당 한 줄 (첫 핸디 기준점) const n = i => a[i] === '' ? NaN : +a[i];
  const ln = n(15), il = a.length >= 29 && a[28] !== '' ? n(28) : ln, r = n(26);
  const g = T.prep([n(8), n(9), n(10)], [n(5), n(6), n(7)], [n(12), n(13), n(14)], [n(19), n(20), n(21)], [n(16), n(17), n(18)], ln, il);
  if (!g || !(r >= 0 && r <= 2) || !(n(12) + n(13) + n(14) > 50)) continue; g.d = a[0].slice(0, 8); g.r = r; g.tr = T.detect(g); G.push(g); seen.add(mk)
}
const UNTIL = process.env.UNTIL || '99999999', train = process.env.OUT ? G : G.filter(g => g.d < SPLIT), test = G.filter(g => g.d >= SPLIT && g.d < UNTIL);
// 흔적별 효과: 가리키는 칸의 실제 − 배당 확률
const E = {};
for (const g of train) for (const t0 of g.tr) for (const t of [t0].concat(t0.sub ? [{ id: t0.id + '|' + t0.sub, j: t0.j }] : [])) { const p = g.d < '20200101' ? 0 : g.d < '20250101' ? 1 : 2; const e = E[t.id] || (E[t.id] = { n: 0, y: 0, p: 0, per: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] }); e.n++; e.y += g.r === t.j; e.p += g.pf[t.j] / 100; const q = e.per[p]; q[0]++; q[1] += g.r === t.j; q[2] += g.pf[t.j] / 100 }
const eff = {}; for (const k in E) { const e = E[k]; eff[k] = { n: e.n, res: (e.y - e.p) / e.n * 100, per: e.per.map(q => q[0] ? +((q[1] - q[2]) / q[0] * 100).toFixed(1) : null), pn: e.per.map(q => q[0]) } }
console.log(`[축구] 학습 ${train.length}경기${process.env.OUT ? '(전체)' : ' (~' + SPLIT.slice(0, 4) + ' 전)'} · 흔적별 효과 (가리키는 칸: 실제 − 배당)`);
const NM = { A_heavy: '돈 몰린 쪽 절삭 + 핸디 반대', A_mid: '돈 보통 쪽 절삭 + 핸디 반대', B: '돈 적은 쪽 절삭 + 핸디 같은 쪽', B0: '돈 적은 쪽 절삭 + 핸디 그대로', C: '돈 적은 쪽 절삭 + 핸디 반대', D: '무 상승 + 정배 절삭 → 정배', E: '무 상승 + 무에 돈 많음 → 정배', F: '무에 돈 적거나 보통인데 무 절삭 → 무', G: '고배당(3.5+) 칸 절삭', H: '정배(1.6 미만) 2%p+ 절삭', R1: '일반 상승인데 핸디는 이쪽으로(돈 적음)', R2: '일반 상승 + 핸디도 반대(돈 몰림 제외)', N1: '노배변 + 핸디만 이쪽으로(돈 몰림 제외)', N2: '노배변 + 핸디 반대로', N3: '완전 노배변 + 1.3 미만 정배' };
for (const k of Object.keys(eff).filter(k => !k.includes('|')).sort()) { const e = eff[k]; console.log(`  ${(NM[k] || k).padEnd(30)} ${String(e.n).padStart(6)}경기  ${e.res >= 0 ? '+' : ''}${e.res.toFixed(1)}%p   [2013~19 ${e.per[0]} (${e.pn[0]}) · 2020~24 ${e.per[1]} (${e.pn[1]}) · 2025 ${e.per[2]} (${e.pn[2]})]`) }
if (process.env.OUT) {
  for (const k in eff) { const e = eff[k]; e.res = +e.res.toFixed(2) }
  const OUTF = process.env.OUTF || 'data/traces.json'; let old = null; try { old = JSON.parse(fs.readFileSync(OUTF, 'utf8')) } catch (e) { }
  if (old && JSON.stringify(old.eff) === JSON.stringify(eff)) { console.log('흔적 효과표: 바뀐 것 없음'); process.exit(0) }
  fs.writeFileSync(OUTF, JSON.stringify({ built: new Date().toISOString(), games: train.length, shr: SHR, k: K, names: NM, eff }));
  console.log('→ data/traces.json 저장'); process.exit(0)
}
// 검증: 경기마다 칸별로 흔적 효과를 (표본만큼 줄여서) 합산
const S = {}, rec = (k, g, j) => { const s = S[k] || (S[k] = { n: 0, y: 0, p: 0 }); s.n++; s.y += g.r === j; s.p += g.pf[j] / 100 };
for (const g of test) {
  if (process.env.PERTR) for (const t of g.tr) rec('[흔적 ' + t.id + ']', g, t.j);
  if (process.env.PERTR && T.flatAll(g)) for (const j of [0, 1, 2]) rec('[완전 노배변 전체 칸]', g, j);
  const sc = [0, 0, 0], cnt = [0, 0, 0];
  for (const t of g.tr) { const e = eff[t.id]; if (!e) continue; const c = SUB && t.sub ? eff[t.id + '|' + t.sub] : null, v = c ? (c.n * c.res + K * e.res) / (c.n + K) : e.res; sc[t.j] += v * e.n / (e.n + SHR); cnt[t.j]++ }
  let bj = -1, bs = 0; for (const j of [0, 1, 2]) if (sc[j] > bs) { bs = sc[j]; bj = j }
  if (bj >= 0 && bs >= 4 && process.env.WHY) { const ids = g.tr.filter(t => t.j === bj).map(t => t.id).sort().join('+'); rec('[강함 구성] ' + ids, g, bj) }
  if (bj >= 0 && bs >= 2 && process.env.BAND) { const o = g.nf[bj], b = o < 1.3 ? '1.3 미만' : o < 1.6 ? '1.3~1.6' : o < 2.0 ? '1.6~2.0' : o < 2.6 ? '2.0~2.6' : '2.6 이상'; rec('[' + (bs >= 4 ? '강함' : '보통') + ' 배당 ' + b + ']', g, bj) }
  if (bj >= 0) { const gr = bs >= 4 ? '강함(+4%p 이상)' : bs >= 2 ? '보통(+2~4%p)' : '약함(0~2%p)'; rec('따라가기 ' + gr, g, bj); if (bs >= 2) rec('따라가기 보통 이상', g, bj) } else rec('흔적 없음/플러스 없음', g, 0);
  for (const j of [0, 1, 2]) { if (sc[j] <= -5) rec('피하기 (−5%p 이하)', g, j); else if (sc[j] <= -2) rec('피하기 (−2~−5%p)', g, j) }
}
console.log(`\n[검증] ${SPLIT.slice(0, 4)}년 이후 ${test.length}경기 · 칸별 점수 = 해당 흔적 효과 합 (효과 × n/(n+${SHR}))`);
for (const k of Object.keys(S).sort()) { const s = S[k]; if (k.startsWith('흔적 없음')) { console.log(`  ${k.padEnd(20)} ${s.n}경기`); continue }
  console.log(`  ${k.padEnd(20)} ${String(s.n).padStart(5)}칸  실제 ${(s.y / s.n * 100).toFixed(1)}% vs 배당 ${(s.p / s.n * 100).toFixed(1)}% → ${((s.y - s.p) / s.n * 100) >= 0 ? '+' : ''}${((s.y - s.p) / s.n * 100).toFixed(1)}%p`) }
