import assert from 'node:assert/strict'
import {target,local,missing,valid,next,type Row} from '../lib/calendar'
import {parse,secondary} from '../lib/source'
import {law,analyze} from '../lib/model'
import fs from 'node:fs'
const t='2026-12-15'
assert.equal(local(new Date('2026-12-15T23:05:00Z')).today,'2026-12-16')
assert.equal(target('lotto',{today:t,time:'21:59'}),t)
assert.equal(target('lotto',{today:t,time:'22:00'}),'2026-12-17')
assert.equal(target('euro',{today:t,time:'20:15'}),'2026-12-18')
assert.equal(next('lotto','2026-12-19'),'2026-12-22')
assert.equal(next('euro','2026-12-18'),'2026-12-22')
assert.deepEqual(missing('lotto',[], '2026-12-22'),[t,'2026-12-17','2026-12-19'])
assert.deepEqual(missing('euro',[], '2026-12-22'),[t,'2026-12-18'])
assert.deepEqual(parse('12.12.2026 godz. 22:00 Lotto Nr losowania: 7443 <b>11</b> 13 18 25 27 44 Lotto Plus Nr losowania: 7443 6 8 11 33 37 45','lotto','2026-12-12'),[11,13,18,25,27,44])
assert.equal(parse('12.12.2026 Lotto Plus Nr losowania: 7443 6 8 11 33 37 45','lotto','2026-12-12'),null)
assert.deepEqual(parse('11.12.2026 Eurojackpot Nr losowania: 729 1 21 22 27 43 1 2','euro','2026-12-11'),[1,21,22,27,43,1,2])
assert.ok(Math.abs(law([1,2,3],2).p[0]-5/11)<1e-10)
for(const g of ['euro','lotto'] as const){
 const data=JSON.parse(fs.readFileSync('data/'+g+'.json','utf8')) as Row[]
 const {sets,pools}=analyze(g,t,data)
 assert.equal(sets.length,3)
 assert.deepEqual(sets,analyze(g,t,data.concat([data[0].map((x,i)=>i?x:t) as Row])).sets)
 for(const q of pools)assert.ok(Math.abs(q.ranking.reduce((a,x)=>a+x.p,0)-q.k)<1e-9)
 for(const s of sets)assert.ok(valid(g,t,s.nums))
 const extended=data.concat([[t,...sets[0].nums] as Row])
 assert.equal(missing(g,extended,next(g,t)).length,0)
 assert.notDeepEqual(sets,analyze(g,next(g,t),extended).sets)
}
console.log('OK')
assert.deepEqual(secondary('Losowania Eurojackpot w roku 2026 11.12.2026 20:00 1 21 22 27 43 + 1 2','euro','2026-12-11'),[1,21,22,27,43,1,2])
assert.deepEqual(secondary('Losowania Lotto w roku 2026 12.12.2026 22:00 11 13 18 25 27 44','lotto','2026-12-12'),[11,13,18,25,27,44])
