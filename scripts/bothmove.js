// 일반·핸디 둘 다 움직인 경기: 승·패 칸별로 (일반 절삭/상승) × 돈 위치 × 핸디 같은쪽/반대 → 실제 − 배당, 두 기간
const fs = require('fs'), zlib = require('zlib'), T = require('./tracesdef');
const seen = new Set(), S = {}; let all = 0, both = 0;
for (const l of zlib.gunzipSync(fs.readFileSync('data/history/pair_soccer.csv.gz')).toString().split('\n')) {
  const a = l.split(','); if (a.length < 28) continue; const mk = a[0] + '|' + a[2] + '|' + a[3]; if (seen.has(mk)) continue; const n = i => a[i] === '' ? NaN : +a[i];
  const ln = n(15), il = a.length >= 29 && a[28] !== '' ? n(28) : ln, r = n(26);
  const g = T.prep([n(8), n(9), n(10)], [n(5), n(6), n(7)], [n(12), n(13), n(14)], [n(19), n(20), n(21)], [n(16), n(17), n(18)], ln, il);
  if (!g || !(r >= 0 && r <= 2) || !(n(12) + n(13) + n(14) > 50)) continue; seen.add(mk); all++;
  if (g.dp.every(x => Math.abs(x) <= 0.3) || g.hdir === 0) continue; both++;
  const per = a[0] < '2025' ? 0 : 1;
  for (const j of [0, 2]) {
    const s = j === 0 ? 1 : -1, d = g.dp[j], mv = d >= 1 ? '절삭' : d <= -1 ? '상승' : '거의 그대로'; const sk = g.sk[j];
    const mb = sk <= -5 ? '돈 적음' : sk >= 15 ? '돈 몰림' : '돈 보통', hd = g.hdir === s ? '핸디 같은 쪽' : '핸디 반대';
    const k = `${mv} · ${mb} · ${hd}`; const q = S[k] || (S[k] = [[0, 0, 0], [0, 0, 0]]); const t = q[per]; t[0]++; t[1] += r === j; t[2] += g.pf[j] / 100
  }
}
console.log(`[축구] 일반·핸디 둘 다 움직인 경기 ${both} / ${all} (${(both / all * 100).toFixed(0)}%) · 승·패 칸: 실제 − 배당 (~2024 / 2025~)`);
const f = x => x[0] ? ((x[1] - x[2]) / x[0] * 100).toFixed(1).padStart(5) + `%p(${x[0]})` : '      -';
for (const k of Object.keys(S).sort()) { const q = S[k]; console.log(`  ${k.padEnd(28)} ${f(q[0])}  /  ${f(q[1])}`) }
