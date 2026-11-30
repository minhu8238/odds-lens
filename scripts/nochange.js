// 노배변(일반 배당 변경 없음) 경기: 돈 위치 × 배당대 × 핸디 움직임별로 칸 결과 (실제 − 배당), 두 기간
const fs = require('fs'), zlib = require('zlib'), T = require('./tracesdef');
const seen = new Set(), S = {}; let all = 0, nc = 0;
for (const l of zlib.gunzipSync(fs.readFileSync('data/history/pair_soccer.csv.gz')).toString().split('\n')) {
  const a = l.split(','); if (a.length < 28) continue; const mk = a[0] + '|' + a[2] + '|' + a[3]; if (seen.has(mk)) continue; const n = i => a[i] === '' ? NaN : +a[i];
  const ln = n(15), il = a.length >= 29 && a[28] !== '' ? n(28) : ln, r = n(26);
  const g = T.prep([n(8), n(9), n(10)], [n(5), n(6), n(7)], [n(12), n(13), n(14)], [n(19), n(20), n(21)], [n(16), n(17), n(18)], ln, il);
  if (!g || !(r >= 0 && r <= 2) || !(n(12) + n(13) + n(14) > 50)) continue; seen.add(mk); all++;
  if (n(11) > 0 || g.dp.some(x => Math.abs(x) > 0.3)) continue; nc++;
  const per = a[0] < '2025' ? 0 : 1, hMoved = g.hdir !== 0;
  for (const j of [0, 1, 2]) {
    const s = g.sk[j], mb = s <= -15 ? '돈 거의 없음(−15 이하)' : s <= -5 ? '돈 적음(−15~−5)' : s < 5 ? '돈 비슷(±5)' : s < 15 ? '돈 많음(+5~+15)' : '돈 몰림(+15 이상)';
    const o = g.nf[j], band = j === 1 ? '무' : o < 1.6 ? '정배(~1.6)' : o < 2.3 ? '중간(1.6~2.3)' : o < 3.5 ? '역배(2.3~3.5)' : '고배당(3.5~)';
    const hs = j === 1 ? '' : g.hdir === 0 ? ' · 핸디 그대로' : g.hdir === (j === 0 ? 1 : -1) ? ' · 핸디 이쪽으로' : ' · 핸디 반대로';
    for (const k of ['A|' + mb, 'B|' + band + ' · ' + mb, 'C|' + (j === 1 ? '무' : '승·패') + hs + ' · ' + mb]) { const q = S[k] || (S[k] = [[0, 0, 0], [0, 0, 0]]); const t = q[per]; t[0]++; t[1] += r === j; t[2] += g.pf[j] / 100 }
  }
}
console.log(`[축구] 전체 ${all}경기 중 일반 배당 노배변 ${nc}경기 (${(nc / all * 100).toFixed(0)}%) · 칸별 실제 − 배당 (~2024 / 2025~)`);
const show = (t, p) => { console.log('\n' + t); for (const k of Object.keys(S).filter(k => k.startsWith(p + '|')).sort()) { const q = S[k], f = x => x[0] ? ((x[1] - x[2]) / x[0] * 100).toFixed(1).padStart(5) + `%p(${x[0]})` : '   -'; if (q[0][0] + q[1][0] < 150) continue; console.log(`  ${k.slice(2).padEnd(40)} ${f(q[0])}  /  ${f(q[1])}`) } };
show('(1) 돈 위치만', 'A'); show('(2) 배당대 × 돈 위치', 'B'); show('(3) 핸디 움직임 × 돈 위치', 'C');
