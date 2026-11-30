// 흔적 정의 (서버 측정 · 페이지 표시가 같은 코드를 씀) — 축구 일반 시장(승·무·패)
// 입력: 일반 최종/초기 배당, 일반 구매율, 핸디 최종/초기 배당, 핸디 최종/초기 기준점
(function (root) {
  const pct = (o, t) => { const js = t ? [0, 1, 2] : [0, 2], s = js.reduce((a, j) => a + 1 / o[j], 0); return [0, 1, 2].map(j => js.includes(j) ? 1 / o[j] / s * 100 : 0) };
  const LAB = ['승', '무', '패'];
  function prep(nf, ni, nv, hf, hi, ln, il) {
    if (!(nf && nf[0] > 1 && nf[1] > 1 && nf[2] > 1)) return null; // 3way만
    ni = ni && ni[0] > 1 && ni[1] > 1 && ni[2] > 1 ? ni : nf;
    const vs = (nv || []).reduce((a, b) => a + (+b || 0), 0); if (!(vs > 0)) return null;
    const pf = pct(nf, 1), pi = pct(ni, 1), dp = pf.map((x, j) => x - pi[j]), v = nv.map(x => (+x || 0) / vs * 100), sk = v.map((x, j) => x - pf[j]);
    let hdir = 0; // +1: 핸디가 홈 쪽으로, −1: 원정 쪽으로
    if (hf && hf[0] > 1 && hf[2] > 1) {
      hi = hi && hi[0] > 1 && hi[2] > 1 ? hi : hf; const h3 = hf[1] > 1, a = pct(hf, h3), b = pct(hi, h3), lm = (ln != null && il != null) ? ln - il : 0;
      hdir = lm !== 0 ? (lm < 0 ? 1 : -1) : (Math.abs(a[0] - b[0]) >= 1 ? Math.sign(a[0] - b[0]) : 0); var hline = lm !== 0
    }
    const fav = pf[0] >= pf[2] ? 0 : 2;
    return { nf, pf, pi, dp, v, sk, hdir, hline: typeof hline !== 'undefined' && hline, fav, dog: 2 - fav }
  }
  const money = s => s <= -5 ? '돈 적음' : s >= 15 ? '돈 몰림' : '돈 보통';
  // 흔적 목록: 해당하면 {id, j(가리키는 칸), txt}
  function detect(g) {
    const out = [], band = j => j === 1 ? '무' : g.nf[j] < 1.6 ? '정배' : g.nf[j] < 2.3 ? '중간' : '역배·고배당', size = d => d >= 8 ? '8%p+ 절삭' : d >= 2 ? '2~8%p 절삭' : d >= 1 ? '1~2%p 절삭' : d <= -8 ? '8%p+ 상승' : d <= -2 ? '2~8%p 상승' : d <= -1 ? '1~2%p 상승' : '거의 그대로';
    const hm = () => g.hdir === 0 ? '' : g.hline ? '기준점 이동' : '핸디 배당만', m4 = s => s <= -15 ? '돈 거의 없음' : s <= -5 ? '돈 적음' : s < 15 ? '돈 보통' : '돈 몰림';
    const add = (id, j, txt, sub) => out.push({ id, j, txt, sub: (sub || []).filter(Boolean).join(' · ') });
    for (const j of [0, 2]) {
      const s = j === 0 ? 1 : -1, cut = g.dp[j] >= 1, m = money(g.sk[j]), hd = g.hdir === s ? '같은쪽' : g.hdir === -s ? '반대' : '그대로';
      if (cut && m !== '돈 적음' && hd === '반대') add('A_' + (m === '돈 몰림' ? 'heavy' : 'mid'), j, `${LAB[j]} 절삭인데 ${m}이고 핸디는 반대쪽으로`, [band(j), size(g.dp[j]), hm()]);
      if (cut && m === '돈 적음' && hd === '같은쪽') add('B', j, `돈 적은 ${LAB[j]}${j === 0 ? '을' : '를'} 잘랐고 핸디도 같은 쪽`, [band(j), size(g.dp[j]), hm()]);
      if (cut && m === '돈 적음' && hd === '반대') add('C', j, `돈 적은 ${LAB[j]}${j === 0 ? '을' : '를'} 잘랐는데 핸디는 반대쪽`, [band(j), hm()]);
      const up = g.dp[j] <= -1;
      if (up && m === '돈 적음' && hd === '같은쪽') add('R1', j, `일반은 ${LAB[j]} 배당을 올렸는데 핸디는 ${LAB[j]} 쪽으로 (돈 적음)`, [band(j), size(g.dp[j]), hm()]);
      if (up && m !== '돈 몰림' && hd === '반대') add('R2', j, `일반도 ${LAB[j]} 배당을 올렸고 핸디도 반대쪽으로`, [band(j), size(g.dp[j]), hm()]);
      if (cut && m === '돈 적음' && hd === '그대로') add('B0', j, `돈 적은 ${LAB[j]}${j === 0 ? '을' : '를'} 잘랐고 핸디는 그대로`, [band(j), size(g.dp[j])]);
    }
    // 일반 배당 노배변: 핸디만 움직였으면 핸디가 간 쪽 / 반대쪽, 완전 노배변은 흔적 없음(검증에서 칸별 차이 0)
    const flat = g.dp.every(x => Math.abs(x) <= 0.3);
    if (flat) for (const j of [0, 2]) {
      const s = j === 0 ? 1 : -1;
      if (g.hdir === s && g.sk[j] < 15) add('N1', j, `일반 배당 그대로인데 핸디만 ${LAB[j]} 쪽으로 (${money(g.sk[j])})`, [band(j), m4(g.sk[j]), hm()]);
      if (g.hdir === -s) add('N2', j, `일반 배당 그대로인데 핸디는 ${LAB[j]} 반대쪽으로`, [band(j), m4(g.sk[j]), hm()]);
    }
    const dD = g.dp[1], dF = g.dp[g.fav];
    if (dD <= -0.3 && dF >= 0.3) add('D', g.fav, `무 배당 상승 + 정배(${LAB[g.fav]}) 절삭`, [band(g.fav), size(dF), size(dD).replace('상승', '무 상승')]);
    if (dD <= -0.3 && g.sk[1] >= 5) add('E', g.fav, `무 배당 상승 + 무에 돈 많음`, [band(g.fav), size(dD).replace('상승', '무 상승'), m4(g.sk[1]).replace('돈', '무 돈')]);
    if (dD >= 0.3 && g.sk[1] < 5) add('F', 1, `무에 돈이 ${g.sk[1] <= -5 ? '적은데' : '보통인데'} 무 절삭`, [size(dD).replace('절삭', '무 절삭'), g.sk[1] <= -5 ? '무 돈 적음' : '무 돈 보통']);
    for (const j of [0, 1, 2]) {
      if (g.nf[j] >= 3.5 && g.dp[j] >= 2) add('G', j, `고배당 ${LAB[j]}(${g.nf[j].toFixed(2)}) 절삭`, [j === 1 ? '무' : '승패', size(g.dp[j]), m4(g.sk[j])]);
      if (g.nf[j] < 1.6 && g.dp[j] >= 2) add('H', j, `정배 ${LAB[j]}(${g.nf[j].toFixed(2)}) 2%p 이상 절삭`, [g.nf[j] < 1.3 ? '1.3 미만' : '1.3~1.6', size(g.dp[j]), m4(g.sk[j])]);
    }
    return out
  }
  const flatAll = g => g.dp.every(x => Math.abs(x) <= 0.3) && g.hdir === 0;
  const api = { pct, prep, detect, LAB, flatAll };
  if (typeof module !== 'undefined') module.exports = api; else root.TRACES = api;
})(this);
