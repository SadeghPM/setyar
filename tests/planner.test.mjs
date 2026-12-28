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
 for(const bad of ['bad','{}','{"sessions":[]}',JSON.stringify(example).replace('[0,','[999,'),JSON.stringify(example).replace('3,10','0,10'),JSON.stringify(example).replace('[3,2','[0,2')])assert.throws(()=>parsePlan(bad,plan))
})
test('protects prior logs even when unchecked',()=>{
 const copy=structuredClone(db)
 copy.weeks[1][0].list[0].log=[{r:9,w:14}]
 assert.throws(()=>applyPlan(copy,1,generated))
})
test('profile and history are minimized',()=>{
 const basic=promptFor({...db,profile:{...db.profile,gender:'مرد'}},plan,{})
 assert.match(basic,/hypertrophy/)
 assert.match(basic,/"gender":"male"/)
 assert.doesNotMatch(basic,/PRIVATE|89\.5/)
 assert.match(promptFor(db,plan,{body:true}),/89\.5/)
})
test('full body with abs every session, Persian minutes and a real JSON example',()=>{
 const profile={level:'پیشرفته',style:'تمام بدن',notes:'هر جلسه تمرینات ABS داشته باشد.',duration:'۶۰ دقیقه',place:'باشگاه'}
 const prompt=promptFor({...db,profile},plan)
 assert.match(prompt,/"durationMinutes":60/)
 assert.match(prompt,/15=abdominal crunch/)
 assert.match(prompt,/EVERY session/)
 assert.doesNotMatch(prompt,/"sessions":\[\]/)
 const raw=prompt.split('\n').find(line=>line.startsWith('{"sessions"'))
 const sessions=parsePlan(raw,plan,profile)
 assert.deepEqual(sessions.map(s=>s.list.at(-1).name),['کرانچ شکم','ددباگ','کرانچ معکوس'])
 const missing=JSON.parse(raw)
 missing.sessions[1].pop()
 assert.throws(()=>parsePlan(JSON.stringify(missing),plan,profile),/شکم/)
 assert.throws(()=>parsePlan('{"error":"تجهیزات کافی نیست"}',plan),/تجهیزات/)
})
test('keeps all plan versions, including previous weeks, undo and alternate providers',()=>{
 let doc={...db,previousPlans:{1:plan}}
 for(const provider of ['manual','local','puter','restore'])doc=applyPlan(doc,2,generated,provider)
 const records=Object.values(doc.planHistory)
 assert.equal(records.length,7)
 assert.deepEqual(records.filter(x=>x.week===2).map(x=>x.type),['saved','manual','local','puter','restore'])
 assert.equal(records.filter(x=>x.week===1).length,2)
})
test('coach prompt and parser enforce per-exercise intensity and selected ceiling',()=>{
 const cfg={maxRpe:7,provider:'local'}
 const prompt=promptFor(db,plan,cfg)
 assert.ok(prompt.includes('[id,sets,reps,targetRpe]'))
 const raw=prompt.split('\n').find(line=>line.startsWith('{"sessions"'))
 const result=parsePlan(raw,plan,{},cfg)
 assert.deepEqual(result[0].list.map(x=>x.rpe),[7,7,7,6])
 for(const bad of [8,5,6.5,null,'7']){
  const data=JSON.parse(raw)
  data.sessions[0][0][3]=bad
  assert.throws(()=>parsePlan(JSON.stringify(data),plan,{},cfg))
 }
 assert.throws(()=>parsePlan(JSON.stringify(example),plan,{},cfg))
 assert.equal(generated[0].list[0].rpe,7)
})
test('actual effort and original target are shared only with history enabled',()=>{
 const copy=structuredClone(db)
 Object.assign(copy.weeks[1][0].list[0],{done:true,effort:'rpe8',loggedTarget:7,rpe:6})
 assert.ok(!promptFor(copy,plan).includes('"actualRpe":8'))
 assert.ok(promptFor(copy,plan,{history:true}).includes('"targetRpe":7,"actualRpe":8'))
})
test('abs every plan in English or Persian and explicit overrides',()=>{
 for(const notes of ['add abs in every plan','در هر برنامه تمرین شکم داشته باشم، تمرین طولانی نباشد','هر جلسه تمرینات ABS داشته باشد.']){
  assert.match(promptFor(db,plan,{notes}),/EVERY session/)
  assert.throws(()=>parsePlan(JSON.stringify(example),plan,{notes}),/شکم/)
 }
 assert.throws(()=>parsePlan(JSON.stringify(example),plan,{},{absMode:'every'}),/شکم/)
 const raw=promptFor(db,plan,{absMode:'every'}).split('\n').find(line=>line.startsWith('{"sessions"'))
 assert.throws(()=>parsePlan(raw,plan,{},{absMode:'none'}),/شکم/)
 assert.equal(parsePlan(raw,plan,{},{absMode:'every'}).length,3)
})
