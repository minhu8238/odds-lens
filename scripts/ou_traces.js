// 축구 언오버: (1) 언오버 자체 흔적 → 언오버 결과  (2) 언오버 움직임 × 승무패 움직임 → 무/정배 결과
// 언오버 칸: 0 = 언더, 2 = 오버. 실제 − 배당 (~2024 / 2025~)
const fs = require('fs'), zlib = require('zlib'), T = require('./tracesdef');
const rd = f => zlib.gunzipSync(fs.readFileSync('data/history/' + f)).toString().split('\n').filter(Boolean).map(l => l.split(','));
const key = a => a[0] + '|' + a[2] + '|' + a[3], OU = new Map(); for (const a of rd('oupair_soccer.csv.gz')) if (!OU.has(key(a))) OU.set(key(a), a);
const S = {}, rec = (k, per, hit, p) => { const q = S[k] || (S[k] = [[0, 0, 0], [0, 0, 0]]); const t = q[per]; t[0]++; t[1] += hit; t[2] += p };
const seen = new Set(); let n2 = 0;
for (const a of rd('pair_soccer.csv.gz')) {
  const k = key(a); if (seen.has(k)) continue; const o = OU.get(k); if (!o) continue; const n = i => a[i] === '' ? NaN : +a[i], m = i => o[i] === '' ? NaN : +o[i];
  const ln = n(15), il = a.length >= 29 && a[28] !== '' ? n(28) : ln, r = n(26);
  const g = T.prep([n(8), n(9), n(10)], [n(5), n(6), n(7)], [n(12), n(13), n(14)], [n(19), n(20), n(21)], [n(16), n(17), n(18)], ln, il);
  const uf = [m(19), 0, m(21)], ui = [m(16), 0, m(18)], uv = [m(23), 0, m(25)], ur = m(27), uln = m(15), uil = o.length >= 29 && o[28] !== '' ? m(28) : uln;
  if (!g || !(r >= 0 && r <= 2) || !(uf[0] > 1 && uf[2] > 1) || !(ur === 0 || ur === 2)) continue; seen.add(k); n2++;
  const per = a[0] < '2025' ? 0 : 1, uiv = ui[0] > 1 && ui[2] > 1 ? ui : uf, pf = T.pct(uf, 0), pi = T.pct(uiv, 0), vs = uv[0] + uv[2];
  const lm = uln - uil; // 기준점 상승 = 골 더 많이 봄 (오버 쪽)
  const udir = lm > 0 ? '오버' : lm < 0 ? '언더' : pf[2] - pi[2] >= 1 ? '오버' : pf[0] - pi[0] >= 1 ? '언더' : '그대로';
  const how = lm !== 0 ? '기준점 이동' : udir === '그대로' ? '' : '배당만';
  // (1) 언오버 자체: 움직인 쪽 칸의 결과, 그 칸 돈 위치별
  for (const j of [0, 2]) {
    const sk = vs > 50 ? uv[j] / vs * 100 - pf[j] : 0, mb = sk <= -5 ? '돈 적음' : sk >= 15 ? '돈 몰림' : '돈 보통', side = j === 0 ? '언더' : '오버';
    const mv = udir === '그대로' ? '안 움직임' : udir === side ? '이쪽으로 움직임' : '반대로 움직임';
    rec(`A|${side} · ${mv}${how && mv !== '안 움직임' ? '(' + how + ')' : ''} · ${mb}`, per, ur === j, pf[j] / 100)
  }
  // (2) 승무패와 엮기: 언오버 방향 × 무 움직임 → 무 결과 / 정배 결과
  const dD = g.dp[1], dmv = dD >= 0.3 ? '무 절삭' : dD <= -0.3 ? '무 상승' : '무 그대로', fmv = g.dp[g.fav] >= 1 ? '정배 절삭' : g.dp[g.fav] <= -1 ? '정배 상승' : '정배 그대로';
  rec(`B|언오 ${udir} · ${dmv} → 무`, per, r === 1, g.pf[1] / 100);
  rec(`C|언오 ${udir} · ${fmv} → 정배`, per, r === g.fav, g.pf[g.fav] / 100);
}
console.log(`[축구] 일반+언오버 엮인 경기 ${n2} · 실제 − 배당 (~2024 / 2025~)`);
const f = x => x[0] ? ((x[1] - x[2]) / x[0] * 100).toFixed(1).padStart(5) + `%p(${x[0]})` : '      -';
for (const [p, t] of [['A', '(1) 언오버 자체: 움직임 × 돈 위치 → 그 칸'], ['B', '(2) 언오버 방향 × 무 움직임 → 무'], ['C', '(3) 언오버 방향 × 정배 움직임 → 정배']]) {
  console.log('\n' + t); for (const k of Object.keys(S).filter(k => k.startsWith(p + '|')).sort()) { const q = S[k]; if (q[0][0] + q[1][0] < 150) continue; console.log(`  ${k.slice(2).padEnd(40)} ${f(q[0])}  /  ${f(q[1])}`) } }
