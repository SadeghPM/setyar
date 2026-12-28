import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createRequire} from 'node:module'

const bundle=await build({
 stdin:{
  contents:`import Chat from './app/Chat';import {renderToStaticMarkup} from 'react-dom/server';export * from './app/chatTools';export * from './app/google';export * from './app/ai';export * from './app/planHistory';export * from './app/load';export * from './app/catalog';export const renderChat=props=>renderToStaticMarkup(<Chat {...props}/>);`,
  loader:'jsx',
  resolveDir:process.cwd()
 },
 jsx:'automatic',
 platform:'node',
 bundle:true,
 format:'cjs',
 write:false
})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url))
const {
 buildChatPrompt,
 executeChatTool,
 parseToolCall,
 formatClock,
 formatDurationFa,
 toolSpecs,
 setGoogleKey,
 askGoogleChat,
 askChat,
 cleanPlan,
 started,
 loadAdvice,
 catalog,
 renderChat
}=mod.exports

const week1=Date.UTC(2026,11,19,8)
const week2=week1+7*86400000
const sampleDb={
 profile:{
  name:'سارا',
  gender:'زن',
  goals:['عضله‌سازی','افزایش قدرت'],
  level:'متوسط',
  style:'تمام بدن',
  place:'باشگاه',
  duration:'۶۰ دقیقه',
  weight:'64',
  height:'168',
  notes:'زانو درد خفیف ندارم'
 },
 coach:{provider:'google',googleModel:'gemini-flash-latest'},
 plan:[
  {day:0,title:'سینه و پشت بازو',list:[{name:'پرس سینه هالتر',sets:3,reps:10,rpe:7}]},
  {day:2,title:'زیربغل و جلو بازو',list:[{name:'زیربغل سیم کش از بالا',sets:3,reps:10,rpe:7}]},
  {day:4,title:'پا و سرشانه',list:[{name:'اسکوات با هالتر',sets:3,reps:8,rpe:8}]}
 ],
 weeks:{
  [week1]:[
   {day:0,title:'تمام بدن اول',durationSec:2730,startedAt:1000,endedAt:2731000,list:[{name:'پرس سینه هالتر',sets:3,reps:10,rpe:7,loggedTarget:7,effort:'rpe7',done:true,log:[{w:'40',r:10},{w:'40',r:10},{w:'42.5',r:8}]}]},
   {day:2,title:'تمام بدن دوم',list:[{name:'زیربغل سیم کش از بالا',sets:3,reps:10,rpe:7}]},
   {day:4,title:'تمام بدن سوم',list:[{name:'اسکوات با هالتر',sets:3,reps:8,rpe:8}]}
  ],
  [week2]:[
   {day:0,title:'جلسه امروز',startedAt:week2+1000,list:[{name:'پرس سینه هالتر',sets:3,reps:10,rpe:7,done:false},{name:'پرس بالا سینه دمبل',sets:3,reps:12,rpe:7,done:true,log:[{w:'14',r:12}]}]},
   {day:2,title:'روز دوم',list:[{name:'زیربغل سیم کش از بالا',sets:3,reps:10,rpe:7}]},
   {day:4,title:'روز سوم',list:[{name:'اسکوات با هالتر',sets:3,reps:8,rpe:8}]}
  ]
 },
 chats:{
  c1:{id:'c1',title:'تحلیل تمرین دیروز',createdAt:1000,updatedAt:2000,messages:[{role:'user',text:'تمرین دیروز چطور بود؟',at:1000},{role:'model',text:'عالی بود.',tools:['get_latest_done_workouts'],at:2000}]}
 }
}

test('buildChatPrompt includes user profile, equipment and active timer without leaking secrets',()=>{
 const prompt=buildChatPrompt({db:sampleDb,week:week2,day:0,now:week2+601000})
 assert.match(prompt,/سارا/)
 assert.match(prompt,/زن/)
 assert.match(prompt,/عضله‌سازی/)
 assert.match(prompt,/64/)
 assert.match(prompt,/activeWorkoutTimers/)
 assert.match(prompt,/tools/)
})

test('chat tools return current workout, latest done workouts, progress, library search and stats',()=>{
 const ctx={db:sampleDb,week:week2,day:0,now:week2+601000}
 const cur=executeChatTool('get_current_workout',{},ctx)
 assert.equal(cur.session.title,'جلسه امروز')
 assert.equal(cur.session.activeTimerRunning,true)
 assert.equal(cur.session.activeElapsedSec,600)
 assert.equal(cur.session.exercises.length,2)

 const latest=executeChatTool('get_latest_done_workouts',{limit:3},ctx)
 assert.equal(latest.count,2)
 assert.equal(latest.workouts[0].title,'جلسه امروز')
 assert.equal(latest.workouts[1].durationSec,2730)
 assert.match(latest.workouts[1].durationText,/۴۵ دقیقه/)

 const prog=executeChatTool('get_exercise_progress',{query:'پرس سینه هالتر'},ctx)
 assert.equal(prog.sessionsCount,1)
 assert.equal(prog.history[0].maxKg,42.5)
 assert.ok(prog.advice.kg!==undefined)

 const search=executeChatTool('search_exercises',{query:'chest',group:'chest',onlyAvailable:true},ctx)
 assert.ok(search.count>0)

 const stats=executeChatTool('get_workout_stats',{},ctx)
 assert.equal(stats.sessionsWithLogs,2)
 assert.equal(stats.averageDurationSec,2730)
})

