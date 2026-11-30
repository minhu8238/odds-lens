// 축구 3way 정보: (1) 무 배당의 모양 — 승·패 확률 차이가 같은 경기들 중 무가 평소보다 짠/후한 경기
// (2) 무 쪽 절삭·상승 × 정배 쪽 움직임. 결과 = 실제 − 배당 확률 (무 / 정배 / 역배), 두 기간 비교
// '평소 무 확률'은 그 경기 이전 연도까지의 데이터로만 계산 (미래 정보 없음)
const fs = require('fs'), zlib = require('zlib');
const pct = o => { const s = 1 / o[0] + 1 / o[1] + 1 / o[2]; return o.map(x => 1 / x / s * 100) };
const G = [];
for (const l of zlib.gunzipSync(fs.readFileSync('data/history/pair_soccer.csv.gz')).toString().split('\n')) {
  const a = l.split(','); if (a.length < 28) continue; const n = i => +a[i];
  const ni = [n(5), n(6), n(7)], nf = [n(8), n(9), n(10)], nv = [n(12), n(13), n(14)], r = n(26);
  if (!(nf.every(x => x > 1) && ni.every(x => x > 1)) || !(r >= 0 && r <= 2)) continue;
  const pf = pct(nf), pi = pct(ni), fav = pf[0] >= pf[2] ? 0 : 2, dog = 2 - fav, vs = nv[0] + nv[1] + nv[2];
  G.push({ y: a[0].slice(0, 4), pf, pi, fav, dog, gap: Math.abs(pf[0] - pf[2]), r, v: vs > 50 ? nv.map(x => x / vs * 100) : null })
}
// 연도별로: 그 해 이전 데이터로 '승·패 차이별 평소 무 확률' 표 → 이 경기 무 확률과의 차이
const years = [...new Set(G.map(g => g.y))].sort(), acc = {};
for (const y of years) {
  const T = {}; for (const k in acc) T[k] = acc[k].s / acc[k].n;
  for (const g of G) if (g.y === y) { const b = Math.floor(g.gap / 3); g.base = acc[b] && acc[b].n >= 200 ? T[b] : null }
  for (const g of G) if (g.y === y) { const b = Math.floor(g.gap / 3); (acc[b] = acc[b] || { s: 0, n: 0 }); acc[b].s += g.pf[1]; acc[b].n++ }
}
const S = {}, rec = (k, g) => { const per = g.y < '2025' ? 0 : 1; const s = S[k] || (S[k] = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]]); const t = s[per];
  t[0]++; t[1] += g.r === 1; t[2] += g.pf[1]; t[3] += g.r === g.fav; t[4] += g.pf[g.fav]; t[5] += g.r === g.dog; t[6] += g.pf[g.dog] };
const show = (title, keys) => { console.log('\n' + title); console.log('   구분                          경기수(~24/25~)   무: ~2024 / 2025~     정배: ~2024 / 2025~    역배: ~2024 / 2025~');
  for (const k of keys) { const s = S[k]; if (!s) continue; const f = (t, a, b) => t[0] ? ((t[a] - t[b] / 100) / t[0] * 100).toFixed(1).padStart(5) : '    -';
    console.log(`   ${k.padEnd(28)} ${String(s[0][0]).padStart(6)}/${String(s[1][0]).padEnd(6)}   ${f(s[0], 1, 2)} / ${f(s[1], 1, 2)}%p     ${f(s[0], 3, 4)} / ${f(s[1], 3, 4)}%p     ${f(s[0], 5, 6)} / ${f(s[1], 5, 6)}%p`) } };
const DB = d => d <= -2 ? '무 많이 후함(−2%p 이하)' : d <= -1 ? '무 조금 후함(−2~−1)' : d < 1 ? '무 평소 수준(±1)' : d < 2 ? '무 조금 짬(+1~+2)' : '무 많이 짬(+2%p 이상)';
const dirOf = d => d > 0.3 ? '절삭' : d < -0.3 ? '상승' : '그대로';
for (const g of G) {
  if (g.base == null) continue; const d = g.pf[1] - g.base, gb = g.gap < 15 ? '접전(차이 15%p 미만)' : g.gap < 35 ? '중간(15~35)' : '일방(35%p 이상)';
  rec('A|' + DB(d), g); rec('B|' + gb + ' · ' + DB(d), g);
  const dd = dirOf(g.pf[1] - g.pi[1]), fd = dirOf(g.pf[g.fav] - g.pi[g.fav]);
  rec('C|무 ' + dd + ' · 정배 ' + fd, g);
  rec('D|' + DB(d).split('(')[0] + ' · 무 ' + dd, g);
  if (g.v) { const sk = g.v[1] - g.pf[1]; rec('E|무 ' + dd + ' · 무 돈 ' + (sk <= -5 ? '적음' : sk >= 5 ? '많음' : '보통'), g) }
}
const K = p => Object.keys(S).filter(k => k.startsWith(p + '|')).sort();
show('(1) 무 배당의 모양: 승·패 차이가 같은 경기 대비 무가 짠가/후한가 (짬 = 오즈가 무를 평소보다 높게 봄)', K('A'));
show('(1-2) 경기 성격별', K('B'));
show('(2) 무 쪽 절삭·상승 × 정배 쪽 움직임 (초기→최종)', K('C'));
show('(3) 무 배당 모양 × 무 쪽 움직임', K('D'));
show('(4) 무 쪽 움직임 × 무에 몰린 돈', K('E'));
