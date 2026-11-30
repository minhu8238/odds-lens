// 계단식 시트: ① 일반 최종 배당 ±0.06 → ③ 배변 유무(일반·핸디) → ④ 구매율 ±7%p(일반) → ② 핸디 최종 ±0.06(같은 기준점) → ⑤ 절삭·상승 방향(일반·핸디)
// 판정: 한쪽이 (10경기 이상인) 모든 단계에서 배당보다 더 나오고, 30경기 이상인 가장 깊은 단계에서 차이/운의폭 ≥2 → 강함, ≥1.5 → 보통
// 날짜순 검증 (그 날 이전 경기만, FREEZE 지정 시 그 날짜 전까지만 비교 대상)
const fs = require('fs'), zlib = require('zlib');
const pct = (o, t) => { const js = t ? [0, 1, 2] : [0, 2], s = js.reduce((a, j) => a + 1 / o[j], 0); return [0, 1, 2].map(j => js.includes(j) ? 1 / o[j] / s * 100 : 0) };
const OT = +process.env.OT || 0.06, VT = +process.env.VT || 7, EVAL = process.env.EVAL || '20200101', FREEZE = process.env.FREEZE || '99999999';
const SMIN = +process.env.SMIN || 10, JMIN = +process.env.JMIN || 30, ZS = +process.env.ZS || 2, ZM = +process.env.ZM || 1.5;
const rd = f => zlib.gunzipSync(fs.readFileSync('data/history/' + f)).toString().split('\n').filter(Boolean).map(l => l.split(','));
function mkt(a, oi, of, ch, vo, lnI, ilI, rI) {
  const n = i => a[i] === '' ? NaN : +a[i], i0 = [n(oi), n(oi + 1), n(oi + 2)], f = [n(of), n(of + 1), n(of + 2)], v = [n(vo), n(vo + 1), n(vo + 2)];
  if (!(f[0] > 1 && f[2] > 1)) return null; const t = f[1] > 1, ini = i0[0] > 1 && i0[2] > 1 ? i0 : f, pf = pct(f, t), pi = pct(ini, t), vs = v.reduce((x, y) => x + (y || 0), 0);
  const ln = lnI == null ? null : n(lnI), il = ilI == null ? ln : (a[ilI] !== undefined && a[ilI] !== '' ? n(ilI) : ln);
  return { t, js: t ? [0, 1, 2] : [0, 2], f, pf, mv: n(ch) > 0 || (ln != null && ln !== il), v: vs > 50 ? v.map(x => (x || 0) / vs * 100) : null, dir: (t ? [0, 1, 2] : [0, 2]).map(j => { const d = pf[j] - pi[j]; return d > 0.3 ? 'C' : d < -0.3 ? 'R' : 'N' }).join(''), ln, r: n(rI) }
}
const near = (A, B) => A.t === B.t && A.js.every(j => Math.abs(A.f[j] - B.f[j]) <= OT + 1e-9);
const STEPS = [
  ['①', (h, g) => true],
  ['③', (h, g) => h.M[0].mv === g.M[0].mv && h.M[1].mv === g.M[1].mv],
  ['④', (h, g) => g.M[0].js.every(j => Math.abs(h.M[0].v[j] - g.M[0].v[j]) <= VT)],
  ['②', (h, g) => h.M[1].ln === g.M[1].ln && near(h.M[1], g.M[1])],
  ['⑤', (h, g) => h.M[0].dir === g.M[0].dir && h.M[1].dir === g.M[1].dir]];
