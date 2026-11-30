// 최종배당 · 배변 유무 · 구매율 3가지만으로 비슷한 경기 찾기 → 날짜순 검증 (그 날 이전 경기만 사용)
// 고른 쪽 = 비슷한 경기에서 배당 확률보다 가장 많이 더 나온 칸. 적중률 − 이 경기 배당 확률로 평가 (수익 제외)
const fs = require('fs'), zlib = require('zlib');
const pct = (o, t) => { const js = t ? [0, 1, 2] : [0, 2], s = js.reduce((a, j) => a + 1 / o[j], 0); return [0, 1, 2].map(j => js.includes(j) ? 1 / o[j] / s * 100 : 0) };
const FREEZE = process.env.FREEZE || '99999999', PT = +process.env.PT || 2, VT = +process.env.VT || 7, EVAL = process.env.EVAL || '20200101';
const SETS = [['최종'], ['최종', '배변'], ['최종', '구매율'], ['최종', '방향'], ['최종', '방향', '구매율'], ['최종', '배변', '구매율'], ['최종', '배변', '구매율', '방향']];
const MINS = (process.env.MINS || '100').split(',').map(Number), RESS = [3, 6];
for (const sp of (process.env.SP || 'soccer,basketball,baseball,volleyball').split(',')) {
  const G = [];
  for (const l of zlib.gunzipSync(fs.readFileSync('data/history/pair_' + sp + '.csv.gz')).toString().split('\n')) {
    const a = l.split(','); if (a.length < 28) continue; const n = i => +a[i];
    const ni = [n(5), n(6), n(7)], nf = [n(8), n(9), n(10)], hf = [n(19), n(20), n(21)], nv = [n(12), n(13), n(14)], r1 = n(26), ln = n(15), ihc = a.length >= 29 && a[28] !== '' ? n(28) : ln;
    if (!(nf[0] > 1 && nf[2] > 1 && hf[0] > 1 && hf[2] > 1) || !(r1 >= 0 && r1 <= 2)) continue;
    const n3 = nf[1] > 1; if (!n3 && r1 === 1) continue; if (!(ni[0] > 1 && ni[2] > 1)) continue; const pf0 = pct(nf, n3), pi0 = pct(ni, n3), dir = (n3 ? [0, 1, 2] : [0, 2]).map(j => { const d = pf0[j] - pi0[j]; return d > 0.3 ? 'C' : d < -0.3 ? 'R' : 'N' }).join(''); const vs = nv[0] + nv[1] + nv[2]; if (!(vs > 50)) continue;
    G.push({ d: a[0].slice(0, 8), n3, dir, nf, pf: pct(nf, n3), hp: pct(hf, hf[1] > 1), ln, mvN: n(11) > 0, mvH: n(22) > 0 || ln !== ihc, v: nv.map(x => x / vs * 100), r1 })
  }
  G.sort((x, y) => x.d < y.d ? -1 : 1);
  const IDX = new Map(), B = 2, key = (a, b) => a + '|' + b, kk = g => [Math.floor(g.pf[0] / B), Math.floor(g.pf[2] / B)];
  const R = {}, rec = (k, g, j) => { const s = R[k] || (R[k] = { n: 0, hit: 0, exp: 0 }); s.n++; s.exp += g.pf[j]; if (g.r1 === j) s.hit++ };
  let i = 0;
  while (i < G.length) {
    const d = G[i].d; let e = i; while (e < G.length && G[e].d === d) e++;
    if (d >= EVAL) for (let t = i; t < e; t++) {
      const g = G[t], [a, b] = kk(g), js = g.n3 ? [0, 1, 2] : [0, 2], per = d < '20250101' ? '~2024' : '2025~';
      const cand = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) { const L = IDX.get(key(a + x, b + y)); if (L) for (const h of L) cand.push(h) }
      const base = cand.filter(h => h.n3 === g.n3 && js.every(j => Math.abs(h.pf[j] - g.pf[j]) <= PT));
      for (const S of SETS) {
        const m = base.filter(h => (!S[0].includes('핸디') || (h.ln === g.ln && [0, 1, 2].every(j => Math.abs(h.hp[j] - g.hp[j]) <= PT))) && (!S.includes('배변') || (h.mvN === g.mvN && h.mvH === g.mvH)) && (!S.includes('방향') || h.dir === g.dir) && (!S.includes('구매율') || js.every(j => Math.abs(h.v[j] - g.v[j]) <= VT)));
        let best = -1, br = -1e9; for (const j of js) { const act = m.filter(h => h.r1 === j).length / (m.length || 1) * 100, exp = m.reduce((s, h) => s + h.pf[j], 0) / (m.length || 1); if (act - exp > br) { br = act - exp; best = j } }
        const nm = S.join(' + ');
        for (const MN of MINS) for (const RS of RESS) if (m.length >= MN && br >= RS) { const k = `표본 ${MN}+ · 차이 ${RS}%p+`; rec('전체|' + nm + '|' + k, g, best); rec(per + '|' + nm + '|' + k, g, best) }
      }
    }
    if (d < FREEZE) for (let t = i; t < e; t++) { const k = key(...kk(G[t])); (IDX.get(k) || IDX.set(k, []).get(k)).push(G[t]) }
    i = e
  }
  console.log(`\n[${sp}] ${EVAL.slice(0, 4)}~ 날짜순 · 최종 내재확률 ±${PT}%p · 구매율 ±${VT}%p · 적중률 − 이 경기 배당 확률`);
  for (const S of SETS) { const nm = S.join(' + '); console.log(' ' + nm);
    for (const MN of MINS) for (const RS of RESS) { const k = `표본 ${MN}+ · 차이 ${RS}%p+`, f = P => { const s = R[P + '|' + nm + '|' + k]; return s ? `${((s.hit - s.exp / 100) / s.n * 100).toFixed(1).padStart(5)}%p(${s.n})` : '    -' };
      const s = R['전체|' + nm + '|' + k]; if (!s) continue;
      console.log(`   ${k.padEnd(18)} 픽 ${String(s.n).padStart(6)} 적중 ${(s.hit / s.n * 100).toFixed(1)}% 배당 ${(s.exp / s.n).toFixed(1)}% → ${f('전체')}  ~2024 ${f('~2024')}  2025~ ${f('2025~')}`) } }
}
