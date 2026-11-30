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
      hdir = lm !== 0 ? (lm < 0 ? 1 : -1) : (Math.abs(a[0] - b[0]) >= 1 ? Math.sign(a[0] - b[0]) : 0)
    }
    const fav = pf[0] >= pf[2] ? 0 : 2;
    return { nf, pf, pi, dp, v, sk, hdir, fav, dog: 2 - fav }
  }
  const money = s => s <= -5 ? '돈 적음' : s >= 15 ? '돈 몰림' : '돈 보통';
  // 흔적 목록: 해당하면 {id, j(가리키는 칸), txt}
  function detect(g) {
    const out = [], add = (id, j, txt) => out.push({ id, j, txt });
    for (const j of [0, 2]) {
      const s = j === 0 ? 1 : -1, cut = g.dp[j] >= 1, m = money(g.sk[j]), hd = g.hdir === s ? '같은쪽' : g.hdir === -s ? '반대' : '그대로';
      if (cut && m !== '돈 적음' && hd === '반대') add('A_' + (m === '돈 몰림' ? 'heavy' : 'mid'), j, `${LAB[j]} 절삭인데 ${m}이고 핸디는 반대쪽으로`);
      if (cut && m === '돈 적음' && hd === '같은쪽') add('B', j, `돈 적은 ${LAB[j]}${j === 0 ? '을' : '를'} 잘랐고 핸디도 같은 쪽`);
      if (cut && m === '돈 적음' && hd === '반대') add('C', j, `돈 적은 ${LAB[j]}${j === 0 ? '을' : '를'} 잘랐는데 핸디는 반대쪽`);
      if (cut && m === '돈 적음' && hd === '그대로') add('B0', j, `돈 적은 ${LAB[j]}${j === 0 ? '을' : '를'} 잘랐고 핸디는 그대로`);
    }
    // 일반 배당 노배변: 핸디만 움직였으면 핸디가 간 쪽 / 반대쪽, 완전 노배변은 흔적 없음(검증에서 칸별 차이 0)
    const flat = g.dp.every(x => Math.abs(x) <= 0.3);
    if (flat) for (const j of [0, 2]) {
      const s = j === 0 ? 1 : -1;
      if (g.hdir === s && g.sk[j] < 15) add('N1', j, `일반 배당 그대로인데 핸디만 ${LAB[j]} 쪽으로 (${money(g.sk[j])})`);
      if (g.hdir === -s) add('N2', j, `일반 배당 그대로인데 핸디는 ${LAB[j]} 반대쪽으로`);
    }
    const dD = g.dp[1], dF = g.dp[g.fav];
    if (dD <= -0.3 && dF >= 0.3) add('D', g.fav, `무 배당 상승 + 정배(${LAB[g.fav]}) 절삭`);
    if (dD <= -0.3 && g.sk[1] >= 5) add('E', g.fav, `무 배당 상승 + 무에 돈 많음`);
    if (dD >= 0.3 && g.sk[1] < 5) add('F', 1, `무에 돈이 ${g.sk[1] <= -5 ? '적은데' : '보통인데'} 무 절삭`);
    for (const j of [0, 1, 2]) {
      if (g.nf[j] >= 3.5 && g.dp[j] >= 2) add('G', j, `고배당 ${LAB[j]}(${g.nf[j].toFixed(2)}) 절삭`);
      if (g.nf[j] < 1.6 && g.dp[j] >= 2) add('H', j, `정배 ${LAB[j]}(${g.nf[j].toFixed(2)}) 2%p 이상 절삭`);
    }
    return out
  }
  const flatAll = g => g.dp.every(x => Math.abs(x) <= 0.3) && g.hdir === 0;
  const api = { pct, prep, detect, LAB, flatAll };
  if (typeof module !== 'undefined') module.exports = api; else root.TRACES = api;
})(this);
