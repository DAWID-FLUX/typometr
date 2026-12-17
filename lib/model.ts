import type {Game,Row} from './calendar'
export const names=['Równomierny','Empiryczny','Bayesowski','Warunkowy','Sekwencyjny','Ostatnie 100','Zespołowy']
function rng(seed:number){return ()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export function choose(n:number,k:number){let r=1;for(let i=1;i<=k;i++)r=r*(n-i+1)/i;return r}
function sum(a:number[]){return a.reduce((x,y)=>x+y,0)}
const avg=(a:number[])=>sum(a)/a.length
function deviation(a:number[]){const m=avg(a);return Math.sqrt(avg(a.map(x=>(x-m)**2)))}
const seq=(n:number)=>Array.from({length:n},(_,i)=>i)
const zeros=(n:number)=>Array(n).fill(0) as number[]
// Conditional Bernoulli distribution: elementary symmetric polynomial of degree k.
export function law(weights:number[],k:number){
 const e=zeros(k+1);e[0]=1
 for(const x of weights)for(let j=k;j>=1;j--)e[j]+=x*e[j-1]
 const p=weights.map(w=>{let b=1;for(let j=1;j<k;j++)b=e[j]-w*b;return w*b/e[k]})
 return {weights,p,z:e[k]}
}
function pool(a:number[][],n:number,k:number){
 const base=k/n,m=a.length,validAt=Math.floor(.6*m),testAt=Math.floor(.8*m)
 const count=zeros(n),recent=zeros(n),cross=seq(n).map(()=>zeros(n)),pairs=zeros(n*n),triples=zeros(n*n*n)
 const stats=names.map((name)=>({name,bs:0,ll:0,joint:0,hits:0,vd:0,diffs:[] as number[],dist:zeros(k+1),bins:seq(20).map(()=>[0,0,0])}))
 const sums:number[]=[],ranges:number[]=[],overlap=zeros(k+1),lags=[1,2,5,10,15],lagHits=zeros(5)
 let adjacent=0,even=0
 const idx=seq(n)
 for(let t=0;t<=m;t++){
  const prev=a[t-1]||[],obs=a[t]
  if(t>=validAt){
   const weights=names.map(()=>zeros(n))
   for(let j=0;j<n;j++){
    const c=count[j],p=(c+80*base)/(t+80)
    let cond=0;for(const x of prev)cond+=(cross[x][j]+40*base)/(count[x]-(prev.includes(x)?1:0)+40)
    const series=[base,(c+8*base)/(t+8),p,cond/k,((prev.includes(j)?cross[j][j]:c-cross[j][j]-(a[0].includes(j)?1:0))+50*base)/((prev.includes(j)?c-1:t-1-c)+50),(recent[j]+40*base)/(Math.min(t,100)+40)]
    series.push(avg(series))
    for(let b=0;b<series.length;b++)weights[b][j]=series[b]/(1-series[b])
   }
   const models=weights.map(w=>law(w,k))
   if(t===m){
    const len=m-testAt
    const scores=stats.map((s,b)=>{
     const delta=avg(s.diffs),se=deviation(s.diffs)/Math.sqrt(len-1)
     const stable=avg(s.diffs.slice(0,len>>1))<0&&avg(s.diffs.slice(len>>1))<0
     const ok=b===0||(s.vd<0&&stable&&delta+2.64*se<0&&s.ll<stats[0].ll&&s.joint<stats[0].joint)
     return {name:s.name,bs:s.bs/len,ll:s.ll/len,joint:s.joint/len,hits:s.hits/len,vd:s.vd/(testAt-validAt),delta,ci:2.64*se,dist:s.dist,ok,ece:sum(s.bins.map(v=>Math.abs(v[1]-v[2])))/(len*n)}
    })
    // Select on validation only. A failed holdout check always reverts to uniform.
    const candidate=idx.slice(0,7).sort((i,j)=>scores[i].vd-scores[j].vd)[0],best=scores[candidate].ok?candidate:0
    const {p,weights:w,z}=models[best]
    const ranking=idx.map(j=>{
     const x=count[j]/m,h=1.96**2/m,mid=(x+h/2)/(1+h),rad=1.96*Math.sqrt(x*(1-x)/m+h/(4*m))/(1+h)
     return {num:j+1,p:p[j],lo:mid-rad,hi:mid+rad,count:count[j]}
    }).sort((x,y)=>y.p-x.p)
    const freq=count.map(c=>c/(m*k)),entropy=-sum(freq.map(q=>q?q*Math.log2(q):0))
    let maxPair=0,maxTriple=0
    for(const v of pairs)maxPair=Math.max(v,maxPair)
    for(const v of triples)maxTriple=Math.max(v,maxTriple)
    return {n,k,m,validAt,testAt,scores,best,ranking,w,z,entropy,mean:avg(sums),sd:deviation(sums),median:sums.sort((x,y)=>x-y)[Math.floor(m/2)],range:avg(ranges),adjacent:adjacent/m,even:even/m,
     overlap,expected:overlap.map((_,j)=>choose(k,j)*choose(n-k,k-j)/choose(n,k)),lags:lags.map((l,i)=>[l,(lagHits[i]/(m-l)-k*base)/(k*(1-base))]),maxPair,maxTriple,chi:sum(count.map(c=>(c-m*base)**2/(m*base)))*(n-1)/(n-k),allWeights:weights}
   }
   const truth=zeros(n);for(const j of obs)truth[j]=1
   let baseline=0
   models.forEach(({p,z,weights},b)=>{
    const s=stats[b];let bs=0,ll=0,joint=Math.log(z)
    for(let j=0;j<n;j++){
     bs+=(p[j]-truth[j])**2
     if(t>=testAt){
      ll-=Math.log(truth[j]?p[j]:1-p[j])
      if(truth[j])joint-=Math.log(weights[j])
      const bin=s.bins[Math.floor(p[j]*20)];bin[0]++;bin[1]+=p[j];bin[2]+=truth[j]
     }
    }
    bs/=n;if(!b)baseline=bs
    if(t<testAt)s.vd+=bs-baseline
    else {
     s.bs+=bs;s.diffs.push(bs-baseline);s.ll+=ll/n;s.joint+=joint
     const hits=sum(idx.slice().sort((i,j)=>p[j]-p[i]||((i+t)%n)-((j+t)%n)).slice(0,k).map(j=>truth[j]))
     s.hits+=hits;s.dist[hits]++
    }
   })
  }
  if(!obs)break
  sums.push(sum(obs)+k);ranges.push(obs[k-1]-obs[0])
  if(obs.some((x,i)=>i>0&&x===obs[i-1]+1))adjacent++
  if(t)overlap[obs.filter(x=>prev.includes(x)).length]++
  lags.forEach((l,i)=>{if(t>=l)for(const x of obs)if(a[t-l].includes(x))lagHits[i]++})
  if(t>=100)for(const x of a[t-100])recent[x]--
  for(const x of obs){
   count[x]++;recent[x]++;if(x%2)even++
   for(const y of prev)cross[y][x]++
   for(const y of obs)if(y>x){pairs[x*n+y]++;for(const z of obs)if(z>y)triples[(x*n+y)*n+z]++}
  }
 }
 throw Error('Brak historii')
}
type Pool=ReturnType<typeof pool>
function candidates(q:Pool,random:()=>number){
 const {w,n,k,z,best}=q
 const order=seq(n).map(i=>({i,t:random()})).sort((a,b)=>w[b.i]-w[a.i]||a.t-b.t).map(r=>r.i)
 const top=order.slice(0,k)
 function entry(ids:number[]){return {nums:ids.map(i=>i+1).sort((a,b)=>a-b),prob:ids.reduce((v,i)=>v*w[i],1)/z}}
 const list=[entry(top)]
 if(best){
  for(let i=0;i<k;i++)for(let j=k;j<n;j++){const v=top.slice();v[i]=order[j];list.push(entry(v))}
 }else for(let i=1;i<=2;i++)list.push(entry(order.slice(i*k,(i+1)*k)))
 return list.sort((a,b)=>b.prob-a.prob).slice(0,3)
}
export function analyze(g:Game,day:string,rows:Row[]){
 const data=rows.filter(r=>r[0]<day),euro=g==='euro'
 if(!data.length)throw Error('Brak historii')
 let seed=2166136261
 for(const c of g+day+JSON.stringify(data))seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0
 const random=rng(seed)
 const pools=[pool(data.map(r=>(r.slice(1,euro?6:7) as number[]).map(x=>x-1)),euro?50:49,euro?5:6)]
 if(euro)pools.push(pool(data.filter(r=>r[0]>='2022-03-25').map(r=>(r.slice(6) as number[]).map(x=>x-1)),12,2))
 const [main,extra]=pools.map(q=>candidates(q,random))
 const combinations=main.flatMap((v,i)=>(!extra?[{nums:[],prob:1}]:pools.every(p=>!p.best)?[extra[i]]:extra).map(e=>({nums:v.nums.concat(e.nums),prob:v.prob*e.prob})))
 return {g,day,seed,pools,sets:combinations.sort((a,b)=>b.prob-a.prob).slice(0,3),start:data[0][0],end:data[data.length-1][0],total:data.length}
}
export type Report=ReturnType<typeof analyze>
// IID draws from a categorical distribution, reject the whole vector on a collision.
// Given distinct labels the unordered set has probability proportional to the product.
export function simulate(r:Report,b:number,reps=1000000){
 const random=[rng(r.seed+17*b),rng(r.seed^((b+1)*7937))]
 return r.pools.map(({n,k,allWeights})=>{
  const w=allWeights[b],{p}=law(w,k),mx=Math.max(...w),freq=zeros(n),sample=zeros(k)
  for(const rand of random){
   outer:for(let i=0;i<reps/2;){
    for(let j=0;j<k;j++){
     let x=Math.floor(rand()*n)
     while(b&&rand()*mx>w[x])x=Math.floor(rand()*n)
     for(let l=0;l<j;l++)if(sample[l]===x)continue outer
     sample[j]=x
    }
    for(let j=0;j<k;j++)freq[sample[j]]++
    i++
   }
  }
  return {reps,error:Math.max(...p.map((x,i)=>Math.abs(freq[i]/reps-x))),se:Math.max(...p.map(x=>Math.sqrt(x*(1-x)/reps)))}
 })
}
