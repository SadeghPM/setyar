import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const bundle=await build({stdin:{contents:"export * from './app/catalog';export * from './app/planner';export * from './app/load';export * from './app/planHistory'",resolveDir:process.cwd()},platform:'node',bundle:true,format:'esm',write:false})
const {catalog,normalizeSession,loadAdvice,lastExerciseRecord,plateBreakdown,applyPlan,parsePlan,promptFor,cleanPlan,allPlans,removePlan,uid}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const plan=[0,2,4].map(day=>({day,title:'test',list:[]}))
const db={plan,weeks:{}}
const cat=catalog()
const extra={id:'new1',en:'Bulgarian split squat',fa:'اسکوات بلغاری',group:'legs',unit:'body',tip:'پای عقب را روی تکیه‌گاه ثابت بگذار.'}
const response={sessions:[[['new1',3,10],[0,2,8]],[[7,3,10],[15,3,12]],[[12,3,10],[6,3,10]]],newExercises:[extra]}
const parse=(r,d=db)=>parsePlan(JSON.stringify(r),plan,{},{},d)
test('109 distinct movements, normalized multilingual aliases, distinct equipment and angles',()=>{
 assert.equal(cat.items().length,109)
 for(const m of cat.items())assert.equal(cat.lookup(m.fa).id,m.id)
 assert.equal(cat.lookup('DB bench-press').id,cat.lookup('پرس سينه‌ دمبل').id)
 assert.notEqual(cat.lookup('DB bench press').id,cat.lookup('incline dumbbell press').id)
 assert.notEqual(cat.lookup('DB bench press').id,cat.lookup('bench press').id)
})
test('new AI movement survives JSON storage and is available to future prompts, no re-add',()=>{
 const next=JSON.parse(JSON.stringify(applyPlan(db,1,parse(response))))
 const saved=catalog(next).lookup(extra.en)
 assert.equal(saved.fa,extra.fa)
 assert.equal(catalog(next).items().length,110)
 assert.ok(promptFor(next,plan).includes(saved.id))
 const repeat=applyPlan(next,2,parse(response,next))
 assert.equal(Object.keys(repeat.moves).length,1)
 assert.equal(repeat.weeks[2][0].list[0].name,extra.fa)
})
test('aliases cannot bypass duplicate checks across days or during manual editing',()=>{
 const r=structuredClone(response)
 r.newExercises[0]={...extra,en:'BB bench press',fa:'پرس سینه با هالتر'}
 assert.throws(()=>parse(r),/تکراری/)
 const repeated=structuredClone(response)
 repeated.sessions[2][1][0]=7
 assert.throws(()=>parse(repeated),/تکراری/)
 assert.throws(()=>normalizeSession({list:[{name:'پرس سینه دمبل'},{name:'DB bench press'}]},db,0,plan),/تکراری/)
 assert.throws(()=>parse({...response,newExercises:[{...extra,unit:'bad'}]}))
})
const week=100*86400000
const x={name:'پرس سینه دمبل',sets:2,reps:8}
const previous=(effort='normal')=>[{day:0,list:[{...x,done:true,effort,log:[{w:'20',r:8},{w:'20',r:8}]}]}]
const input={db,cat,week,day:0,x}
test('no load guessed from body metrics or future data, calibration and zero-load work',()=>{
 assert.equal(loadAdvice({...input,db:{...db,profile:{height:180,weight:75},weeks:{[week+86400000]:previous()}}}).kg,null)
 assert.equal(loadAdvice({...input,trial:'10',effort:'good'}).kg,10)
 assert.equal(loadAdvice({...input,trial:'10',effort:'hard'}).kg,9.5)
 assert.equal(loadAdvice({...input,x:{name:'شنا سوئدی'}}).kg,0)
})
test('effort and training history guide suggestions and stay out of reusable templates',()=>{
 const options={...input,db:{...db,profile:{level:'پیشرفته'},weeks:{[week-7*86400000]:previous()}}}
 assert.equal(loadAdvice(options).kg,20)
 assert.equal(loadAdvice({...options,x:{...x,reps:12}}).kg,19)
 options.db.weeks[week-7*86400000]=previous('hard')
 assert.equal(loadAdvice(options).kg,19)
 for(const n of [7,14])options.db.weeks[week-n*86400000]=previous('easy')
 assert.equal(loadAdvice(options).kg,20.5)
 assert.deepEqual(cleanPlan(previous())[0].list[0],x)
})
test('load advice compares recorded RPE with current target, templates retain only target',()=>{
 const session=previous('rpe9')
 Object.assign(session[0].list[0],{loggedTarget:8,rpe:7})
 const opts={...input,db:{...db,weeks:{[week-7*86400000]:session}}}
 assert.equal(loadAdvice(opts).kg,19)
 assert.equal(loadAdvice({...opts,x:{...x,rpe:9}}).kg,20)
 assert.deepEqual(cleanPlan(session)[0].list[0],{...x,rpe:7})
})
test('warmup sets are ignored by loadAdvice and beginners/intermediates progress cleanly',()=>{
 const warmupMixed=[{day:0,list:[{...x,done:true,effort:'rpe7',log:[{w:'10',r:12,warmup:true},{w:'20',r:8},{w:'20',r:8}]}]}]
 assert.equal(loadAdvice({...input,db:{...db,profile:{level:'متوسط'},weeks:{[week-7*86400000]:warmupMixed}}}).kg,20)
 assert.equal(loadAdvice({...input,db:{...db,profile:{level:'مبتدی'},weeks:{[week-7*86400000]:[{day:0,list:[{...x,done:true,effort:'rpe6',log:[{w:'10',r:10,warmup:true},{w:'20',r:8},{w:'20',r:8}]}]}]}}}).kg,20.5)
 const twoClean=Object.fromEntries([7,14].map(n=>[week-n*86400000,warmupMixed]))
 assert.equal(loadAdvice({...input,db:{...db,profile:{level:'متوسط'},weeks:twoClean}}).kg,20.5)
 const onlyWarmup=[{day:0,list:[{...x,done:true,effort:'rpe6',log:[{w:'10',r:10,warmup:true}]}]}]
 assert.equal(loadAdvice({...input,db:{...db,weeks:{[week-7*86400000]:onlyWarmup}}}).kg,null)
})
test('plateBreakdown and lastExerciseRecord compute plates per side and latest session log',()=>{
 const p=plateBreakdown(67.5)
 assert.deepEqual(p.plates,[20,2.5,1.25])
 assert.equal(p.remainder,0)
 assert.equal(plateBreakdown(20),null)
 const older=week-14*86400000,newer=week-7*86400000
 const rec=lastExerciseRecord({db:{...db,weeks:{[older]:previous('easy'),[newer]:[{day:0,list:[{...x,done:true,effort:'rpe8',log:[{w:'22',r:8}]}]}]}},cat,week,day:0,x})
 assert.equal(rec.e.log[0].w,'22')
})
test('removePlan deletes archived and fallback plans without touching workout logs',()=>{
 const loggedWeek={day:0,title:'سینه',list:[{name:'پرس سینه هالتر',sets:3,reps:10,done:true,log:[{w:'60',r:10}]}]}
 let doc=applyPlan({...db,weeks:{1:[loggedWeek,plan[1],plan[2]]}},2,parse(response),'manual')
 const keys=Object.keys(allPlans(doc))
 const w2Key=keys.find(k=>allPlans(doc)[k].week===2)
 doc=removePlan(doc,w2Key)
 assert.equal(allPlans(doc)[w2Key],undefined)
 for(const k of Object.keys(allPlans(doc)).filter(k=>allPlans(doc)[k].week===1))doc=removePlan(doc,k)
 assert.equal(Object.values(allPlans(doc)).some(r=>r.week===1),false)
 assert.equal(doc.weeks[1][0].list[0].log[0].w,'60')
})
test('uid works even when crypto.randomUUID is unavailable',t=>{
 const orig=globalThis.crypto
 Object.defineProperty(globalThis,'crypto',{configurable:true,value:{getRandomValues:orig.getRandomValues.bind(orig)}})
 t.after(()=>Object.defineProperty(globalThis,'crypto',{configurable:true,value:orig}))
 const id=uid()
 assert.match(id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
})
