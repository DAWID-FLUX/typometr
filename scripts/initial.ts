import {analyze,simulate,names} from '../lib/model'
import {valid} from '../lib/calendar'
import fs from 'node:fs'
for(const g of ['lotto','euro'] as const){
 const data=JSON.parse(fs.readFileSync('data/'+g+'.json','utf8'))
 for(const [d,...v] of data)if(!valid(g,d,v))throw Error(d)
 const r=analyze(g,'2026-12-15',data)
 const mc=names.map((name,i)=>{console.time(name);const sim=simulate(r,i);console.timeEnd(name);return sim})
 console.log(g,mc[0])
 fs.writeFileSync('data/'+g+'Initial.json',JSON.stringify({...r,mc}))
}
