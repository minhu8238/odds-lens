// 오즈 의도 모델 공용 계산 (서버 학습 · 페이지 예측이 같은 코드를 씀)
(function(root){
const pct=(o,t)=>{const js=t?[0,1,2]:[0,2],s=js.reduce((a,j)=>a+1/o[j],0);return [0,1,2].map(j=>js.includes(j)?1/o[j]/s*100:0)};
const lg=p=>Math.log(p/(1-p)),sg=x=>1/(1+Math.exp(-x));
// nf/ni: 일반 최종/초기, vp: 구매율(아무 단위, 합으로 나눔), hf/hi: 핸디 최종/초기, ln/ihc: 핸디 최종/초기 기준점, cn: 일반 변경 횟수
function prep(nf,ni,vp,hf,hi,ln,ihc,cn){
 if(!(nf[0]>1&&nf[2]>1))return null;ni=ni&&ni[0]>1&&ni[2]>1?ni:nf;
 const n3=nf[1]>1,vs=(vp||[]).reduce((a,b)=>a+(+b||0),0);if(!(vs>0))return null;
 let hdir=0;if(hf&&hf[0]>1&&hf[2]>1){hi=hi&&hi[0]>1&&hi[2]>1?hi:hf;const h3=hf[1]>1,a=pct(hf,h3),b=pct(hi,h3),hhm=a[0]-b[0],lmv=ln-ihc;
  hdir=lmv!==0?(lmv<0?1:-1):(Math.abs(hhm)>=1?Math.sign(hhm):0)}
 return {nf,ni,n3,pf:pct(nf,n3),pi:pct(ni,n3),v:vp.map(x=>(+x||0)/vs*100),hdir,cn:cn||0}}
function keys(g,j){
 const o=g.nf[j],band=o<1.6?'정':o<2.3?'중':o<3.5?'역':'고',dp=g.pf[j]-g.pi[j];
 const cut=dp>=8?'큰절삭':dp>=2?'절삭':dp>0.3?'잔절삭':dp<=-8?'큰상승':dp<=-2?'상승':dp<-0.3?'잔상승':'그대로';
 const cd=dp>0.3?'C':dp<-0.3?'R':'N';
 const sk=g.v[j]-g.pf[j],mon=sk<=-5?'돈적음':sk>=15?'돈몰림':'돈보통';
 let hd='무관';if(j!==1){const s=j===0?1:-1;hd=g.hdir===0?'핸디그대로':g.hdir===s?'핸디같은쪽':'핸디반대'}
 const ch=g.cn===0?'변경0':g.cn===1?'변경1':g.cn<=3?'변경2-3':'변경4+';
 const slot=(g.n3?'3way':'2way')+['승','무','패'][j];
 return ['B:'+slot,'C:'+band+cut,'M:'+cd+mon,'MB:'+band+cd+mon,'H:'+cd+hd,'HM:'+cd+mon+hd,'K:'+cd+ch,'KB:'+band+ch]}
const off=(g,j)=>lg(Math.min(.98,Math.max(.02,g.pf[j]/100)));
// W: {키: 가중치} → 칸별 모델 확률(0~1), 합 1로 맞춤
function predict(W,g){const js=g.n3?[0,1,2]:[0,2],raw=js.map(j=>{let z=off(g,j);for(const k of keys(g,j))z+=W[k]||0;return sg(z)}),S=raw.reduce((a,b)=>a+b,0);
 const P=[0,0,0];js.forEach((j,i)=>P[j]=raw[i]/S);return P}
const api={pct,lg,sg,prep,keys,off,predict};
if(typeof module!=='undefined')module.exports=api;else root.ODZ=api;
})(this);
