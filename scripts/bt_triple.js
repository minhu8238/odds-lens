// 일반 + 핸디 + 언오 세 시장을 엮은 경기만 사용. 조건(최종·배변·구매율·방향)을 세 시장 모두에 동시에 걸고
// 일반·핸디·언오 결과를 각각 날짜순으로 검증 (그 날 이전 경기만). 평가 = 적중률 − 이 경기 배당 확률
const fs = require('fs'), zlib = require('zlib');
const pct = (o, t) => { const js = t ? [0, 1, 2] : [0, 2], s = js.reduce((a, j) => a + 1 / o[j], 0); return [0, 1, 2].map(j => js.includes(j) ? 1 / o[j] / s * 100 : 0) };
const OT = +process.env.OT || 0, NOOU = !!process.env.NOOU, FREEZE = process.env.FREEZE || '99999999', PT = +process.env.PT || 2, VT = +process.env.VT || 7, EVAL = process.env.EVAL || '20200101';
const SETS = process.env.SETS === 'all' ? [['최종', '배변', '구매율', '방향']] : [['최종'], ['최종', '배변'], ['최종', '구매율'], ['최종', '방향'], ['최종', '배변', '구매율'], ['최종', '배변', '구매율', '방향']];
const MINS = (process.env.MINS || '30,100').split(',').map(Number), RESS = (process.env.RESS || '3,6').split(',').map(Number), MK = ['일반', '핸디', '언오'];
const rd = f => zlib.gunzipSync(fs.readFileSync('data/history/' + f)).toString().split('\n').filter(Boolean).map(l => l.split(','));
function mkt(a, oi, of, ch, vo, lnI, ilI, rI) { // 한 시장 정보
  const n = i => a[i] === '' ? NaN : +a[i], i0 = [n(oi), n(oi + 1), n(oi + 2)], f = [n(of), n(of + 1), n(of + 2)], v = [n(vo), n(vo + 1), n(vo + 2)];
  if (!(f[0] > 1 && f[2] > 1)) return null; const t = f[1] > 1, ini = i0[0] > 1 && i0[2] > 1 ? i0 : f, pf = pct(f, t), pi = pct(ini, t), vs = v.reduce((x, y) => x + (y || 0), 0);
  const ln = lnI == null ? null : n(lnI), il = ilI == null ? ln : (a[ilI] !== undefined && a[ilI] !== '' ? n(ilI) : ln);
  return { t, f, pf, mv: n(ch) > 0 || (ln != null && ln !== il), v: vs > 50 ? v.map(x => (x || 0) / vs * 100) : null, dir: (t ? [0, 1, 2] : [0, 2]).map(j => { const d = pf[j] - pi[j]; return d > 0.3 ? 'C' : d < -0.3 ? 'R' : 'N' }).join(''), ln, r: n(rI) }
}
for (const sp of (process.env.SP || 'soccer,basketball,baseball,volleyball').split(',')) {
  const sameLine = sp === 'soccer' || sp === 'baseball', k = a => a[0] + '|' + a[2] + '|' + a[3], OU = new Map();
  for (const a of rd('oupair_' + sp + '.csv.gz')) OU.set(k(a), a);
  const G = [];
  for (const a of rd('pair_' + sp + '.csv.gz')) {
    const o = NOOU ? null : OU.get(k(a)); if (!o && !NOOU) continue;
    const N = mkt(a, 5, 8, 11, 12, null, null, 26), H = mkt(a, 16, 19, 22, 23, 15, 28, 27), U = NOOU ? null : mkt(o, 16, 19, 22, 23, 15, 28, 27);
    const MM = NOOU ? [N, H] : [N, H, U]; if (MM.some(m => !m || !m.v)) continue; if (!MM.every(m => m.r >= 0 && m.r <= 2 && (m.t || m.r !== 1))) continue;
    G.push({ d: a[0].slice(0, 8), M: MM })
  }
  G.sort((x, y) => x.d < y.d ? -1 : 1);
  const IDX = new Map(), key = (a, b) => a + '|' + b, kk = g => OT ? [Math.round(g.M[0].f[0] / 0.05), Math.round(g.M[0].f[2] / 0.05)] : [Math.floor(g.M[0].pf[0] / 2), Math.floor(g.M[0].pf[2] / 2)], RAD = OT ? Math.ceil(OT / 0.05) : 1;
  const near = (h, g, q) => { const a = h.M[q], b = g.M[q]; if (a.t !== b.t) return false; if (q > 0 && sameLine && a.ln !== b.ln) return false; return OT ? (a.t ? [0, 1, 2] : [0, 2]).every(j => Math.abs(a.f[j] - b.f[j]) <= OT + 1e-9) : [0, 1, 2].every(j => Math.abs(a.pf[j] - b.pf[j]) <= PT) };
  const R = {}, rec = (kk2, m, j) => { const s = R[kk2] || (R[kk2] = { n: 0, hit: 0, exp: 0 }); s.n++; s.exp += m.pf[j]; if (m.r === j) s.hit++ };
  let i = 0;
  while (i < G.length) {
    const d = G[i].d; let e = i; while (e < G.length && G[e].d === d) e++;
    if (d >= EVAL) for (let t = i; t < e; t++) {
      const g = G[t], [a, b] = kk(g), per = d < '20250101' ? '~2024' : '2025~';
      const cand = []; for (let x = -RAD; x <= RAD; x++) for (let y = -RAD; y <= RAD; y++) { const L = IDX.get(key(a + x, b + y)); if (L) for (const h of L) cand.push(h) }
      const QS = NOOU ? [0, 1] : [0, 1, 2]; const base = cand.filter(h => QS.every(q => near(h, g, q)));
      for (const S of SETS) {
        const m = base.filter(h => QS.every(q => (!S.includes('배변') || h.M[q].mv === g.M[q].mv) && (!S.includes('방향') || h.M[q].dir === g.M[q].dir) && (!S.includes('구매율') || [0, 1, 2].every(j => Math.abs(h.M[q].v[j] - g.M[q].v[j]) <= VT))));
        const nm = S.join(' + ');
        for (const q of QS) {
          const T = g.M[q], js = T.t ? [0, 1, 2] : [0, 2]; let best = -1, br = -1e9;
          for (const j of js) { const act = m.filter(h => h.M[q].r === j).length / (m.length || 1) * 100, exp = m.reduce((s, h) => s + h.M[q].pf[j], 0) / (m.length || 1); if (act - exp > br) { br = act - exp; best = j } }
          for (const MN of MINS) for (const RS of RESS) if (m.length >= MN && br >= RS) { const kk3 = MK[q] + '|' + nm + '|' + MN + '|' + RS; rec('전체|' + kk3, T, best); rec(per + '|' + kk3, T, best) }
        }
      }
    }
    if (d < FREEZE) for (let t = i; t < e; t++) { const kx = key(...kk(G[t])); (IDX.get(kx) || IDX.set(kx, []).get(kx)).push(G[t]) }
    i = e
  }
  console.log(`\n[${sp}] 세 시장 엮인 경기 ${G.length} · ${EVAL.slice(0, 4)}~ 날짜순 · ${OT ? '배당 ±' + OT : '확률 ±' + PT + '%p'}${sameLine ? ' · 핸디·언오 같은 기준점' : ' · 기준점 무관(확률만)'} · 구매율 ±${VT}%p`);
  const f = P => { const s = R[P]; return s ? `${((s.hit - s.exp / 100) / s.n * 100).toFixed(1).padStart(5)}%p(${s.n})` : '      -' };
  for (let q = 0; q < (NOOU ? 2 : 3); q++) { console.log(' ◆ ' + MK[q] + ' 결과');
    for (const S of SETS) { const nm = S.join(' + ');
      const parts = []; for (const MN of MINS) for (const RS of RESS) { const kk3 = MK[q] + '|' + nm + '|' + MN + '|' + RS; if (R['전체|' + kk3]) parts.push(`${MN}+/${RS}%p ${f('전체|' + kk3)} [${f('~2024|' + kk3).trim()} · ${f('2025~|' + kk3).trim()}]`) }
      if (parts.length) console.log(`   ${nm.padEnd(22)} ${parts.join('   ')}`) } }
}
