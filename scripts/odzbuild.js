// 오즈 의도 모델 학습 → data/odz.json (하루 한 번만 다시 학습)
const fs=require('fs'),zlib=require('zlib'),path=require('path'),F=require('./odzfeat');
const OUT='data/odz.json',ITER=+process.env.ITER||300;
// 종목별 설정 (날짜순 검증에서 더 나았던 쪽): ver 2 = 과정 단서 추가판
const CFG={soccer:{ver:2,L2:300},basketball:{ver:2,L2:300},baseball:{ver:1,L2:300},volleyball:{ver:1,L2:100}};
const old=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT,'utf8')):null;
if(old&&!process.env.FORCE&&Date.now()-Date.parse(old.trained)<20*3600e3){console.log('오즈 모델: 오늘 이미 학습함');process.exit(0)}
// 날짜순 검증 결과 (scripts/odzmodel.js V=ver L2=.., 2020~, 뉴턴법으로 수렴, 모델이 배당보다 +4%p 이상 본 쪽)
const CHECK={soccer:'검증 2,746픽 +3.7%p (2025~ +5.6%p)',basketball:'검증 685픽 +3.1%p (2025~ +8.9%p, 2024까지 +1.4%p)',baseball:'검증 181픽 +2.7%p · 표본 적음',volleyball:'검증 374픽 +3.7%p (2025~ −0.6%p)'};
let idx={};try{idx=JSON.parse(fs.readFileSync('data/history_new/index.json','utf8'))}catch(e){}
const res={trained:new Date().toISOString(),sports:{}};
for(const sp of ['soccer','basketball','baseball','volleyball']){const {ver,L2}=CFG[sp];
 const lines=zlib.gunzipSync(fs.readFileSync(`data/history/pair_${sp}.csv.gz`)).toString().split('\n');
 for(const rd of idx[sp]||[]){const f=path.join('data/history_new',String(rd),`pair_${sp}.csv`);if(fs.existsSync(f))lines.push(...fs.readFileSync(f,'utf8').split('\n'))}
 const rows=[],KI=new Map(),kid=k=>{if(!KI.has(k))KI.set(k,KI.size);return KI.get(k)};
 for(const l of lines){const a=l.split(',');if(a.length<28)continue;const n=i=>a[i]===''?NaN:+a[i];
  const nf=[n(8),n(9),n(10)],r1=n(26),ln=n(15),ihc=a.length>=29&&a[28]!==''?n(28):ln;if(!(r1>=0&&r1<=2))continue;
  const hf=[n(19),n(20),n(21)],hi=[n(16),n(17),n(18)];if(!(hf[0]>1&&hf[2]>1&&hi[0]>1&&hi[2]>1))continue;
  const g=F.prep(nf,[n(5),n(6),n(7)],[n(12),n(13),n(14)],hf,hi,ln,ihc,n(11),n(22),[n(23),n(24),n(25)]);if(!g||!(n(12)+n(13)+n(14)>50))continue;if(!g.n3&&r1===1)continue;
  for(const j of g.n3?[0,1,2]:[0,2])rows.push({off:F.off(g,j),f:F.keys(g,j,ver).map(kid),y:r1===j?1:0})}
 const w=new Float64Array(KI.size),it=F.fit(rows,w,L2);
 const W={};for(const [k,i] of KI)if(Math.abs(w[i])>=0.0005)W[k]=+w[i].toFixed(4);
 res.sports[sp]={n:rows.length,ver,check:CHECK[sp],w:W};console.log(`오즈 모델 ${sp}: 반복 ${it} · ${rows.length}칸 학습, 가중치 ${Object.keys(W).length}개`)}
fs.writeFileSync(OUT,JSON.stringify(res));
