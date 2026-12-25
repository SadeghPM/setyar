import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const bundle=await build({entryPoints:['app/planner.js'],platform:'node',bundle:true,format:'esm',write:false})
const {parsePlan,applyPlan,promptFor}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const plan=[0,2,4].map(day=>({day,title:'test',list:[{name:'row'}]}))
const db={plan,profile:{name:'PRIVATE',weight:'89.5',goals:['عضله‌سازی']},weeks:{1:plan}}
const example={sessions:[[[0,3,10],[3,2,12]],[[5,3,8],[8,2,10]],[[10,3,10],[12,3,12]]]}
const generated=parsePlan(JSON.stringify(example),plan)
test('preserves training days and unrelated weeks, stores undo',()=>{
 const next=applyPlan(db,2,generated)
 assert.deepEqual(next.weeks[2].map(x=>x.day),[0,2,4])
 assert.equal(next.weeks[2][1].list[0].reps,8)
 assert.equal(next.weeks[1],plan)
 assert.equal(next.previousPlans[2],plan)
 assert.equal(next.plan,plan)
})
test('rejects invalid and incomplete plans',()=>{
 for(const bad of ['bad','{}','{"sessions":[]}',JSON.stringify(example).replace('[0,','[99,'),JSON.stringify(example).replace('3,10','0,10'),JSON.stringify(example).replace('[3,2','[0,2')])assert.throws(()=>parsePlan(bad,plan))
})
test('protects prior logs even when unchecked',()=>{
 const copy=structuredClone(db)
 copy.weeks[1][0].list[0].log=[{r:9,w:14}]
 assert.throws(()=>applyPlan(copy,1,generated))
})
test('profile and history are minimized',()=>{
 const basic=promptFor(db,plan,{})
 assert.match(basic,/hypertrophy/)
 assert.doesNotMatch(basic,/PRIVATE|89\.5/)
 assert.match(promptFor(db,plan,{body:true}),/89\.5/)
})