for (const sp of (process.env.SP || 'soccer,basketball,baseball,volleyball').split(',')) {
  const G = [];
  for (const a of rd('pair_' + sp + '.csv.gz')) {
    const N = mkt(a, 5, 8, 11, 12, null, null, 26), H = mkt(a, 16, 19, 22, 23, 15, 28, 27);
    if (!N || !H || !N.v || !H.v) continue; if (![N, H].every(m => m.r >= 0 && m.r <= 2 && (m.t || m.r !== 1))) continue;
    G.push({ d: a[0].slice(0, 8), M: [N, H] })
  }
  G.sort((x, y) => x.d < y.d ? -1 : 1);
  const IN = new Map(), R = Math.ceil(OT / 0.05), kn = g => Math.round(g.M[0].f[0] / 0.05) + '|' + Math.round(g.M[0].f[2] / 0.05);
  const ST = {}, rec = (k, m, j) => { const s = ST[k] || (ST[k] = { n: 0, hit: 0, exp: 0 }); s.n++; if (j < 0) return; s.exp += m.pf[j]; if (m.r === j) s.hit++ };
  const judgeStep = { }; let i = 0;
  while (i < G.length) {
    const d = G[i].d; let e = i; while (e < G.length && G[e].d === d) e++;
    if (d >= EVAL) for (let t = i; t < e; t++) {
      const g = G[t], [N] = g.M, per = d < '20250101' ? '~2024' : '2025~';
      const a0 = Math.round(N.f[0] / 0.05), b0 = Math.round(N.f[2] / 0.05); let cur = [];
      for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const L = IN.get((a0 + x) + '|' + (b0 + y)); if (L) for (const h of L) if (near(h.M[0], N)) cur.push(h) }
      const lev = []; // 단계별 남은 경기
      for (const [nm, f] of STEPS) { cur = cur.filter(h => f(h, g)); lev.push({ nm, m: cur }) }
      for (let q = 0; q < 2; q++) {
        const T = g.M[q], from = q === 0 ? 0 : 3; // 핸디는 ② 단계(4번째)부터
        const L = lev.slice(from).filter(l => l.m.length >= SMIN && l.m.every(h => h.M[q].t === T.t)); let best = null;
        for (const j of T.js) {
          const rs = L.map(l => { const n = l.m.length, k = l.m.filter(h => h.M[q].r === j).length, ex = l.m.reduce((s, h) => s + h.M[q].pf[j], 0) / n; const p = Math.min(0.97, Math.max(0.03, ex / 100)); return { nm: l.nm, n, res: k / n * 100 - ex, z: (k / n - ex / 100) / Math.sqrt(p * (1 - p) / n) } });
          if (!rs.length || !rs.every(r => r.res > 0)) continue;
          const J = [...rs].reverse().find(r => r.n >= JMIN); if (!J) continue;
          if (!best || J.z > best.z) best = { j, z: J.z, n: J.n, nm: J.nm }
        }
        const gn = !best ? '없음' : best.z >= ZS ? '강함' : best.z >= ZM ? '보통' : '약함', mk = ['일반', '핸디'][q];
        for (const P of ['전체', per]) { rec(P + '|' + mk + '|' + gn, T, best ? best.j : -1); if (best && best.z >= ZM) { rec(P + '|' + mk + '|보통이상', T, best.j); rec(P + '|' + mk + '|판정단계 ' + best.nm, T, best.j) } }
      }
    }
    if (d < FREEZE) for (let t = i; t < e; t++) { const k = kn(G[t]); (IN.get(k) || IN.set(k, []).get(k)).push(G[t]) }
    i = e
  }
  console.log(`\n[${sp}] 경기 ${G.length} · ${EVAL.slice(0, 4)}~ ${FREEZE < '9' ? '(비교 대상 ' + FREEZE.slice(0, 4) + '년 전까지 고정)' : '날짜순'} · 계단 ①③④②⑤ · 배당 ±${OT} · 판정 ${JMIN}경기+ · 강함 ${ZS}배 · 보통 ${ZM}배`);
  for (const mk of ['일반', '핸디']) for (const gn of ['강함', '보통', '약함', '보통이상', '판정단계 ①', '판정단계 ③', '판정단계 ④', '판정단계 ②', '판정단계 ⑤', '없음']) {
    const f = P => { const s = ST[P + '|' + mk + '|' + gn]; if (!s) return '-'; if (gn === '없음') return s.n + '경기'; return `${(s.hit / s.n * 100).toFixed(1)}% vs ${(s.exp / s.n).toFixed(1)}% → ${((s.hit - s.exp / 100) / s.n * 100).toFixed(1)}%p (${s.n})` };
    if (!ST['전체|' + mk + '|' + gn]) continue;
    console.log(`  ${mk} ${gn.padEnd(8)} ${f('전체').padEnd(38)} ~2024 ${f('~2024').padEnd(36)} 2025~ ${f('2025~')}`)
  }
}
