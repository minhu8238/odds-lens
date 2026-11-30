// 최종(일반/핸디/둘 다, 배당 ±0.06) × 배변 × 구매율 × 절삭·상승 방향 → 24개 조합
// 조합마다 비슷한 경기의 '배당 대비 차이'를 내고, 페이지와 같은 규칙(같은 쪽 비율 + 경기 수 가중 차이)으로 강함/보통/약함 판정
// 날짜순 검증: 그 날 이전 경기만 (FREEZE 지정 시 그 날짜 이전 경기만 비교 대상으로 고정)
const fs = require('fs'), zlib = require('zlib');
const pct = (o, t) => { const js = t ? [0, 1, 2] : [0, 2], s = js.reduce((a, j) => a + 1 / o[j], 0); return [0, 1, 2].map(j => js.includes(j) ? 1 / o[j] / s * 100 : 0) };
const OT = +process.env.OT || 0.06, VT = +process.env.VT || 7, MINN = 4, EVAL = process.env.EVAL || '20200101', FREEZE = process.env.FREEZE || '99999999';
const rd = f => zlib.gunzipSync(fs.readFileSync('data/history/' + f)).toString().split('\n').filter(Boolean).map(l => l.split(','));
function mkt(a, oi, of, ch, vo, lnI, ilI, rI) {
  const n = i => a[i] === '' ? NaN : +a[i], i0 = [n(oi), n(oi + 1), n(oi + 2)], f = [n(of), n(of + 1), n(of + 2)], v = [n(vo), n(vo + 1), n(vo + 2)];
  if (!(f[0] > 1 && f[2] > 1)) return null; const t = f[1] > 1, ini = i0[0] > 1 && i0[2] > 1 ? i0 : f, pf = pct(f, t), pi = pct(ini, t), vs = v.reduce((x, y) => x + (y || 0), 0);
  const ln = lnI == null ? null : n(lnI), il = ilI == null ? ln : (a[ilI] !== undefined && a[ilI] !== '' ? n(ilI) : ln);
  return { t, js: t ? [0, 1, 2] : [0, 2], f, pf, mv: n(ch) > 0 || (ln != null && ln !== il), v: vs > 50 ? v.map(x => (x || 0) / vs * 100) : null, dir: (t ? [0, 1, 2] : [0, 2]).map(j => { const d = pf[j] - pi[j]; return d > 0.3 ? 'C' : d < -0.3 ? 'R' : 'N' }).join(''), ln, r: n(rI) }
}
const COMBOS = []; for (const fin of ['N', 'H', 'NH']) for (let m = 0; m < 8; m++) COMBOS.push({ fin, mv: !!(m & 1), vo: !!(m & 2), dr: !!(m & 4) });
const GRADE = b => { const sh = b.pos / b.tot; return sh >= 0.95 && b.wres >= 15 ? 2 : sh >= 0.8 && b.wres >= 8 ? 1 : 0 }, GN = ['약함', '보통', '강함'];
for (const sp of (process.env.SP || 'soccer,basketball,baseball,volleyball').split(',')) {
  const G = [];
  for (const a of rd('pair_' + sp + '.csv.gz')) {
    const N = mkt(a, 5, 8, 11, 12, null, null, 26), H = mkt(a, 16, 19, 22, 23, 15, 28, 27);
    if (!N || !H || !N.v || !H.v) continue; if (![N, H].every(m => m.r >= 0 && m.r <= 2 && (m.t || m.r !== 1))) continue;
    G.push({ d: a[0].slice(0, 8), M: [N, H] })
  }
  G.sort((x, y) => x.d < y.d ? -1 : 1);
  // 일반 배당 색인 + 핸디(기준점·배당) 색인
  const IN = new Map(), IH = new Map(), kn = g => Math.round(g.M[0].f[0] / 0.05) + '|' + Math.round(g.M[0].f[2] / 0.05), kh = g => g.M[1].ln + '|' + Math.round(g.M[1].f[0] / 0.05) + '|' + Math.round(g.M[1].f[2] / 0.05), R = Math.ceil(OT / 0.05);
  const look = (I, pre, a, b) => { const out = []; for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const L = I.get(pre + (a + x) + '|' + (b + y)); if (L) for (const h of L) out.push(h) } return out };
  const nearO = (A, B) => A.t === B.t && A.js.every(j => Math.abs(A.f[j] - B.f[j]) <= OT + 1e-9);
  const ST = {}, rec = (k, m, j) => { const s = ST[k] || (ST[k] = { n: 0, hit: 0, exp: 0 }); s.n++; if (j < 0) return; s.exp += m.pf[j]; if (m.r === j) s.hit++ };
  let i = 0;
  while (i < G.length) {
    const d = G[i].d; let e = i; while (e < G.length && G[e].d === d) e++;
    if (d >= EVAL) for (let t = i; t < e; t++) {
      const g = G[t], [N, H] = g.M, per = d < '20250101' ? '~2024' : '2025~';
      const cN = look(IN, '', Math.round(N.f[0] / 0.05), Math.round(N.f[2] / 0.05)).filter(h => nearO(h.M[0], N));
      const cH = look(IH, H.ln + '|', Math.round(H.f[0] / 0.05), Math.round(H.f[2] / 0.05)).filter(h => h.M[1].ln === H.ln && nearO(h.M[1], H));
      const setH = new Set(cH);
      const per2 = [[], []]; // 시장별 조합 결과 [{n, res[j]}]
      for (const c of COMBOS) {
        const base = c.fin === 'N' ? cN : c.fin === 'H' ? cH : cN.filter(h => setH.has(h)), qs = c.fin === 'N' ? [0] : c.fin === 'H' ? [1] : [0, 1];
        const m = base.filter(h => qs.every(q => { const A = h.M[q], B = g.M[q]; return (!c.mv || A.mv === B.mv) && (!c.dr || A.dir === B.dir) && (!c.vo || B.js.every(j => Math.abs(A.v[j] - B.v[j]) <= VT)) }) && (!c.mv || (h.M[0].mv === N.mv && h.M[1].mv === H.mv)));
        if (m.length < MINN) continue;
        for (let q = 0; q < 2; q++) { const T = g.M[q]; if (m.some(h => h.M[q].t !== T.t)) continue; const res = {}; for (const j of T.js) { let k = 0, ex = 0; for (const h of m) { ex += h.M[q].pf[j]; if (h.M[q].r === j) k++ } res[j] = (k / m.length * 100) - ex / m.length } per2[q].push({ n: m.length, res }) }
      }
      for (let q = 0; q < 2; q++) {
        const T = g.M[q], L = per2[q]; let best = null;
        for (const j of T.js) { if (!L.length) break; const tot = L.length, pos = L.filter(x => x.res[j] > 0).length, w = L.reduce((s, x) => s + x.n, 0), wres = L.reduce((s, x) => s + x.n * x.res[j], 0) / w, ns = L.map(x => x.n).sort((a, b) => a - b), med = ns[ns.length >> 1], max = ns[ns.length - 1];
          if (wres <= 0 || pos / tot < 0.7) continue; const sc = wres * med / (med + 30); if (!best || sc > best.sc) best = { j, tot, pos, wres, med, max, sc } }
        let g2 = best ? GRADE(best) : -1; if (g2 === 2 && best.max < 8) g2 = 1; if (g2 === 0 && best.wres < 3) g2 = -1;
        const mk = ['일반', '핸디'][q], gn = g2 < 0 ? '없음' : GN[g2], big = best && best.max >= 30 ? '30+' : '30미만';
        for (const P of ['전체', per]) { rec(P + '|' + mk + '|' + gn, T, g2 < 0 ? -1 : best.j); if (g2 >= 1) { rec(P + '|' + mk + '|보통이상', T, best.j); if (P === '전체' && process.env.BRK) { const o = T.f[best.j], band = o < 1.6 ? '정배(~1.6)' : o < 2.3 ? '중간(1.6~2.3)' : o < 3.5 ? '역배(2.3~3.5)' : '고배당(3.5~)'; rec('칸|' + mk + '|' + ['승', '무', '패'][best.j], T, best.j); rec('배당대|' + mk + '|' + band, T, best.j) } rec(P + '|' + mk + '|보통이상 표본' + big, T, best.j) } }
      }
    }
    if (d < FREEZE) for (let t = i; t < e; t++) { const g = G[t], a = kn(g), b = kh(g); (IN.get(a) || IN.set(a, []).get(a)).push(g); (IH.get(b) || IH.set(b, []).get(b)).push(g) }
    i = e
  }
  console.log(`\n[${sp}] 경기 ${G.length} · ${EVAL.slice(0, 4)}~ ${FREEZE < '9' ? '(비교 대상 ' + FREEZE.slice(0, 4) + '년 전까지 고정)' : '날짜순'} · 24조합 · 배당 ±${OT} · 구매율 ±${VT}%p`);
  if (process.env.BRK) for (const k of Object.keys(ST).filter(k => /^(칸|배당대)\|/.test(k)).sort()) { const x = ST[k]; console.log(`  ${k.padEnd(22)} ${(x.hit / x.n * 100).toFixed(1)}% vs ${(x.exp / x.n).toFixed(1)}% → ${((x.hit - x.exp / 100) / x.n * 100).toFixed(1)}%p (${x.n})`) }
  for (const mk of ['일반', '핸디']) for (const gn of ['강함', '보통', '약함', '보통이상', '보통이상 표본30+', '보통이상 표본30미만', '없음']) {
    const f = P => { const s = ST[P + '|' + mk + '|' + gn]; if (!s) return '-'; if (gn === '없음') return s.n + '경기'; return `${(s.hit / s.n * 100).toFixed(1)}% vs ${(s.exp / s.n).toFixed(1)}% → ${((s.hit - s.exp / 100) / s.n * 100).toFixed(1)}%p (${s.n})` };
    const s = ST['전체|' + mk + '|' + gn]; if (!s) continue;
    console.log(`  ${mk} ${gn.padEnd(14)} ${f('전체').padEnd(40)} ~2024 ${f('~2024').padEnd(36)} 2025~ ${f('2025~')}`)
  }
}
