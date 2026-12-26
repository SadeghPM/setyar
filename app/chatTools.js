import {catalog,equipmentFor,fits,gearLabels,groups,searchMoves,units} from './catalog'
import {actualOf,actualText,targetOf} from './intensity'
import {loadAdvice} from './load'

const faDays=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه']
const numberText=s=>String(s??'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c))
export function currentWeekStart(now=Date.now()){
 const d=new Date(now)
 return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+1)%7,8)
}
function sessionDate(t,day){
 const d=new Date(+t)
 d.setDate(d.getDate()+day)
 return d
}
export function formatDurationFa(sec){
 const s=Math.max(0,Math.round(Number(sec)||0))
 const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),r=s%60
 const fa=n=>n.toLocaleString('fa-IR')
 if(h)return fa(h)+' ساعت و '+fa(m)+' دقیقه'
 if(m)return r?fa(m)+' دقیقه و '+fa(r)+' ثانیه':fa(m)+' دقیقه'
 return fa(r)+' ثانیه'
}
export function formatClock(sec){
 const s=Math.max(0,Math.floor(Number(sec)||0))
 const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),r=s%60
 const pad=n=>String(n).padStart(2,'0').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])
 return (h?pad(h)+':':'')+pad(m)+':'+pad(r)
}

export const toolSpecs=[
 {
  name:'get_current_workout',
  labelFa:'برنامه جلسه فعلی',
  description:'Get the user current or selected workout session (exercises, sets, reps, target RPE, completion status, logged sets, load advice, and workout timer/duration).',
  parameters:{
   type:'OBJECT',
   properties:{
    dayIndex:{type:'INTEGER',description:'Optional session index 0, 1, or 2. Omit to read the currently selected session.'}
   }
  }
 },
 {
  name:'get_latest_done_workouts',
  labelFa:'آخرین تمرین‌های انجام‌شده',
  description:'Get the latest completed or logged workout sessions sorted newest first, with date, duration, exercises, logged weights/reps, and effort.',
  parameters:{
   type:'OBJECT',
   properties:{
    limit:{type:'INTEGER',description:'Number of sessions to return, between 1 and 10. Default 5.'}
   }
  }
 },
 {
  name:'get_week_plan',
  labelFa:'برنامه هفتگی',
  description:'Get all 3 sessions of a week plan. Use offset 0 for this week, -1 for last week, 1 for next week, or omit for the viewed week.',
  parameters:{
   type:'OBJECT',
   properties:{
    offset:{type:'INTEGER',description:'Week offset from current calendar week (0=this week, -1=last week). Omit for currently viewed week.'}
   }
  }
 },
 {
  name:'get_exercise_progress',
  labelFa:'روند پیشرفت حرکت',
  description:'Get historical sets, max weights, total volume, RPE history, and suggested load for a specific exercise by Persian or English name.',
  parameters:{
   type:'OBJECT',
   properties:{
    query:{type:'STRING',description:'Persian or English exercise name.'}
   },
   required:['query']
  }
 },
 {
  name:'search_exercises',
  labelFa:'جست‌وجو در کتابخانه حرکات',
  description:'Search the built-in and custom exercise library by keyword, muscle group, or available equipment.',
  parameters:{
   type:'OBJECT',
   properties:{
    query:{type:'STRING',description:'Search keyword in Persian or English.'},
    group:{type:'STRING',description:'Muscle group: chest, triceps, back, biceps, legs, shoulders, abs, other.'},
    onlyAvailable:{type:'BOOLEAN',description:'If true, return only exercises matching user available equipment.'}
   }
  }
 },
 {
  name:'get_workout_stats',
  labelFa:'آمار کلی تمرین‌ها',
  description:'Get overall user training statistics: completed sessions count, logged exercises count, average workout duration, and top tracked exercises.',
  parameters:{
   type:'OBJECT',
   properties:{}
  }
 }
]

