// 오즈 의도 모델 (기존 '비슷한 경기 찾기'와 다른 방식)
// 출발점 = 최종 배당 확률. 절삭 흔적(얼마나/어느 배당대를/돈 어디에/핸디 방향/변경 횟수)이
// 그 확률을 얼마나 밀어올리거나 내리는지를 과거 전체로 학습 (로지스틱, 최종배당 logit을 고정 오프셋)
// 매달 그 달 이전 데이터로만 다시 학습 → 그 달 경기 예측 (날짜순 검증)
const fs=require('fs'),zlib=require('zlib'),OF=require('./odzfeat');
const pct=(o,t)=>{const js=t?[0,1,2]:[0,2],s=js.reduce((a,j)=>a+1/o[j],0);return [0,1,2].map(j=>js.includes(j)?1/o[j]/s*100:0)};
const lg=p=>Math.log(p/(1-p)),sg=x=>1/(1+Math.exp(-x));
const L2=+process.env.L2||300,EVAL=process.env.EVAL||'2020',EDGE=(process.env.EDGE||'0,3,5,8').split(',').map(Number);
const FEAT=new Map(),fid=k=>{if(!FEAT.has(k))FEAT.set(k,FEAT.size);return FEAT.get(k)};
function feats2(g,j){const base=feats(g,j);if(+process.env.V!==2)return base;
 const dp=g.pf[j]-g.pi[j],cd=dp>0.3?'C':dp<-0.3?'R':'N',js=g.n3?[0,1,2]:[0,2];
 const pat=js.map(k=>{const d=g.pf[k]-g.pi[k];return d>0.3?'C':d<-0.3?'R':'N'}).join('');
 const mg=g.mgf-g.mgi,mgb=mg<=-1.5?'수수료↓':mg>=1.5?'수수료↑':'수수료=';
 const st=g.cn>0?Math.abs(dp)/g.cn:0,stb=cd==='N'?'없음':st>=4?'한방':st>=1.5?'중간':'잘게';
 const hch=g.hc===0?'핸변0':g.hc<=2?'핸변1-2':'핸변3+';
 let hs='무관',lm='무관',hm='무관',ag='무관';
 if(j!==1){const s=j===0?1:-1,hp=s*g.hhm;hs=hp>=4?'핸확+큰':hp>=1?'핸확+':hp<=-4?'핸확-큰':hp<=-1?'핸확-':'핸확0';
  const l=-s*g.lmv;lm=l>=1.5?'기준+큰':l>0?'기준+':l<=-1.5?'기준-큰':l<0?'기준-':'기준0';
  const hv=g.hvs[j]-g.hpf[j];hm=hv<=-5?'핸돈적음':hv>=15?'핸돈몰림':'핸돈보통';
  const a=Math.sign(dp>0.3?1:dp<-0.3?-1:0)*Math.sign(hp>=1?1:hp<=-1?-1:0);ag=a>0?'일치':a<0?'엇갈림':'한쪽만'}
 return [...base,fid('P:'+(g.n3?3:2)+pat+'|'+j),fid('G:'+cd+mgb),fid('ST:'+cd+stb),fid('STB:'+g.band[j]+stb),fid('HC:'+cd+hch),fid('HS:'+cd+hs),fid('LM:'+cd+lm),fid('HV:'+cd+hm),fid('HVM:'+hm+(g.v[j]-g.pf[j]<=-5?'일돈적음':g.v[j]-g.pf[j]>=15?'일돈몰림':'일돈보통')),fid('AG:'+g.band[j]+cd+ag)]}
