import {askPuter} from './ai.js'
import {askGoogle} from './google.js'

const faDays=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه']
const numberText=s=>String(s??'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/٫/g,'.')
const num=v=>{const n=Number(numberText(v));return Number.isFinite(n)&&n>0?n:0}

export function estimateTargets(profile={},plan=[]){
 const weight=num(profile.weight)
 const target=num(profile.target)
 const height=num(profile.height)
 const age=num(profile.age)
 const goals=profile.goals||[]
 const isMale=profile.gender==='مرد'
 const isFemale=profile.gender==='زن'
 const sessions=Array.isArray(plan)&&plan.length?plan.length:3
 const cutting=goals.includes('کاهش چربی')||(target>0&&weight>0&&target<weight-0.5)
 const bulking=!cutting&&(goals.includes('عضله‌سازی')||goals.includes('افزایش قدرت')||(target>0&&weight>0&&target>weight+0.5))
 const goalLabel=cutting?'کاهش چربی':bulking?'عضله‌سازی':'تناسب اندام و نگهداری'

 if(!weight){
  return {
   hasWeight:false,
   goalLabel,
   caloriesTrain:cutting?1950:bulking?2550:2200,
   caloriesRest:cutting?1750:bulking?2300:2000,
   protein:120,
   waterLiters:2.5,
   sessions
  }
 }

 const h=height||170
 const a=age||28
 const genderShift=isMale?5:isFemale?-161:-78
 const bmr=10*weight+6.25*h-5*a+genderShift
 const activity=1.35+Math.min(sessions,5)*0.05
 const tdee=Math.round(bmr*activity/10)*10
 const shift=cutting?-350:bulking?250:0
 const base=Math.max(1300,tdee+shift)
 const caloriesTrain=Math.round((base+120)/10)*10
 const caloriesRest=Math.round((base-120)/10)*10
 const refWeight=cutting&&target>0?Math.min(weight,(weight+target)/2):weight
 const protein=Math.round(refWeight*(cutting?1.9:bulking?1.8:1.6)/5)*5
 const waterLiters=Math.round(Math.max(2,weight*0.035)*10)/10

 return {
  hasWeight:true,
  goalLabel,
  caloriesTrain,
  caloriesRest,
  protein,
  waterLiters,
  sessions
 }
}

export function foodPrompt(db={},plan=[],userNote=''){
 const p=db.profile||{}
 const targets=estimateTargets(p,plan)
 const body={}
 for(const k of ['age','height','weight','target','waist','fat']){
  const v=num(p[k])
  if(v)body[k]=v
 }
 const workoutDays=(Array.isArray(plan)?plan:[]).map(s=>({
  day:faDays[s.day]||'',
  title:s.title,
  exercisesCount:s.list?.length||0
 }))
 const context={
  gender:p.gender||undefined,
  goals:p.goals?.length?p.goals:undefined,
  level:p.level||undefined,
  duration:p.duration||undefined,
  bodyMetrics:Object.keys(body).length?body:undefined,
  dietTags:p.dietTags?.length?p.dietTags:undefined,
  dietNotes:p.dietNotes||undefined,
  trainingDays:workoutDays,
  anchorTargets:targets,
  userRequest:userNote?.trim()||undefined
 }

 const example={
  summary:'تمرکز روی پروتئین کافی و کربوهیدرات بیشتر در روزهای تمرین برای ریکاوری بهتر.',
  caloriesTrain:targets.caloriesTrain,
  caloriesRest:targets.caloriesRest,
  protein:targets.protein,
  waterLiters:targets.waterLiters,
  trainingNote:'در روزهای تمرین، یک وعده کربوهیدرات ساده یا پیچیده ۱ تا ۲ ساعت قبل از باشگاه کمک زیادی به انرژی می‌کند.',
  restNote:'در روزهای استراحت حجم برنج و نان را کمی کمتر کن اما سهم پروتئین را ثابت نگه دار.',
  trainingMeals:[
   {
    id:'t_breakfast',
    title:'صبحانه',
    timing:'۱ ساعت بعد از بیداری',
    options:['۳ عدد تخم‌مرغ + ۲ کف دست نان سنگک + سبزی','عدسی یک کاسه متوسط + ۱ کف دست نان + ۱ تخم‌مرغ']
   },
   {
    id:'t_lunch',
    title:'ناهار',
    timing:'وعده اصلی میانی روز',
    options:['۱۵۰ گرم سینه مرغ یا ماهی + ۱۰ قاشق برنج + سالاد','خورشت کم‌روغن با گوشت + ۸ قاشق برنج + ماست']
   },
   {
    id:'t_around_workout',
    title:'قبل و بعد تمرین',
    timing:'۱.۵ ساعت قبل و تا ۲ ساعت بعد تمرین',
    options:['قبل تمرین: ۱ عدد موز + ۱ قاشق کره بادام‌زمینی یا قهوه','بعد تمرین: ۱ لیوان شیر کم‌چرب یا ماست یونانی + ۱ مشت مغز یا میوه']
   },
   {
    id:'t_dinner',
    title:'شام',
    timing:'۲ تا ۳ ساعت قبل از خواب',
    options:['۱۵۰ گرم ماهی یا مرغ گریل + سیب‌زمینی آب‌پز متوسط + سبزیجات','املت سفیده و تخم‌مرغ کامل + ۱ کف دست نان + سالاد']
   }
  ],
  restMeals:[
   {
    id:'r_breakfast',
    title:'صبحانه',
    timing:'۱ ساعت بعد از بیداری',
    options:['۲ عدد تخم‌مرغ + پنیر کم‌چرب ۳۰ گرم + ۱ کف دست نان سنگک','املت گوجه با ۲ تخم‌مرغ + سبزی خوردن + ۱ کف دست نان']
   },
   {
    id:'r_lunch',
    title:'ناهار',
    timing:'وعده اصلی میانی روز',
    options:['۱۵۰ گرم مرغ یا گوشت کبابی + ۶ قاشق برنج + سالاد فصل','خوراک لوبیا چیتی یا عدس با مرغ + ۱ کف دست نان']
   },
   {
    id:'r_snack',
    title:'میان‌وعده',
    timing:'عصر',
    options:['۱ لیوان ماست یا کفیر + ۱ عدد سیب و ۵ عدد بادام','۱ عدد میوه فصل + ۲۰ گرم پنیر یا ۱ تخم‌مرغ آب‌پز']
   },
   {
    id:'r_dinner',
    title:'شام',
    timing:'۲ تا ۳ ساعت قبل از خواب',
    options:['خوراک مرغ و سبزیجات بخارپز با ۱ قاشق روغن زیتون','سوپ جو و سینه مرغ یک کاسه بزرگ + سالاد']
   }
  ],
  rules:[
   'در هر وعده اصلی یک منبع پروتئین به اندازه یک کف دست قرار بده.',
   'در روزهای تمرین کربوهیدرات را دور تمرین متمرکز کن.',
   'نوشیدن آب را در طول روز پخش کن.'
  ]
 }

 return [
  'Create a practical, personalized Persian nutrition GUIDE (not a strict calorie tracker) tailored to the user profile, dietary preferences, and 3-day workout schedule.',
  'Use familiar Iranian home foods and everyday serving units (قاشق غذاخوری، کف دست نان، لیوان، عدد، گرم). Respect all dietary tags, allergies, budget/simplicity preferences, and userRequest strictly.',
  'Separate training days from rest days completely: trainingMeals is ONLY for workout days, and restMeals is ONLY for non-workout rest days.',
  'CRITICAL: Inside restMeals (including title, timing, and options), the user does NOT train—NEVER mention تمرین، قبل تمرین، بعد تمرین، پس از تمرین، باشگاه or workout timing.',
  'Do not give medical diagnoses or prescribe supplements/drugs. Keep text concise and clear in Persian.',
  'Return JSON ONLY matching this exact schema (4 meal objects in trainingMeals and 4 in restMeals, 2-3 practical options per meal, 3-4 short rules). Use integers for caloriesTrain, caloriesRest, protein and number for waterLiters:',
  JSON.stringify(example),
  'User context: '+JSON.stringify(context)
 ].join('\n')
}

export function parseFoodGuide(raw){
 const bad=()=>{throw Error('پاسخ راهنمای تغذیه معتبر نیست. دوباره تلاش کن.')}
 let data
 try{
  const cleaned=numberText(raw).trim().replace(/^```(?:json)?/i,'').replace(/```$/,'').trim()
  try{data=JSON.parse(cleaned)}catch{
   const start=cleaned.indexOf('{'),end=cleaned.lastIndexOf('}')
   if(start<0||end<=start)throw Error()
   data=JSON.parse(cleaned.slice(start,end+1))
  }
 }catch{bad()}
 if(!data||typeof data!=='object'||Array.isArray(data))bad()
 const str=v=>typeof v==='string'&&v.trim().length>0?v.trim():''
 const pos=(v,min,max)=>{const n=Number(numberText(v));return Number.isFinite(n)&&n>=min&&n<=max?n:0}
 const summary=str(data.summary)
 const trainingNote=str(data.trainingNote)
 const restNote=str(data.restNote)
 const caloriesTrain=Math.round(pos(data.caloriesTrain,900,6000))
 const caloriesRest=Math.round(pos(data.caloriesRest,900,6000))
 const protein=Math.round(pos(data.protein,30,350))
 const waterLiters=Math.round(pos(data.waterLiters,1,8)*10)/10
 if(!summary||!caloriesTrain||!caloriesRest||!protein||!waterLiters)bad()
 const parseMeals=(arr,prefix)=>{
  if(!Array.isArray(arr)||!arr.length)bad()
  return arr.slice(0,6).map((m,i)=>{
   if(!m||typeof m!=='object')bad()
   const title=str(m.title)
   const timing=str(m.timing)
   const options=Array.isArray(m.options)?m.options.map(str).filter(Boolean).slice(0,4):[]
   if(!title||!options.length)bad()
   return {id:str(m.id)||prefix+i,title,timing,options}
  })
 }
 let trainingMeals,restMeals
 if(Array.isArray(data.trainingMeals)&&Array.isArray(data.restMeals)){
  trainingMeals=parseMeals(data.trainingMeals,'t_')
  restMeals=parseMeals(data.restMeals,'r_')
 }else if(Array.isArray(data.meals)&&data.meals.length){
  trainingMeals=[];restMeals=[]
  data.meals.slice(0,6).forEach((m,i)=>{
   if(!m||typeof m!=='object')bad()
   const title=str(m.title),timing=str(m.timing)
   const training=Array.isArray(m.training)?m.training.map(str).filter(Boolean).slice(0,4):[]
   const rest=Array.isArray(m.rest)?m.rest.map(str).filter(Boolean).slice(0,4):[]
   if(!title||!training.length||!rest.length)bad()
   const id=str(m.id)||'meal_'+i
   trainingMeals.push({id:'t_'+id,title,timing,options:training})
   restMeals.push({id:'r_'+id,title,timing,options:rest})
  })
 }else bad()
 const rules=Array.isArray(data.rules)?data.rules.map(str).filter(Boolean).slice(0,6):[]
 return {summary,caloriesTrain,caloriesRest,protein,waterLiters,trainingNote,restNote,trainingMeals,restMeals,rules}
}

export async function generateFoodGuide(db,plan,userNote=''){
 const cfg=db.coach||{}
 const prompt=foodPrompt(db,plan,userNote)
 let raw
 if(cfg.provider==='google')raw=await askGoogle(prompt,cfg,true)
 else if(cfg.provider==='puter')raw=await askPuter(prompt,cfg)
 else throw Error('در تنظیمات هوش مصنوعی پروفایل، گوگل یا Puter را انتخاب کن یا از حالت دستی استفاده کن.')
 return parseFoodGuide(raw)
}
