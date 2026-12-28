import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createRequire} from 'node:module'

const bundle=await build({
 stdin:{
  contents:`import Progress from './app/Progress';import {SwapPicker} from './app/Training';import {renderToStaticMarkup} from 'react-dom/server';export * from './app/analytics';export * from './app/catalog';export * from './app/journal';export const renderProgress=props=>renderToStaticMarkup(<Progress {...props}/>);export const renderSwap=props=>renderToStaticMarkup(<SwapPicker {...props}/>);`,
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
const {catalog,e1rm,workingSetsOf,muscleVolume,exerciseStats,parseBackup,renderProgress,renderSwap}=mod.exports

const cat=catalog()
const week1=Date.UTC(2026,11,12,8)
const week2=Date.UTC(2026,11,19,8)
const sampleDb={
 profile:{name:'علی',level:'متوسط'},
 plan:[
  {day:0,title:'سینه',list:[{name:'پرس سینه هالتر',sets:3,reps:10,rpe:7}]},
  {day:2,title:'پشت',list:[{name:'لت سیم‌کش',sets:3,reps:10,rpe:7}]},
  {day:4,title:'پا',list:[{name:'اسکوات هالتر',sets:3,reps:8,rpe:8}]}
 ],
 weeks:{
  [week1]:[
   {day:0,title:'سینه',list:[{name:'پرس سینه هالتر',sets:3,reps:10,rpe:7,done:true,log:[{w:'20',r:12,warmup:true},{w:'60',r:10},{w:'60',r:10},{w:'60',r:10}]}]},
   {day:2,title:'پشت',list:[{name:'لت سیم‌کش',sets:3,reps:10,rpe:7,done:true,log:[{w:'50',r:10},{w:'50',r:10},{w:'50',r:10}]}]},
   {day:4,title:'پا',list:[{name:'اسکوات هالتر',sets:3,reps:8,rpe:8,done:true,log:[{w:'80',r:8},{w:'80',r:8},{w:'80',r:8}]},{name:'ددلیفت رومانیایی',sets:3,reps:10,rpe:7,done:true,log:[{w:'60',r:10},{w:'60',r:10},{w:'60',r:10}]}]}
  ],
  [week2]:[
   {day:0,title:'سینه',list:[{name:'پرس سینه هالتر',sets:3,reps:10,rpe:7,done:true,log:[{w:'20',r:12,warmup:true},{w:'65',r:10},{w:'65',r:10},{w:'65',r:10}]}]},
   {day:2,title:'پشت',list:[]},
   {day:4,title:'پا',list:[]}
  ]
 },
 chats:{c1:{id:'c1',title:'test',messages:[]}}
}

test('muscleVolume excludes warmup sets, counts targets, and detects push/pull/leg balance',()=>{
 const balanced=muscleVolume(sampleDb,cat,{week:week1})
 assert.equal(balanced.totalSets,12)
 assert.equal(balanced.byGroup.chest,3)
 assert.equal(balanced.byGroup.back,3)
 assert.equal(balanced.byGroup.legs,6)
 assert.equal(balanced.byMuscle.lats,3)
 assert.equal(balanced.byMuscle.quadriceps,3)
 assert.equal(balanced.byMuscle.hamstrings,3)
 assert.match(balanced.balanceNotes[0],/متعادل/)

 const pushHeavyDb=structuredClone(sampleDb)
 pushHeavyDb.weeks[week2][0].list.push(
  {name:'پرس بالا سینه دمبل',sets:3,reps:10,done:true},
  {name:'پرس سرشانه دمبل',sets:3,reps:10,done:true}
 )
 const unbalanced=muscleVolume(pushHeavyDb,cat,{week:week2})
 assert.equal(unbalanced.totalSets,9)
 assert.ok(unbalanced.balanceNotes.some(n=>/فشار/.test(n)))
 assert.ok(unbalanced.balanceNotes.some(n=>/پا/.test(n)))
})

test('exerciseStats computes e1rm, ignores warmup in PRs, and detects new PRs',()=>{
 assert.equal(e1rm(100,1),100)
 assert.equal(e1rm(60,10),80)
 const history=[
  {date:new Date(week2),list:[{}],entries:[{name:'پرس سینه هالتر',done:true,log:[{w:'20',r:12,warmup:true},{w:'65',r:10},{w:'65',r:10}]}]},
  {date:new Date(week1),list:[{}],entries:[{name:'پرس سینه هالتر',done:true,log:[{w:'20',r:12,warmup:true},{w:'60',r:10},{w:'60',r:10}]}]}
 ]
 const {rows,prs}=exerciseStats(history,'پرس سینه هالتر')
 assert.equal(rows[0].max,65)
 assert.equal(rows[0].volume,1300)
 assert.equal(rows[0].e1rm,86.7)
 assert.equal(prs.bestWeight,65)
 assert.equal(prs.newWeight,true)
 assert.equal(prs.newE1rm,true)
 assert.equal(prs.newVolume,true)
})

test('parseBackup validates backup schema and rejects invalid files',()=>{
 const parsed=parseBackup(JSON.stringify({...sampleDb,extraGarbage:123}))
 assert.equal(parsed.db.extraGarbage,undefined)
 assert.equal(parsed.summary.weeksCount,2)
 assert.equal(parsed.summary.sessionsDone,4)
 assert.equal(parsed.summary.chatsCount,1)
 assert.throws(()=>parseBackup('not json'),/JSON/)
 assert.throws(()=>parseBackup(JSON.stringify({plan:[],weeks:{}})),/برنامهٔ پایه/)
 assert.throws(()=>parseBackup(JSON.stringify({plan:sampleDb.plan,weeks:{bad:[{day:0,title:'x',list:[]}]}})),/هفته‌های/)
})

test('Progress component renders muscle volume bars, balance note, and PR cards',()=>{
 const history=[
  {date:new Date(week2),list:[{}],entries:[{name:'پرس سینه هالتر',done:true,log:[{w:'65',r:10},{w:'65',r:10}]}]},
  {date:new Date(week1),list:[{}],entries:[{name:'پرس سینه هالتر',done:true,log:[{w:'60',r:10},{w:'60',r:10}]}]}
 ]
 const html=renderProgress({
  db:sampleDb,
  cat,
  week:week1,
  history,
  choices:['پرس سینه هالتر'],
  selected:'پرس سینه هالتر',
  onSelect:()=>{},
  fmt:d=>d.toLocaleDateString('fa-IR'),
  fa:n=>Number(n).toLocaleString('fa-IR')
 })
 assert.match(html,/حجم عضلات/)
 assert.match(html,/تخمین ۱RM/)
 assert.match(html,/رکورد جدید/)
})
test('partial logged sets and SwapPicker work cleanly',()=>{
 const partial={name:'پرس سینه هالتر',done:false,log:[{w:'60',r:10,done:true},{w:'60',r:10,done:false}]}
 assert.equal(workingSetsOf(partial).length,1)
 const partialDb=structuredClone(sampleDb)
 partialDb.weeks[week2][0].list[0]=partial
 const vol=muscleVolume(partialDb,cat,{week:week2})
 assert.equal(vol.byGroup.chest,1)
 const swapHtml=renderSwap({cat,plan:sampleDb.plan,profile:{place:'باشگاه'},currentName:'پرس سینه هالتر',onPick:()=>{}})
 assert.match(swapHtml,/پرس بالا سینه دمبل/)
 assert.match(swapHtml,/در برنامه/)
})
