// 절삭 범위 자동 판단: 잘린 칸(배당 하락)의 확률 이동량(%p)을 0.5%p 단위로 쪼갠 뒤
// 결과(실제 - 최종배당 확률)가 통계적으로 다르지 않은 이웃 칸끼리 합침
const fs=require('fs'),zlib=require('zlib');
const pct=(o,t)=>{const js=t?[0,1,2]:[0,2],s=js.reduce((a,j)=>a+1/o[j],0);return [0,1,2].map(j=>js.includes(j)?1/o[j]/s*100:0)};
const STEP=0.5,MAXB=24,Z=+process.env.Z||2;
for(const sp of ['soccer','basketball','baseball','volleyball']){
 const B={};const add=(k,b,p,hit,odd,per)=>{const K=k+'|'+b;const s=B[K]||(B[K]={n:0,hit:0,exp:0,v:0,ret:0,a:{n:0,hit:0,exp:0},z:{n:0,hit:0,exp:0}});s.n++;s.hit+=hit;s.exp+=p;s.v+=p*(1-p);s.ret+=hit?odd:0;const q=per?s.z:s.a;q.n++;q.hit+=hit;q.exp+=p};
 for(const l of zlib.gunzipSync(fs.readFileSync('data/history/pair_'+sp+'.csv.gz')).toString().split('\n')){const a=l.split(',');if(a.length<28)continue;const n=i=>+a[i];
  const ni=[n(5),n(6),n(7)],nf=[n(8),n(9),n(10)],r1=n(26);if(!(nf[0]>1&&nf[2]>1&&ni[0]>1&&ni[2]>1)||!(r1>=0))continue;
  const n3=nf[1]>1,pf=pct(nf,n3),pi=pct(ni,n3),per=a[0]>='20250101';
  for(const j of n3?[0,1,2]:[0,2]){const dp=pf[j]-pi[j];if(nf[j]>=ni[j]||dp<=0)continue;
   const band=nf[j]<1.6?'정배(~1.6)':nf[j]<2.3?'중간(1.6~2.3)':nf[j]<3.5?'역배(2.3~3.5)':'고배당(3.5~)';
   const b=Math.min(MAXB,Math.floor(dp/STEP));add('전체',b,pf[j]/100,r1===j?1:0,nf[j],per);add(band,b,pf[j]/100,r1===j?1:0,nf[j],per)}}
 console.log(`\n========== [${sp}] 잘린 칸: 확률이 몇 %p 옮겨졌나 → 실제가 최종배당보다 몇 %p 더 나왔나`);
 for(const k of ['전체','정배(~1.6)','중간(1.6~2.3)','역배(2.3~3.5)','고배당(3.5~)']){
  let segs=[];for(let b=0;b<=MAXB;b++){const s=B[k+'|'+b];if(s)segs.push({lo:b,hi:b,...JSON.parse(JSON.stringify(s))})}
  if(!segs.length)continue;
  const m=(x,y)=>({lo:x.lo,hi:y.hi,n:x.n+y.n,hit:x.hit+y.hit,exp:x.exp+y.exp,v:x.v+y.v,ret:x.ret+y.ret,a:{n:x.a.n+y.a.n,hit:x.a.hit+y.a.hit,exp:x.a.exp+y.a.exp},z:{n:x.z.n+y.z.n,hit:x.z.hit+y.z.hit,exp:x.z.exp+y.z.exp}});
  // 작은 칸(<150)은 먼저 이웃과 합침
  let ch=true;while(ch){ch=false;for(let i=0;i<segs.length;i++)if(segs[i].n<150&&segs.length>1){const jx=i===segs.length-1?i-1:(i===0?1:(segs[i-1].n<segs[i+1].n?i-1:i+1));const[x,y]=jx<i?[segs[jx],segs[i]]:[segs[i],segs[jx]];segs.splice(Math.min(i,jx),2,m(x,y));ch=true;break}}
  // 결과 차이가 Z 미만인 이웃끼리 합침 (가장 비슷한 쌍부터)
  const r=s=>(s.hit-s.exp)/s.n,se=s=>Math.sqrt(s.v)/s.n;
  while(segs.length>1){let bi=-1,bz=1e9;for(let i=0;i<segs.length-1;i++){const z=Math.abs(r(segs[i])-r(segs[i+1]))/Math.hypot(se(segs[i]),se(segs[i+1]));if(z<bz){bz=z;bi=i}}if(bz>=Z)break;segs.splice(bi,2,m(segs[bi],segs[bi+1]))}
  console.log(` -- ${k}`);
  for(const s of segs){const lo=(s.lo*STEP).toFixed(1),hi=s.hi>=MAXB?'∞':((s.hi+1)*STEP).toFixed(1);const f=q=>q.n?((q.hit-q.exp)/q.n*100).toFixed(1).padStart(5)+'%p('+q.n+')':'-';
   console.log(`   ${(lo+'~'+hi+'%p').padEnd(12)} ${String(s.n).padStart(6)}경기  차이 ${((s.hit-s.exp)/s.n*100).toFixed(1).padStart(5)}%p ±${(se(s)*100).toFixed(1)}  수익 ${((s.ret/s.n-1)*100).toFixed(0).padStart(4)}%   ~2024 ${f(s.a)}  2025~ ${f(s.z)}`)}}}
