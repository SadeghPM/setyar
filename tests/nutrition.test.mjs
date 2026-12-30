import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {createRequire} from 'node:module'

const bundle=await build({
 stdin:{
  contents:`import Food from './app/Food';import Profile from './app/Profile';import {renderToStaticMarkup} from 'react-dom/server';export * from './app/nutrition';export * from './app/journal';export * from './app/chatTools';export const renderFood=props=>renderToStaticMarkup(<Food {...props}/>);export const renderProfile=props=>renderToStaticMarkup(<Profile {...props} Field={({value})=><input value={value} readOnly/>}/>);`,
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
const {estimateTargets,foodPrompt,parseFoodGuide,parseBackup,buildChatPrompt,renderFood,renderProfile}=mod.exports

const sampleProfile={
 name:'امیر',
 gender:'مرد',
 age:'28',
 height:'178',
 weight:'82',
 target:'76',
 goals:['کاهش چربی'],
 dietTags:['پروتئین بالا','اقتصادی'],
 dietNotes:'حساسیت به ماهی دارم'
}
const samplePlan=[
 {day:0,title:'فشار',list:[{name:'پرس سینه هالتر',sets:3,reps:10,rpe:7}]},
 {day:2,title:'کشش',list:[{name:'زیربغل سیم کش از بالا',sets:3,reps:10,rpe:7}]},
 {day:4,title:'پا',list:[{name:'اسکوات با هالتر',sets:3,reps:8,rpe:8}]}
]

test('estimateTargets adapts calories and protein to goal and weight',()=>{
 const cut=estimateTargets(sampleProfile,samplePlan)
 const bulk=estimateTargets({...sampleProfile,weight:'65',target:'72',goals:['عضله‌سازی']},samplePlan)
 const noWeight=estimateTargets({goals:['سلامت و تناسب اندام']},samplePlan)
 assert.equal(cut.hasWeight,true)
 assert.equal(cut.goalLabel,'کاهش چربی')
 assert.ok(cut.caloriesTrain>cut.caloriesRest)
 assert.ok(bulk.caloriesTrain>cut.caloriesTrain)
 assert.equal(noWeight.hasWeight,false)
 assert.ok(noWeight.protein>0&&noWeight.waterLiters>0)
})

test('foodPrompt includes dietary restrictions, workout days and separate training/rest meals',()=>{
 const prompt=foodPrompt({profile:sampleProfile},samplePlan,'ناهار سر کار هستم')
 assert.match(prompt,/حساسیت به ماهی دارم/)
 assert.match(prompt,/پروتئین بالا/)
 assert.match(prompt,/ناهار سر کار هستم/)
 assert.match(prompt,/شنبه/)
 assert.match(prompt,/trainingMeals/)
 assert.match(prompt,/restMeals/)
 assert.match(prompt,/NEVER mention/)
})

test('parseFoodGuide validates split schema, legacy schema, Persian digits and rejects malformed guides',()=>{
 const splitValid=JSON.stringify({
  summary:'تمرکز بر پروتئین بالا و کاهش چربی تدریجی.',
  caloriesTrain:'۲۳۰۰',
  caloriesRest:2050,
  protein:'۱۵۰',
  waterLiters:'۲٫۹',
  trainingNote:'قبل تمرین کربوهیدرات بخور.',
  restNote:'کربوهیدرات شام را کمتر کن.',
  trainingMeals:[
   {id:'t_b',title:'صبحانه',timing:'صبح',options:['تخم‌مرغ + نان سنگک']},
   {id:'t_w',title:'قبل و بعد تمرین',timing:'اطراف تمرین',options:['موز و قهوه']}
  ],
  restMeals:[
   {id:'r_b',title:'صبحانه',timing:'صبح',options:['پنیر و گردو']},
   {id:'r_s',title:'میان‌وعده',timing:'عصر',options:['ماست و سیب']}
  ],
  rules:['پروتئین در هر وعده']
 })
 const parsed=parseFoodGuide('```json\n'+splitValid+'\n```')
 assert.equal(parsed.caloriesTrain,2300)
 assert.equal(parsed.caloriesRest,2050)
 assert.equal(parsed.protein,150)
 assert.equal(parsed.waterLiters,2.9)
 assert.equal(parsed.trainingMeals[1].title,'قبل و بعد تمرین')
 assert.equal(parsed.restMeals[1].title,'میان‌وعده')

 const legacy=parseFoodGuide(JSON.stringify({
  summary:'راهنما',
  caloriesTrain:2200,
  caloriesRest:1950,
  protein:140,
  waterLiters:2.8,
  meals:[{id:'b',title:'صبحانه',timing:'صبح',training:['گزینه تمرین'],rest:['گزینه استراحت']}]
 }))
 assert.equal(legacy.trainingMeals[0].options[0],'گزینه تمرین')
 assert.equal(legacy.restMeals[0].options[0],'گزینه استراحت')

 assert.throws(()=>parseFoodGuide('not json'))
 assert.throws(()=>parseFoodGuide(JSON.stringify({summary:'کوتاه',caloriesTrain:50,caloriesRest:2000,protein:100,waterLiters:2,trainingMeals:[],restMeals:[]})))
})

test('parseBackup preserves foodGuide and buildChatPrompt includes diet preferences',()=>{
 const backup=parseBackup(JSON.stringify({
  plan:samplePlan,
  weeks:{},
  foodGuide:{summary:'راهنما',caloriesTrain:2200,caloriesRest:1950,protein:140,waterLiters:2.8,meals:[]}
 }))
 assert.equal(backup.db.foodGuide.protein,140)
 assert.throws(()=>parseBackup(JSON.stringify({plan:samplePlan,weeks:{},foodGuide:'invalid'})))

 const chatSys=buildChatPrompt({db:{profile:sampleProfile,plan:samplePlan,weeks:{},foodGuide:backup.db.foodGuide},week:Date.UTC(2026,11,19,8),day:0})
 assert.match(chatSys,/حساسیت به ماهی دارم/)
 assert.match(chatSys,/پروتئین بالا/)
 assert.match(chatSys,/foodGuide/)
})

test('Food and Profile components render dietary controls and generated meal guide',()=>{
 const fa=n=>Number(n).toLocaleString('fa-IR')
 const emptyHtml=renderFood({
  db:{profile:{},coach:{provider:'google'}},
  plan:samplePlan,
  busy:false,
  fa
 })
 assert.match(emptyHtml,/وزن فعلی در پروفایل ثبت نشده/)
 assert.match(emptyHtml,/ساخت راهنمای تغذیه با هوش مصنوعی/)

 const filledHtml=renderFood({
  db:{
   profile:sampleProfile,
   coach:{provider:'puter'},
   foodGuide:{
    summary:'راهنمای کاهش چربی ویژه تو',
    caloriesTrain:2300,
    caloriesRest:2050,
    protein:150,
    waterLiters:2.9,
    trainingNote:'نکته روز تمرین',
    restNote:'نکته روز استراحت',
    trainingMeals:[{id:'b',title:'صبحانه',timing:'صبح',options:['املت ۳ تخم‌مرغ']}],
    restMeals:[{id:'rb',title:'صبحانه',timing:'صبح',options:['پنیر و گردو']}],
    rules:['آب کافی بنوش']
   }
  },
  plan:samplePlan,
  busy:false,
  fa
 })
 assert.match(filledHtml,/راهنمای کاهش چربی ویژه تو/)
 assert.match(filledHtml,/املت ۳ تخم‌مرغ/)
 assert.match(filledHtml,/آب کافی بنوش/)
 assert.match(filledHtml,/aria-expanded="false"/)
 assert.doesNotMatch(filledHtml,/ویرایش ترجیحات غذایی/)

 const profileHtml=renderProfile({
  saved:sampleProfile,
  fa,
  status:'روی دستگاه'
 })
 assert.match(profileHtml,/ترجیحات و محدودیت‌های غذایی/)
})