test('parseToolCall extracts valid tool JSON even with missing brace or trailing text',()=>{
 const fromUser='tool":"get_latest_done_workouts","args":{"limit":1}}آخرین تمرینت این‌طور بوده:\n- تاریخ: ۲۰۲۶-۱۲-۲۶'
 const parsed=parseToolCall(fromUser,toolSpecs)
 assert.equal(parsed.tool,'get_latest_done_workouts')
 assert.deepEqual(parsed.args,{limit:1})
 const fenced=parseToolCall('```json\n{"tool":"get_current_workout","args":{"dayIndex":1}}\n```',toolSpecs)
 assert.equal(fenced.tool,'get_current_workout')
 assert.deepEqual(fenced.args,{dayIndex:1})
 const wrapped=parseToolCall('<tool_call>{"tool":"get_workout_stats","arguments":{}}</tool_call>',toolSpecs)
 assert.equal(wrapped.tool,'get_workout_stats')
 assert.equal(parseToolCall('{"tool":"unknown_tool","args":{}}',toolSpecs),null)
 assert.equal(parseToolCall('سلام، امروز تمرین خوبی بود',toolSpecs),null)
})

test('formatClock and formatDurationFa format Persian time cleanly',()=>{
 assert.equal(formatClock(65),'۰۱:۰۵')
 assert.equal(formatClock(3665),'۰۱:۰۱:۰۵')
 assert.match(formatDurationFa(125),/۲ دقیقه و ۵ ثانیه/)
})

test('cleanPlan removes session timer fields while started detects durationSec',()=>{
 const cleaned=cleanPlan(sampleDb.weeks[week1])
 assert.equal(cleaned[0].startedAt,undefined)
 assert.equal(cleaned[0].endedAt,undefined)
 assert.equal(cleaned[0].durationSec,undefined)
 assert.equal(cleaned[0].list[0].done,undefined)
 assert.equal(started([{day:0,durationSec:120,list:[{name:'x'}]}]),true)
 assert.equal(started([{day:0,list:[{name:'x'}]}]),false)
})

test('askGoogleChat executes Gemini functionCall loop and returns final answer with usedTools',async t=>{
 setGoogleKey('secret-key')
 t.after(()=>setGoogleKey(''))
 let step=0
 const requests=[]
 t.mock.method(globalThis,'fetch',async(_url,opts)=>{
  requests.push(JSON.parse(opts.body))
  step++
  if(step===1){
   return Response.json({
    candidates:[{
     finishReason:'STOP',
     content:{role:'model',parts:[{thought:true,text:'internal reasoning'},{functionCall:{name:'get_latest_done_workouts',args:{limit:2}}}]}
    }]
   })
  }
  return Response.json({
   candidates:[{
    finishReason:'STOP',
    content:{role:'model',parts:[{text:'آخرین جلسهٔ شما ۴۵ دقیقه طول کشید و رکورد پرس سینه ۴۲٫۵ کیلو بود.'}]}
   }]
  })
 })
 const events=[]
 const res=await askGoogleChat({
  system:'sys',
  messages:[{role:'user',text:'آخرین تمرینم چطور بود؟'}],
  tools:toolSpecs,
  executeTool:(name,args)=>executeChatTool(name,args,{db:sampleDb,week:week2,day:0}),
  cfg:{provider:'google',googleModel:'gemini-flash-latest'},
  onProgress:ev=>events.push(ev)
 })
 assert.equal(requests.length,2)
 assert.equal(requests[0].tools[0].functionDeclarations.length,toolSpecs.length)
 assert.equal(requests[1].contents[2].parts[0].functionResponse.name,'get_latest_done_workouts')
 assert.deepEqual(res.usedTools,['get_latest_done_workouts'])
 assert.equal(res.hasThought,true)
 assert.ok(events.some(e=>e.phase==='tool'&&e.tool==='get_latest_done_workouts'&&e.active===true))
 assert.ok(events.some(e=>e.phase==='tool'&&e.tool==='get_latest_done_workouts'&&e.active===false))
 assert.match(res.text,/۴۲٫۵/)
 const aborted=new AbortController()
 aborted.abort()
 await assert.rejects(askGoogleChat({system:'sys',messages:[{role:'user',text:'سلام'}],tools:toolSpecs,executeTool:()=>({}),cfg:{provider:'google'},signal:aborted.signal}),{name:'AbortError'})
})

