// 오즈 의도 모델 공용 계산 (서버 학습 · 페이지 예측이 같은 코드를 씀)
(function(root){
const pct=(o,t)=>{const js=t?[0,1,2]:[0,2],s=js.reduce((a,j)=>a+1/o[j],0);return [0,1,2].map(j=>js.includes(j)?1/o[j]/s*100:0)};
const lg=p=>Math.log(p/(1-p)),sg=x=>1/(1+Math.exp(-x));
// nf/ni: 일반 최종/초기, vp: 구매율(아무 단위, 합으로 나눔), hf/hi: 핸디 최종/초기, ln/ihc: 핸디 최종/초기 기준점, cn: 일반 변경 횟수
function prep(nf,ni,vp,hf,hi,ln,ihc,cn,hc,hvp){
 if(!(nf[0]>1&&nf[2]>1))return null;ni=ni&&ni[0]>1&&ni[2]>1?ni:nf;
 const n3=nf[1]>1,vs=(vp||[]).reduce((a,b)=>a+(+b||0),0);if(!(vs>0))return null;
 let hdir=0,hhm=0,lmv=0,hpf=[0,0,0],hvs=[0,0,0];if(hf&&hf[0]>1&&hf[2]>1){hi=hi&&hi[0]>1&&hi[2]>1?hi:hf;const h3=hf[1]>1,a=pct(hf,h3),b=pct(hi,h3);hhm=a[0]-b[0];lmv=ln-ihc;
  hdir=lmv!==0?(lmv<0?1:-1):(Math.abs(hhm)>=1?Math.sign(hhm):0);hpf=a;const ht=(hvp||[]).reduce((x,y)=>x+(+y||0),0);hvs=ht>50?hvp.map(x=>(+x||0)/ht*100):a}
 const mg=o=>(1/o[0]+(n3?1/o[1]:0)+1/o[2])*100;
 return {nf,ni,n3,pf:pct(nf,n3),pi:pct(ni,n3),v:vp.map(x=>(+x||0)/vs*100),hdir,cn:cn||0,hc:hc||0,hhm,lmv,hpf,hvs,mgf:mg(nf),mgi:mg(ni),band:nf.map(o=>o<1.6?'정':o<2.3?'중':o<3.5?'역':'고')}}
function keys1(g,j){
 const o=g.nf[j],band=o<1.6?'정':o<2.3?'중':o<3.5?'역':'고',dp=g.pf[j]-g.pi[j];
 const cut=dp>=8?'큰절삭':dp>=2?'절삭':dp>0.3?'잔절삭':dp<=-8?'큰상승':dp<=-2?'상승':dp<-0.3?'잔상승':'그대로';
 const cd=dp>0.3?'C':dp<-0.3?'R':'N';
 const sk=g.v[j]-g.pf[j],mon=sk<=-5?'돈적음':sk>=15?'돈몰림':'돈보통';
 let hd='무관';if(j!==1){const s=j===0?1:-1;hd=g.hdir===0?'핸디그대로':g.hdir===s?'핸디같은쪽':'핸디반대'}
 const ch=g.cn===0?'변경0':g.cn===1?'변경1':g.cn<=3?'변경2-3':'변경4+';
 const slot=(g.n3?'3way':'2way')+['승','무','패'][j];
 return ['B:'+slot,'C:'+band+cut,'M:'+cd+mon,'MB:'+band+cd+mon,'H:'+cd+hd,'HM:'+cd+mon+hd,'K:'+cd+ch,'KB:'+band+ch]}
// 2판: 과정 단서 추가 (한 번에 크게/잘게, 절삭 모양, 수수료 조정, 핸디 변경 횟수·확률 이동·기준점 칸수·핸디 구매율, 일반·핸디 일치)
function keys(g,j,ver){const base=keys1(g,j);if(ver!==2)return base;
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
 const sk=g.v[j]-g.pf[j];
 return [...base,'P:'+(g.n3?3:2)+pat+'|'+j,'G:'+cd+mgb,'ST:'+cd+stb,'STB:'+g.band[j]+stb,'HC:'+cd+hch,'HS:'+cd+hs,'LM:'+cd+lm,'HV:'+cd+hm,'HVM:'+hm+(sk<=-5?'일돈적음':sk>=15?'일돈몰림':'일돈보통'),'AG:'+g.band[j]+cd+ag]}
const off=(g,j)=>lg(Math.min(.98,Math.max(.02,g.pf[j]/100)));
// W: {키: 가중치} → 칸별 모델 확률(0~1), 합 1로 맞춤
function predict(W,g,ver){const js=g.n3?[0,1,2]:[0,2],raw=js.map(j=>{let z=off(g,j);for(const k of keys(g,j,ver))z+=W[k]||0;return sg(z)}),S=raw.reduce((a,b)=>a+b,0);
 const P=[0,0,0];js.forEach((j,i)=>P[j]=raw[i]/S);return P}
// rows: [{off, f:[특징 번호], y}], w: Float64Array → 뉴턴법으로 끝까지 수렴 (L2 규제, 특징 수백 개라 정확히 풂)
function fit(rows,w,L2,maxIt){maxIt=maxIt||30;const n=w.length;let it=0;
 for(;it<maxIt;it++){const g=new Float64Array(n),H=new Float64Array(n*n);
  for(const r of rows){let z=r.off;for(const f of r.f)z+=w[f];const p=sg(z),e=p-r.y,q=p*(1-p);const F=r.f;
   for(let a=0;a<F.length;a++){g[F[a]]+=e;const ra=F[a]*n;for(let b=0;b<F.length;b++)H[ra+F[b]]+=q}}
  for(let k=0;k<n;k++){g[k]+=w[k]*L2;H[k*n+k]+=L2}
  // 촐레스키 분해로 H d = g 풀기
  const Lm=H;for(let c=0;c<n;c++){let s=Lm[c*n+c];for(let k=0;k<c;k++)s-=Lm[c*n+k]*Lm[c*n+k];const d=Math.sqrt(Math.max(s,1e-12));Lm[c*n+c]=d;
   for(let r=c+1;r<n;r++){let t=Lm[r*n+c];for(let k=0;k<c;k++)t-=Lm[r*n+k]*Lm[c*n+k];Lm[r*n+c]=t/d}}
  const y=new Float64Array(n);for(let r=0;r<n;r++){let t=g[r];for(let k=0;k<r;k++)t-=Lm[r*n+k]*y[k];y[r]=t/Lm[r*n+r]}
  let mx=0;for(let r=n-1;r>=0;r--){let t=y[r];for(let k=r+1;k<n;k++)t-=Lm[k*n+r]*y[k];const d=t/Lm[r*n+r];y[r]=d;w[r]-=d;if(Math.abs(d)>mx)mx=Math.abs(d)}
  if(mx<1e-6){it++;break}}
 return it}
const api={pct,lg,sg,prep,keys,off,predict,fit};
if(typeof module!=='undefined')module.exports=api;else root.ODZ=api;
})(this);
