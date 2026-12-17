import {config,pl,valid,type Game} from './calendar'
export function parse(text:string,g:Game,day:string){
 const html=text.replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;|&#xA0;|<!--.*?-->/gi,' ').replace(/\s+/g,' ')
 const chunks=html.split(pl(day)).slice(1)
 for(const chunk of chunks){
  const block=chunk.split(/\d{2}\.\d{2}\.\d{4}/)[0].slice(0,800)
  const rx=new RegExp('(?:^|\\s)'+config[g].name+'\\s+Nr\\s+losowania\\s*:?\\s*\\d+\\s+((?:\\d{1,2}(?:\\s+|$)){'+(g==='lotto'?6:7)+'})(?!\\d)','i')
  const match=rx.exec(block)
  if(match){const a=match[1].trim().split(' ').map(Number);if(valid(g,day,a))return a}
 }
 return null
}
export function secondary(text:string,g:Game,d:string){
 const html=text.replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;|&#xA0;/gi,' ').replace(/\s+/g,' ')
 if(!html.toLowerCase().includes('losowania '+config[g].name.toLowerCase()+' w roku '+d.slice(0,4)))return null
 const regex=g==='lotto'?/^\s*\d\d:\d\d\s+((?:\d{1,2}\s+){5}\d{1,2})(?=\s|$)/:/^\s*\d\d:\d\d\s+((?:\d{1,2}\s+){5}\+\s+\d{1,2}\s+\d{1,2})(?=\s|$)/
 for(const block of html.split(pl(d)).slice(1)){
  const match=regex.exec(block)
  if(match){const a=match[1].split(' ').filter(x=>x!=='+').map(Number);if(valid(g,d,a))return a}
 }
 return null
}
export async function collect(g:Game,days:string[],diag:string[]=[],links=new Map<string,string>()){
 const url=config[g].url,found=new Map<string,number[]>()
 async function read(link:string,alternate=false){
  try{
   const r=await fetch(link,{headers:{accept:'text/html','accept-language':'pl'},signal:AbortSignal.timeout(7000)})
   diag.push(link+' '+r.status);if(!r.ok)return
   const text=await r.text()
   const clean=text.replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ')
   const pos=clean.indexOf(pl(days[0]));diag.push('size '+text.length+' '+(pos>=0?clean.slice(pos,pos+190):clean.slice(0,80)))
   for(const d of days)if(!found.has(d)){const a=alternate?secondary(text,g,d):parse(text,g,d);if(a){found.set(d,a);links.set(d,link)}}
  }catch(e){diag.push(String(e).slice(0,150))}
 }
 await read(url)
 for(const day of days.filter(d=>!found.has(d)).slice(0,3))if(!found.has(day))await read(url+'/date%2C'+day+'%2C10')
 const months=new Set(days.filter(d=>!found.has(d)).map(d=>d.slice(0,7).replace('-','/')))
 for(const m of [...months].slice(0,4))await read('https://pewniaki.pl/'+config[g].name.toLowerCase()+'/archiwum/'+m,true)
 return found
}