function feats(g,j){
 const o=g.nf[j],band=o<1.6?'정':o<2.3?'중':o<3.5?'역':'고',dp=g.pf[j]-g.pi[j];
 const cut=dp>=8?'큰절삭':dp>=2?'절삭':dp>0.3?'잔절삭':dp<=-8?'큰상승':dp<=-2?'상승':dp<-0.3?'잔상승':'그대로';
 const cd=dp>0.3?'C':dp<-0.3?'R':'N';
 const sk=g.v[j]-g.pf[j],mon=sk<=-5?'돈적음':sk>=15?'돈몰림':'돈보통';
 let hd='무관';if(j!==1){const s=j===0?1:-1;hd=g.hdir===0?'핸디그대로':g.hdir===s?'핸디같은쪽':'핸디반대'}
 const ch=g.cn===0?'변경0':g.cn===1?'변경1':g.cn<=3?'변경2-3':'변경4+';
 const slot=(g.n3?'3way':'2way')+['승','무','패'][j];
 return [fid('B:'+slot),fid('C:'+band+cut),fid('M:'+cd+mon),fid('MB:'+band+cd+mon),fid('H:'+cd+hd),fid('HM:'+cd+mon+hd),fid('K:'+cd+ch),fid('KB:'+band+ch)];
}
function train(rows,w){const it=OF.fit(rows,w,L2);if(process.env.DBG)console.log('반복',it);return w}
for(const sp of (process.env.SP||'soccer,basketball,baseball,volleyball').split(',')){
 FEAT.clear();const GS=[];
 for(const l of zlib.gunzipSync(fs.readFileSync('data/history/pair_'+sp+'.csv.gz')).toString().split('\n')){const a=l.split(',');if(a.length<28)continue;const n=i=>+a[i];
  const ni=[n(5),n(6),n(7)],nf=[n(8),n(9),n(10)],nv=[n(12),n(13),n(14)],ln=n(15),hi=[n(16),n(17),n(18)],hf=[n(19),n(20),n(21)],r1=n(26),ihc=a.length>=29&&a[28]!==''?n(28):ln;
  if(!(nf[0]>1&&nf[2]>1&&ni[0]>1&&ni[2]>1&&hf[0]>1&&hf[2]>1&&hi[0]>1&&hi[2]>1)||!(r1>=0&&r1<=2))continue;
  const n3=nf[1]>1;if(!n3&&r1===1)continue;const vs=nv[0]+nv[1]+nv[2];if(!(vs>50))continue;
  const h3=hf[1]>1,hpf=pct(hf,h3),hpi=pct(hi,h3),hhm=hpf[0]-hpi[0],lmv=ln-ihc;
  const hdir=lmv!==0?(lmv<0?1:-1):(Math.abs(hhm)>=1?Math.sign(hhm):0);
  const hv=[n(23),n(24),n(25)],hvt=hv.reduce((x,y)=>x+(y||0),0),hpfv=pct(hf,h3);
  const g={d:a[0].slice(0,8),m:a[0].slice(0,6),nf,ni,n3,pf:pct(nf,n3),pi:pct(ni,n3),v:nv.map(x=>x/vs*100),hdir,cn:n(11),r1,
   mgf:(1/nf[0]+(n3?1/nf[1]:0)+1/nf[2])*100,mgi:(1/ni[0]+(n3?1/ni[1]:0)+1/ni[2])*100,hc:n(22)||0,hhm,lmv,hpf:hpfv,hvs:hvt>50?hv.map(x=>(x||0)/hvt*100):hpfv,band:nf.map(o=>o<1.6?'정':o<2.3?'중':o<3.5?'역':'고')};
  const g2=OF.prep(nf,ni,nv,hf,hi,ln,ihc,n(11),n(22),[n(23),n(24),n(25)]);g.rows=(n3?[0,1,2]:[0,2]).map(j=>({j,off:lg(Math.min(.98,Math.max(.02,g.pf[j]/100))),f:OF.keys(g2,j,+process.env.V===2?2:1).map(fid),y:r1===j?1:0}));GS.push(g)}
 GS.sort((x,y)=>x.d<y.d?-1:1);
 const months=[...new Set(GS.map(g=>g.m))].filter(m=>m>=EVAL+'01');
 let w=new Float64Array(FEAT.size);const R={};
 const rec=(k,g,j,p)=>{const s=R[k]||(R[k]={n:0,hit:0,exp:0,pred:0,ret:0});s.n++;s.exp+=g.pf[j]/100;s.pred+=p;if(g.r1===j){s.hit++;s.ret+=g.nf[j]}};
 let ll0=0,ll1=0,nn=0;
 for(const m of months){
  const tr=[];for(const g of GS){if(g.m>=m)break;for(const r of g.rows)tr.push(r)}
  w=train(tr,w);
  for(const g of GS){if(g.m!==m)continue;
   const raw=g.rows.map(r=>{let z=r.off;for(const f of r.f)z+=w[f];return sg(z)}),S=raw.reduce((a,b)=>a+b,0),P=raw.map(x=>x/S);
   g.rows.forEach((r,i)=>{const p0=g.pf[r.j]/100;ll0+=r.y?Math.log(p0):0;ll1+=r.y?Math.log(P[i]):0});nn++;
   const per=g.d<'20250101'?'~2024':'2025~';
   g.rows.forEach((r,i)=>{const p=P[i],o=g.nf[r.j],ev=(p*o-1)*100,lift=(p-g.pf[r.j]/100)*100;
    for(const E of EDGE){if(lift>=E){rec(per+'|상향 '+E+'%p+',g,r.j,p);rec('전체|상향 '+E+'%p+',g,r.j,p);if(o<3)rec('3.0미만|상향 '+E+'%p+',g,r.j,p)}}
    if(ev>0){rec(per+'|기대수익 +',g,r.j,p);rec('전체|기대수익 +',g,r.j,p)}
    if(lift<=-5){rec(per+'|하향 5%p+ (피하기)',g,r.j,p);rec('전체|하향 5%p+ (피하기)',g,r.j,p)}})}}
 console.log(`\n[${sp}] 검증 ${months[0]}~ · ${nn}경기 · 특징 ${FEAT.size}개 · 결과 맞힌 쪽 평균 로그점수: 최종배당 ${(ll0/nn).toFixed(4)} → 모델 ${(ll1/nn).toFixed(4)} (${ll1>ll0?'모델이 더 정확':'모델이 더 부정확'})`);
 for(const P of ['전체','3.0미만','~2024','2025~']){console.log(' -- '+P);
  for(const k of Object.keys(R).filter(k=>k.startsWith(P+'|')).sort()){const s=R[k];
   console.log(`   ${k.split('|')[1].padEnd(16)} ${String(s.n).padStart(6)}픽  적중 ${(s.hit/s.n*100).toFixed(1)}%  배당 ${(s.exp/s.n*100).toFixed(1)}%  모델 ${(s.pred/s.n*100).toFixed(1)}%  차이 ${((s.hit-s.exp)/s.n*100).toFixed(1).padStart(5)}%p  수익 ${((s.ret/s.n-1)*100).toFixed(0)}%`)}}
 if(process.env.DUMP){const o={};for(const [k,i] of FEAT)o[k]=w[i];fs.writeFileSync('/tmp/w_'+sp+'.json',JSON.stringify(o))}
 // 학습된 효과 상위 출력
 const inv=[...FEAT.keys()],top=[...w].map((v,i)=>[inv[i],v]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,12);
 console.log(' 최종 학습에서 영향 큰 요인 (logit, +는 더 나옴):',top.map(([k,v])=>k+' '+(v>0?'+':'')+v.toFixed(2)).join(' / '));
}
