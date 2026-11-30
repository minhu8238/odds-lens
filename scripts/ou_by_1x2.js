// 언오버 2.5 경기: 일반·핸디가 그린 경기 모양별로 언더가 배당보다 얼마나 더/덜 나오나 (실제 언더 − 배당 언더, ~2024 / 2025~)
const fs = require('fs'), zlib = require('zlib'), T = require('./tracesdef');
const rd = f => zlib.gunzipSync(fs.readFileSync('data/history/' + f)).toString().split('\n').filter(Boolean).map(l => l.split(','));
const key = a => a[0] + '|' + a[2] + '|' + a[3], OU = new Map(); for (const a of rd('oupair_soccer.csv.gz')) if (!OU.has(key(a))) OU.set(key(a), a);
const S = {}, rec = (k, per, hit, p) => { const q = S[k] || (S[k] = [[0, 0, 0], [0, 0, 0]]); const t = q[per]; t[0]++; t[1] += hit; t[2] += p };
const seen = new Set(); let n2 = 0, und = 0;
for (const a of rd('pair_soccer.csv.gz')) {
  const k = key(a); if (seen.has(k)) continue; const o = OU.get(k); if (!o) continue; const n = i => a[i] === '' ? NaN : +a[i], m = i => o[i] === '' ? NaN : +o[i];
  const ln = n(15), il = a.length >= 29 && a[28] !== '' ? n(28) : ln, r = n(26);
  const g = T.prep([n(8), n(9), n(10)], [n(5), n(6), n(7)], [n(12), n(13), n(14)], [n(19), n(20), n(21)], [n(16), n(17), n(18)], ln, il);
  const uf = [m(19), 0, m(21)], ur = m(27);
  if (!g || m(15) !== 2.5 || !(uf[0] > 1 && uf[2] > 1) || !(ur === 0 || ur === 2)) continue; seen.add(k); n2++;
  const per = a[0] < '2025' ? 0 : 1, pu = T.pct(uf, 0)[0] / 100, hit = ur === 0 ? 1 : 0; und += hit;
  const fp = g.pf[g.fav], fb = fp >= 65 ? '정배 강함(65%+)' : fp >= 50 ? '정배 중간(50~65%)' : '접전(50% 미만)';
  const dD = g.dp[1], dm = dD >= 0.3 ? '무 절삭' : dD <= -0.3 ? '무 상승' : '무 그대로';
  const fm = g.dp[g.fav] >= 1 ? '정배 절삭' : g.dp[g.fav] <= -1 ? '정배 상승' : '정배 그대로';
  const hs = g.fav === 0 ? 1 : -1, hm = g.hdir === 0 ? '핸디 그대로' : g.hdir === hs ? '핸디 정배 쪽' : '핸디 약팀 쪽';
  const dsk = g.sk[1], dmon = dsk >= 15 ? '무 돈 몰림' : dsk <= -5 ? '무 돈 적음' : '무 돈 보통';
  // 무 배당 모양: 같은 정배 강도 대비 무 확률 (높음 = 오즈가 무를 높게 봄)
  const dp = g.pf[1], dsh = dp >= 28 ? '무 확률 높음(28%+)' : dp >= 24 ? '무 확률 보통(24~28)' : '무 확률 낮음(24% 미만)';
  rec('A|' + fb, per, hit, pu); rec('B|' + dsh, per, hit, pu); rec('C|' + dm, per, hit, pu); rec('D|' + fm + ' · ' + hm, per, hit, pu);
  rec('E|' + dm + ' · ' + hm, per, hit, pu); rec('F|' + fb + ' · ' + dm, per, hit, pu); rec('G|' + dm + ' · ' + dmon, per, hit, pu); rec('H|' + fb + ' · ' + dsh, per, hit, pu);
}
console.log(`[축구] 언오버 2.5 경기 ${n2} · 실제 언더 ${(und / n2 * 100).toFixed(1)}% · 아래 숫자 = 실제 언더 − 배당 언더 (~2024 / 2025~)`);
const f = x => x[0] ? ((x[1] - x[2]) / x[0] * 100).toFixed(1).padStart(5) + `%p(${x[0]})` : '      -';
for (const [p, t] of [['A', '정배 강도'], ['B', '무 확률'], ['C', '무 움직임'], ['D', '정배 움직임 × 핸디 움직임'], ['E', '무 움직임 × 핸디 움직임'], ['F', '정배 강도 × 무 움직임'], ['G', '무 움직임 × 무 돈'], ['H', '정배 강도 × 무 확률']]) {
  console.log('\n' + t); for (const k of Object.keys(S).filter(k => k.startsWith(p + '|')).sort()) { const q = S[k]; if (q[0][0] + q[1][0] < 200) continue; console.log(`  ${k.slice(2).padEnd(34)} ${f(q[0])}  /  ${f(q[1])}`) } }
