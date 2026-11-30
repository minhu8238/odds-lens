// 사용자 엑셀 조건 그대로: 일반 최종 승·무·패 ±0.06 + 일반 배변 여부 같음 + 핸디 최종 핸디승 ±0.06(같은 기준점)
// 날짜순(그 날 이전 경기만): 비슷한 경기에서 한쪽이 크게 쏠린 경우 → 그 경기 실제 결과 vs 배당
const fs = require('fs'), zlib = require('zlib');
const pct = o => { const s = 1 / o[0] + 1 / o[1] + 1 / o[2]; return o.map(x => 1 / x / s * 100) };
const OT = +process.env.OT || 0.06, EVAL = process.env.EVAL || '20200101', HL = process.env.HL !== '0';
const seen = new Set(), G = [];
for (const l of zlib.gunzipSync(fs.readFileSync('data/history/pair_soccer.csv.gz')).toString().split('\n')) {
  const a = l.split(','); if (a.length < 28) continue; const n = i => a[i] === '' ? NaN : +a[i];
  const nf = [n(8), n(9), n(10)], hf = [n(19), n(20), n(21)], r = n(26), k = a[0] + '|' + a[2] + '|' + a[3] + '|' + a[15];
  if (seen.has(k) || !nf.every(x => x > 1) || !(hf[0] > 1) || !(r >= 0 && r <= 2)) continue; seen.add(k);
  G.push({ d: a[0].slice(0, 8), dt: a[0], lg: a[1], h: a[2], aw: a[3], sc: a[4], hf, nf, pf: pct(nf), mv: n(11) > 0, h0: hf[0], ln: n(15), r, mk: a[0] + '|' + a[2] + '|' + a[3] })
}
G.sort((x, y) => x.d < y.d ? -1 : 1);
const IDX = new Map(), kk = g => Math.round(g.nf[0] / 0.05) + '|' + Math.round(g.nf[2] / 0.05), R = Math.ceil(OT / 0.05);
const S = {}, rec = (k, g, j) => { const s = S[k] || (S[k] = { n: 0, hit: 0, exp: 0 }); s.n++; s.exp += g.pf[j]; if (g.r === j) s.hit++ };
const done = new Set(), EXS = []; let i = 0;
while (i < G.length) {
  const d = G[i].d; let e = i; while (e < G.length && G[e].d === d) e++;
  if (d >= EVAL) for (let t = i; t < e; t++) {
    const g = G[t]; if (done.has(g.mk)) continue; done.add(g.mk); // 경기당 한 번 (첫 핸디 기준점)
    const a0 = Math.round(g.nf[0] / 0.05), b0 = Math.round(g.nf[2] / 0.05), m = [];
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const L = IDX.get((a0 + x) + '|' + (b0 + y)); if (L) for (const h of L) if ([0, 1, 2].every(j => Math.abs(h.nf[j] - g.nf[j]) <= OT + 1e-9) && h.mv === g.mv && (!HL || h.ln === g.ln) && Math.abs(h.h0 - g.h0) <= OT + 1e-9) m.push(h) }
    const n = m.length; if (n < 3) { rec('표본 3경기 미만', g, -1 === 0 ? 0 : 0); continue }
    let bj = -1, br = -1e9, ba = 0; for (const j of [0, 1, 2]) { const act = m.filter(h => h.r === j).length / n * 100, ex = m.reduce((s, h) => s + h.pf[j], 0) / n; if (act - ex > br) { br = act - ex; bj = j; ba = act } }
    const nb = n < 10 ? '3~9경기' : n < 30 ? '10~29경기' : '30경기+';
    const rb = br >= 40 ? '+40%p 이상' : br >= 25 ? '+25~40%p' : br >= 15 ? '+15~25%p' : br >= 5 ? '+5~15%p' : '+5%p 미만';
    rec(nb + ' · ' + rb, g, bj); if (process.env.EX && n < 10 && br >= 40) EXS.push({ g, n, bj, k: m.filter(h => h.r === bj).length, cnt: [0, 1, 2].map(j => m.filter(h => h.r === j).length) }); if (br >= 25) rec('[쏠림 +25%p 이상 전체]', g, bj); if (ba >= 80 && n >= 5) rec('[한쪽 80% 이상 · 5경기+]', g, bj)
  }
  for (let t = i; t < e; t++) { const k = kk(G[t]); (IDX.get(k) || IDX.set(k, []).get(k)).push(G[t]) }
  i = e
}
if (process.env.EX) { const L = ['승', '무', '패'], last = EXS.filter(x => x.g.d >= '20251001'); const pick = last.filter((_, i) => i % Math.max(1, Math.floor(last.length / 12)) === 0).slice(0, 12);
  console.log('2025-10 이후 해당', last.length, '경기 · 맞음', last.filter(x => x.g.r === x.bj).length, '· 배당상 평균', (last.reduce((s, x) => s + x.g.pf[x.bj], 0) / last.length).toFixed(1) + '%');
  for (const x of pick) { const g = x.g; console.log(`${g.dt.slice(0, 4)}-${g.dt.slice(4, 6)}-${g.dt.slice(6, 8)} ${g.dt.slice(8, 10)}:${g.dt.slice(10, 12)} | ${g.lg} | ${g.h} vs ${g.aw} | 일반 ${g.nf.join(' / ')} | 배변 ${g.mv ? 'O' : 'X'} | 핸디 ${g.ln > 0 ? '+' : ''}${g.ln} 핸승 ${g.h0} | 비슷한 경기 ${x.n}개: 승${x.cnt[0]} 무${x.cnt[1]} 패${x.cnt[2]} → ${L[x.bj]} 쏠림 (배당 ${g.pf[x.bj].toFixed(0)}%) | 실제 ${g.sc} ${g.r === x.bj ? '맞음' : '틀림'}`) } process.exit(0) }
console.log(`[축구] 엑셀 조건(일반 최종 3칸 ±${OT} + 일반 배변 여부 + 핸디승 최종 ±${OT}${HL ? ' · 같은 기준점' : ''}) · ${EVAL.slice(0, 4)}~ 날짜순`);
console.log('  비슷한 경기 수 · 가장 쏠린 쪽의 차이          → 그 경기에서 그 쪽이 실제로 나온 비율 vs 배당');
for (const k of Object.keys(S).sort()) { const s = S[k]; if (k.startsWith('표본')) continue; console.log(`  ${k.padEnd(26)} ${String(s.n).padStart(5)}경기  실제 ${(s.hit / s.n * 100).toFixed(1)}% vs 배당 ${(s.exp / s.n).toFixed(1)}% → ${((s.hit - s.exp / 100) / s.n * 100) >= 0 ? '+' : ''}${((s.hit - s.exp / 100) / s.n * 100).toFixed(1)}%p`) }
