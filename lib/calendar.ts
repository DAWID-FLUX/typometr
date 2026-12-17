export type Game='lotto'|'euro'
export type Row=[string,...number[]]
export const config={
 lotto:{name:'Lotto',days:[2,4,6],hour:'22:00',max:49,k:6,cut:'2026-12-12',url:'https://www.lotto.pl/lotto/wyniki-i-wygrane'},
 euro:{name:'Eurojackpot',days:[2,5],hour:'20:15',max:50,k:5,cut:'2026-12-11',url:'https://www.lotto.pl/eurojackpot/wyniki-i-wygrane'}
}
export function local(now=new Date()){
 const d=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now)
 return {today:d.slice(0,10),time:d.slice(-5)}
}
export function shift(day:string,i:number){return new Date(Date.parse(day)+86400000*i).toISOString().slice(0,10)}
export function isDraw(g:Game,day:string){return /^\d{4}-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day))&&shift(day,0)===day&&config[g].days.includes(new Date(day).getUTCDay())}
export function next(g:Game,day:string,i=1){do{day=shift(day,i)}while(!isDraw(g,day));return day}
export function target(g:Game,now=local()){return isDraw(g,now.today)&&now.time<config[g].hour?now.today:next(g,now.today)}
export function valid(g:Game,day:string,a:number[]){
 const {max,k}=config[g], part=(v:number[],n:number)=>new Set(v).size===v.length&&v.every(x=>Number.isInteger(x)&&x>=1&&x<=n)
 return a.length===(k===5?7:6)&&part(a.slice(0,k),max)&&part(a.slice(k),day<'2014-10-10'?8:day<'2022-03-25'?10:12)
}
export function missing(g:Game,rows:Row[],until:string){
 const days=new Set(rows.map(r=>r[0])), gaps:string[]=[]
 for(let d=next(g,config[g].cut);d<until;d=next(g,d))if(!days.has(d))gaps.push(d)
 return gaps
}
export function pl(d:string){return d.split('-').reverse().join('.')}