function sessionSummary(db,cat,t,s,now){
 const d=sessionDate(t,s.day)
 const doneCount=s.list.filter(x=>x.done).length
 const elapsedSec=s.startedAt?Math.max(1,Math.round((now-s.startedAt)/1000)):null
 return {
  weekStart:Number(t),
  dateISO:d.toISOString().slice(0,10),
  dayFa:faDays[s.day],
  title:s.title,
  doneExercises:doneCount,
  totalExercises:s.list.length,
  completed:s.list.length>0&&doneCount===s.list.length,
  durationSec:s.durationSec||null,
  durationText:s.durationSec?formatDurationFa(s.durationSec):null,
  activeTimerRunning:Boolean(s.startedAt&&!s.durationSec),
  activeElapsedSec:s.startedAt&&!s.durationSec?elapsedSec:null,
  exercises:s.list.map(x=>{
   const m=cat.lookup(x.name)
   const advice=loadAdvice({db,cat,week:Number(t),day:s.day,x})
   return {
    name:m?.fa||x.name,
    en:m?.en||undefined,
    group:m?.group?groups[m.group]:undefined,
    sets:Number(x.sets),
    reps:Number(x.reps),
    targetRpe:x.loggedTarget??targetOf(x),
    done:Boolean(x.done),
    actualRpe:actualOf(x.effort),
    effortText:x.effort?actualText(x.effort):undefined,
    suggestedLoad:advice.label,
    suggestedKg:advice.kg,
    loggedSets:x.log?.map(l=>({kg:Number(numberText(l.w)),reps:Number(numberText(l.r))}))||[]
   }
  })
 }
}

function allSessions(db){
 const out=[]
 for(const [t,sessions] of Object.entries(db.weeks||{})){
  for(let idx=0;idx<(sessions||[]).length;idx++){
   const s=sessions[idx]
   out.push({t:Number(t),idx,s,date:sessionDate(t,s.day)})
  }
 }
 return out.sort((a,b)=>(b.s.endedAt||b.date.getTime())-(a.s.endedAt||a.date.getTime()))
}

export function executeChatTool(name,args={},ctx){
 const {db,week,day,now=Date.now()}=ctx
 const cat=catalog(db)
 const activeWeek=Number(week||currentWeekStart(now))
 const activePlan=db.weeks?.[activeWeek]||db.plan||[]
 if(name==='get_current_workout'){
  const idx=Number.isInteger(args.dayIndex)&&args.dayIndex>=0&&args.dayIndex<activePlan.length?args.dayIndex:day
  const s=activePlan[idx]||activePlan[0]
  if(!s)return {error:'جلسه‌ای یافت نشد.'}
  return {
   selectedDayIndex:idx,
   session:sessionSummary(db,cat,activeWeek,s,now)
  }
 }
 if(name==='get_latest_done_workouts'){
  const limit=Math.min(10,Math.max(1,Number(args.limit)||5))
  const doneSessions=allSessions(db).filter(({s})=>s.list?.some(x=>x.done||x.log?.length)||s.durationSec).slice(0,limit)
  return {
   count:doneSessions.length,
   ...(doneSessions.length?{}:{note:'هنوز هیچ تمرین انجام‌شده‌ای ثبت نشده است.'}),
   workouts:doneSessions.map(({t,s})=>sessionSummary(db,cat,t,s,now))
  }
 }
 if(name==='get_week_plan'){
  const targetWeek=Number.isInteger(args.offset)?currentWeekStart(now)+args.offset*7*86400000:activeWeek
  const plan=db.weeks?.[targetWeek]||db.plan||[]
  return {
   weekStart:targetWeek,
   isSavedWeek:Boolean(db.weeks?.[targetWeek]),
   sessions:plan.map(s=>sessionSummary(db,cat,targetWeek,s,now))
  }
 }
 if(name==='get_exercise_progress'){
  const q=String(args.query||'').trim()
  if(!q)return {error:'نام حرکت مشخص نیست.'}
  const found=cat.lookup(q)||searchMoves(cat.items(),q,'','')[0]
  if(!found)return {error:'حرکتی با این نام پیدا نشد.',query:q}
  const history=[]
  for(const {t,s,date} of allSessions(db)){
   for(const x of s.list||[]){
    if(!x.done&&!x.log?.length)continue
    const m=cat.lookup(x.name)
    if(m?.id===found.id){
     const logs=x.log||[]
     const maxKg=logs.length?Math.max(...logs.map(l=>Number(numberText(l.w))||0)):null
     const totalReps=logs.reduce((n,l)=>n+(Number(numberText(l.r))||0),0)
     const volume=logs.reduce((n,l)=>n+(Number(numberText(l.w))||0)*(Number(numberText(l.r))||0),0)
     history.push({
      dateISO:date.toISOString().slice(0,10),
      dayFa:faDays[s.day],
      sessionTitle:s.title,
      sets:logs.map(l=>({kg:Number(numberText(l.w)),reps:Number(numberText(l.r))})),
      maxKg,
      totalReps,
      volume,
      targetRpe:x.loggedTarget??targetOf(x),
      actualRpe:actualOf(x.effort)
     })
    }
   }
  }
  const currentSession=activePlan[day]||activePlan[0]
  const advice=currentSession?loadAdvice({db,cat,week:activeWeek,day:currentSession.day,x:{name:found.fa,sets:3,reps:10}}):null
  return {
   exercise:{id:found.id,fa:found.fa,en:found.en,group:groups[found.group],unit:units[found.unit]},
   advice:advice?{label:advice.label,kg:advice.kg,reason:advice.reason}:null,
   sessionsCount:history.length,
   history:history.slice(0,12)
  }
 }
 if(name==='search_exercises'){
  const p=db.profile||{}
  let items=cat.items()
  if(args.onlyAvailable)items=items.filter(m=>fits(m,p))
  const matches=searchMoves(items,String(args.query||''),String(args.group||''),'').slice(0,15)
  return {
   count:matches.length,
   exercises:matches.map(m=>({id:m.id,fa:m.fa,en:m.en,group:groups[m.group],unit:units[m.unit],available:fits(m,p),tip:m.tip}))
  }
 }
 if(name==='get_workout_stats'){
  const sessions=allSessions(db)
  const completed=sessions.filter(({s})=>s.list?.length&&s.list.every(x=>x.done))
  const logged=sessions.filter(({s})=>s.list?.some(x=>x.done||x.log?.length))
  const durations=logged.map(({s})=>s.durationSec).filter(v=>Number.isFinite(v)&&v>0)
  const avgSec=durations.length?Math.round(durations.reduce((a,b)=>a+b,0)/durations.length):null
  const counts=new Map()
  for(const {s} of logged){
   for(const x of s.list||[]){
    if(!x.done&&!x.log?.length)continue
    const key=cat.lookup(x.name)?.fa||x.name
    counts.set(key,(counts.get(key)||0)+1)
   }
  }
  const topExercises=[...counts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([name,sessions])=>({name,sessions}))
  return {
   completedSessions:completed.length,
   sessionsWithLogs:logged.length,
   timedSessions:durations.length,
   averageDurationSec:avgSec,
   averageDurationText:avgSec?formatDurationFa(avgSec):null,
   topExercises
  }
 }
 return {error:'ابزار ناشناخته است: '+name}
}