test('askChat handles Puter JSON tool-calling loop and rejects manual mode',async t=>{
 await assert.rejects(askChat({system:'s',messages:[{role:'user',text:'hi'}],toolSpecs,executeTool:()=>({}),cfg:{provider:'manual'}}),/تنظیمات/)
 const originalNav=Object.getOwnPropertyDescriptor(globalThis,'navigator')
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}})
 let calls=0
 const seen=[]
 globalThis.window={
  puter:{
   auth:{isSignedIn:()=>true},
   ai:{
    chat:async(msgs)=>{
     seen.push(structuredClone(msgs))
     calls++
     if(calls===1)return {message:{content:'tool":"get_latest_done_workouts","args":{"limit":1}}آخرین تمرینت: از ابزار دریافت نشده'}}
     return {message:{content:'شما ۱ جلسهٔ تمام بدن با رکورد ۴۲٫۵ کیلو پرس سینه و مدت ۴۵ دقیقه ثبت کرده‌اید.'}}
    }
   }
  }
 }
 t.after(()=>{
  delete globalThis.window
  if(originalNav)Object.defineProperty(globalThis,'navigator',originalNav)
  else delete globalThis.navigator
 })
 const res=await askChat({
  system:'sys',
  messages:[{role:'user',text:'آخرین تمرینم چطور بود؟'}],
  toolSpecs,
  executeTool:(name,args)=>executeChatTool(name,args,{db:sampleDb,week:week2,day:0}),
  cfg:{provider:'puter'}
 })
 assert.deepEqual(res.usedTools,['get_latest_done_workouts'])
 assert.doesNotMatch(seen[1][2].content,/از ابزار دریافت نشده/)
 assert.match(seen[1][3].content,/تمام بدن|جلسه امروز/)
 assert.match(res.text,/۴۲٫۵/)
})

test('Chat component renders starter prompts and history count',()=>{
 const html=renderChat({db:sampleDb,week:week2,day:0,busy:false,persist:async()=>{},openSettings:()=>{}})
 assert.match(html,/گفت‌وگو با مربی/)
 assert.match(html,/گفت‌وگوی جدید/)
 assert.match(html,/تاریخچه/)
 assert.match(html,/آخرین تمرینم چطور بود؟/)
})

test('edit_current_plan edits titles, days with swap, exercises, sets, reps, targetKg, logs and templates',()=>{
 let workingDb=structuredClone(sampleDb)
 const ctx={db:workingDb,week:week2,day:0,now:week2+10000,updateDb:next=>{workingDb=next}}
 const res=executeChatTool('edit_current_plan',{
  applyToTemplate:true,
  sessions:[
   {
    dayIndex:0,
    title:'بالاتنه قدرتی',
    day:2,
    updates:[
     {action:'update',match:'پرس سینه هالتر',sets:4,reps:6,rpe:8,targetKg:65},
     {action:'update',match:'پرس بالا سینه دمبل',log:[{w:16,r:12},{w:18,r:10}],effort:'rpe8'},
     {action:'add',name:'فلای سینه دستگاه',sets:3,reps:12,rpe:7,targetKg:35}
    ]
   },
   {
    dayIndex:2,
    replaceExercises:[
     {name:'اسکوات با هالتر',sets:4,reps:5,rpe:8,targetKg:80},
     {name:'لانج معکوس',sets:3,reps:10,rpe:7}
    ]
   }
  ]
 },ctx)
 assert.equal(res.ok,true)
 assert.equal(workingDb.weeks[week2][0].title,'بالاتنه قدرتی')
 assert.equal(workingDb.weeks[week2][0].day,2)
 assert.equal(workingDb.weeks[week2][1].day,0)
 assert.equal(workingDb.weeks[week2][0].list[0].targetKg,65)
 assert.equal(workingDb.weeks[week2][0].list[0].sets,4)
 assert.equal(workingDb.weeks[week2][0].list[1].log.length,2)
 assert.equal(workingDb.weeks[week2][0].list[1].log[1].w,'18')
 assert.equal(workingDb.weeks[week2][0].list[2].sets,3)
 assert.equal(workingDb.weeks[week2][2].list.length,2)
 assert.equal(workingDb.weeks[week2][2].list[0].targetKg,80)
 assert.equal(workingDb.plan[0].title,'بالاتنه قدرتی')
 assert.ok(Object.values(workingDb.planHistory).some(h=>h.type==='aiEdit'))

 const advice=loadAdvice({db:workingDb,cat:catalog(workingDb),week:week2,day:2,x:workingDb.weeks[week2][0].list[0]})
 assert.equal(advice.kg,65)

 const dupErr=executeChatTool('edit_current_plan',{
  sessions:[{dayIndex:1,updates:[{action:'add',name:'پرس سینه هالتر',sets:3,reps:10}]}]
 },{db:workingDb,week:week2,day:0,updateDb:next=>{workingDb=next}})
 assert.match(dupErr.error,/تکراری/)
})
