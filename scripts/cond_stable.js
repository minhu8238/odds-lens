// 조건(배변 유무·구매율)에 진짜 정보가 있나: 조건으로 나눈 무리마다 ~2024와 2025~의 '배당 대비 차이'가 같은 방향인지
const fs=require('fs'),zlib=require('zlib');
const pct=(o,t)=>{const js=t?[0,1,2]:[0,2],s=js.reduce((a,j)=>a+1/o[j],0);return [0,1,2].map(j=>js.includes(j)?1/o[j]/s*100:0)};
for(const sp of ['soccer','basketball','baseball','volleyball']){const C={};
 for(const l of zlib.gunzipSync(fs.readFileSync('data/history/pair_'+sp+'.csv.gz')).toString().split('\n')){const a=l.split(',');if(a.length<28)continue;const n=i=>+a[i];
  const ni=[n(5),n(6),n(7)],nf=[n(8),n(9),n(10)],nv=[n(12),n(13),n(14)],r1=n(26),ln=n(15),ihc=a.length>=29&&a[28]!==''?n(28):ln;if(!(nf[0]>1&&nf[2]>1)||!(r1>=0))continue;
  const n3=nf[1]>1,vs=nv[0]+nv[1]+nv[2];if(!(vs>50)||!(ni[0]>1&&ni[2]>1))continue;const pf=pct(nf,n3),pi=pct(ni,n3),per=a[0]<'2025'?0:1;
  const mv=(n(11)>0?'일변':'일그대로')+'·'+(n(22)>0||ln!==ihc?'핸변':'핸그대로');
  for(const j of n3?[0,1,2]:[0,2]){const pb=Math.floor(pf[j]/10)*10,sk=nv[j]/vs*100-pf[j],mb=sk<=-5?'돈적음':sk<5?'돈비슷':sk<15?'돈많음':'돈몰림',y=r1===j?1:0,dp=pf[j]-pi[j],dr=dp>0.3?'절삭':dp<-0.3?'상승':'그대로';
   for(const k of ['A|'+pb,'B|'+pb+'|'+mv,'C|'+pb+'|'+mb,'D|'+pb+'|'+mv+'|'+mb,'E|'+pb+'|'+dr,'F|'+pb+'|'+dr+'|'+mb,'G|'+pb+'|'+mv+'|'+mb+'|'+dr]){const c=C[k]||(C[k]=[{n:0,y:0,p:0},{n:0,y:0,p:0}]);c[per].n++;c[per].y+=y;c[per].p+=pf[j]/100}}}
 console.log(`\n[${sp}] 무리마다 배당 대비 차이: ~2024 vs 2025~ (두 기간 모두 150칸 이상인 무리만)`);
 for(const [t,nm] of [['A','최종 확률대만'],['B','최종 + 배변'],['C','최종 + 구매율(돈 위치)'],['D','최종 + 배변 + 구매율'],['E','최종 + 방향'],['F','최종 + 방향 + 구매율'],['G','최종 + 배변 + 구매율 + 방향']]){
  const L=Object.entries(C).filter(([k,c])=>k.startsWith(t+'|')&&c[0].n>=150&&c[1].n>=150).map(([k,c])=>({k,a:(c[0].y-c[0].p)/c[0].n*100,b:(c[1].y-c[1].p)/c[1].n*100,w:Math.min(c[0].n,c[1].n)}));
  if(L.length<3){console.log(' '+nm+': 무리 부족');continue}
  const same=L.filter(x=>Math.sign(x.a)===Math.sign(x.b)).length,W=L.reduce((s,x)=>s+x.w,0),ma=L.reduce((s,x)=>s+x.w*x.a,0)/W,mb=L.reduce((s,x)=>s+x.w*x.b,0)/W;
  const cov=L.reduce((s,x)=>s+x.w*(x.a-ma)*(x.b-mb),0),va=L.reduce((s,x)=>s+x.w*(x.a-ma)**2,0),vb=L.reduce((s,x)=>s+x.w*(x.b-mb)**2,0);
  const big=L.filter(x=>Math.abs(x.a)>=3&&Math.sign(x.a)===Math.sign(x.b)).sort((p,q)=>q.w-p.w).slice(0,4).map(x=>x.k.split('|').slice(1).join(' ').replace(/^(\d+)/,'$1%대')+` ${x.a>0?'+':''}${x.a.toFixed(1)}→${x.b>0?'+':''}${x.b.toFixed(1)}`);
  console.log(` ${nm.padEnd(18)} 무리 ${String(L.length).padStart(3)} · 같은 방향 ${(same/L.length*100).toFixed(0)}% · 두 기간 상관 ${(cov/Math.sqrt(va*vb)).toFixed(2)}${big.length?' · 예: '+big.join(' / '):''}`)}}