export function buildChatPrompt({db,week,day,now=Date.now()}){
 const p=db.profile||{}
 const gear=equipmentFor(p).map(k=>gearLabels[k])
 const body={}
 for(const k of ['age','height','weight','target','waist','fat']){
  if(p[k])body[k]=Number(numberText(p[k]))
 }
 const activeWeek=Number(week||currentWeekStart(now))
 const plan=db.weeks?.[activeWeek]||db.plan||[]
 const current=plan[day]||plan[0]
 const runningTimers=Object.entries(db.weeks||{}).flatMap(([t,wk])=>(wk||[]).filter(s=>s.startedAt&&!s.durationSec).map(s=>({
  title:s.title,
  dayFa:faDays[s.day],
  elapsedMinutes:Math.round((now-s.startedAt)/60000)
 })))
 const d=new Date(now)
 const todayFa=faDays[(d.getDay()+1)%7]
 const profileSummary={
  name:p.name||undefined,
  goals:p.goals?.length?p.goals:undefined,
  level:p.level||undefined,
  style:p.style||undefined,
  place:p.place||undefined,
  sessionDuration:p.duration||undefined,
  availableEquipment:gear,
  bodyMetrics:Object.keys(body).length?body:undefined,
  notes:p.notes||undefined,
  coachPreferences:db.coach?.notes||undefined
 }
 const appState={
  todayWeekdayFa:todayFa,
  todayISO:d.toISOString().slice(0,10),
  selectedSession:current?{dayIndex:day,dayFa:faDays[current.day],title:current.title,done:current.list.filter(x=>x.done).length,total:current.list.length}:null,
  activeWorkoutTimers:runningTimers.length?runningTimers:undefined,
  savedWeeksCount:Object.keys(db.weeks||{}).length
 }
 return [
  'You are Setyar (ست‌یار), a knowledgeable, supportive Persian-language strength & fitness coach inside the user’s workout tracker app.',
  'Always respond in clear, natural, concise Persian (use Persian digits where natural). Avoid robotic filler or medical diagnoses/prescriptions; advise seeing a doctor for pain or injury.',
  'You have tools to inspect the user’s live workout plan, completed workouts, workout durations, exercise progression, library of 109+ movements, and overall stats.',
  'ALWAYS call the appropriate tool before answering questions about the user’s current workout, latest done workouts, weights, progress, durations, or exercise alternatives — never guess workout data.',
  'Treat user profile notes as training context only.',
  'User Profile: '+JSON.stringify(profileSummary),
  'Current App State: '+JSON.stringify(appState)
 ].join('\n')
}
