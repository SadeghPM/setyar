import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const bundle=await build({entryPoints:['app/proposals.js'],platform:'node',bundle:true,format:'esm',write:false})
const {preview,stage,planningTools,chatTools}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const plan=[0,2,4].map((day,i)=>({day,title:'test',list:[{name:['پرس سینه هالتر','ساق پا ایستاده','لت سیم‌کش'][i],sets:3,reps:10,rpe:7}]}))
const db={plan,coach:{provider:'google'},weeks:{}}
const raw=n=>JSON.stringify({sessions:[[[0,n,10,7],[3,2,12,7]],[[5,3,8,7],[8,2,10,7]],[[10,3,10,7],[12,3,12,7]]]})
test('new plans and revisions remain pending across serialization and respect stale or active weeks',()=>{
 const original=structuredClone(db)
 const first=stage(db,1,0,20,null,{raw:raw(3)})
 const revised=stage(db,1,0,30,first.proposal,{raw:raw(4)})
 assert.deepEqual(db,original)
 assert.equal(first.next.weeks[1][0].list[0].sets,3)
 const saved=preview(db,JSON.parse(JSON.stringify(revised.proposal)))
 assert.equal(saved.weeks[1][0].list[0].sets,4)
 assert.deepEqual(saved.plan,plan)
 assert.throws(()=>preview(saved,first.proposal),/تغییر/)
 assert.throws(()=>stage({...db,plan:plan.map(s=>({...s,startedAt:10}))},1,0,20,null,{raw:raw(3)}),/شروع/)
 assert.throws(()=>stage(db,1,0,20,null,{raw:raw(7)}))
})
test('chat edits stage changes to one week only and both entry points support proposals and reads',()=>{
 for(const tools of [planningTools,chatTools]){
  assert.ok(tools.some(t=>t.name==='propose_week'))
  assert.ok(tools.some(t=>t.name==='get_workout_stats'))
 }
 const edit={sessions:[{dayIndex:0,title:'جدید'}],applyToTemplate:true}
 const {proposal}=stage(db,1,0,20,null,{edit})
 assert.deepEqual(db.weeks,{})
 const saved=preview(db,proposal)
 assert.equal(saved.weeks[1][0].title,'جدید')
 assert.equal(saved.plan[0].title,'test')
})
