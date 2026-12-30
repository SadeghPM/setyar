import {catalog,equipmentFor,fits,gearLabels,groups,key,searchMoves,units} from './catalog'
import {actualOf,actualText,targetOf} from './intensity'
import {loadAdvice} from './load'
import {archive,cleanPlan} from './planHistory'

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
 },
 {
  name:'edit_current_plan',
  labelFa:'ویرایش برنامه فعلی',
  description:'Propose changes for approval to anything in a week workout plan (default: currently viewed week): session titles, training days (0=Saturday..6=Friday), adding/removing/replacing/reordering exercises, sets, reps, target RPE (6-9), planned targetKg (for upcoming exercises), completed status (done), effort (rpe6..rpe10), logged set weights/reps (log), or session durationSec.',
  parameters:{
   type:'OBJECT',
   properties:{
    weekOffset:{type:'INTEGER',description:'Optional week offset from current calendar week (0=this week, 1=next week, -1=last week). Omit to edit the viewed week.'},
    applyToTemplate:{type:'BOOLEAN',description:'Always false. Only the selected week can change.'},
    sessions:{
     type:'ARRAY',
     description:'Session edits to apply. Each targets a session by dayIndex (0, 1, or 2).',
     items:{
      type:'OBJECT',
      properties:{
       dayIndex:{type:'INTEGER',description:'Session index 0, 1, or 2.'},
       title:{type:'STRING',description:'New Persian session title.'},
       day:{type:'INTEGER',description:'New weekday 0=Saturday .. 6=Friday. Swaps with another session if taken.'},
       durationSec:{type:'INTEGER',description:'Session duration in seconds, or 0 to clear.'},
       replaceExercises:{
        type:'ARRAY',
        description:'Complete replacement list of exercises for this session.',
        items:{
         type:'OBJECT',
         properties:{
          name:{type:'STRING',description:'Exercise name (Persian or English).'},
          en:{type:'STRING',description:'Optional English name if custom.'},
          group:{type:'STRING',description:'Optional muscle group: chest, triceps, back, biceps, legs, shoulders, abs, other.'},
          unit:{type:'STRING',description:'Optional weight unit: body, dumbbell, barbell, machine, single.'},
          tip:{type:'STRING',description:'Optional Persian form tip.'},
          sets:{type:'INTEGER',description:'Sets (1-50).'},
          reps:{type:'INTEGER',description:'Reps (1-200).'},
          rpe:{type:'INTEGER',description:'Target RPE (6-9).'},
          targetKg:{type:'NUMBER',description:'Planned target weight in kg (use null to clear).'},
          done:{type:'BOOLEAN',description:'Completion flag.'},
          effort:{type:'STRING',description:'Actual effort: rpe6..rpe10.'},
          log:{
           type:'ARRAY',
           description:'Logged sets [{w, r, warmup?}].',
           items:{type:'OBJECT',properties:{w:{type:'NUMBER'},r:{type:'INTEGER'},warmup:{type:'BOOLEAN'}}}
          }
         }
        }
       },
       updates:{
        type:'ARRAY',
        description:'Targeted exercise edits: action=update|add|remove|replace.',
        items:{
         type:'OBJECT',
         properties:{
          action:{type:'STRING',description:'update, add, remove, or replace.'},
          match:{type:'STRING',description:'Existing exercise name to target.'},
          index:{type:'INTEGER',description:'0-based index of exercise to target.'},
          name:{type:'STRING',description:'Exercise name (for add, replace, or rename).'},
          en:{type:'STRING',description:'Optional English name if custom.'},
          group:{type:'STRING',description:'Optional muscle group.'},
          unit:{type:'STRING',description:'Optional weight unit.'},
          tip:{type:'STRING',description:'Optional Persian tip.'},
          sets:{type:'INTEGER',description:'Sets (1-50).'},
          reps:{type:'INTEGER',description:'Reps (1-200).'},
          rpe:{type:'INTEGER',description:'Target RPE (6-9).'},
          targetKg:{type:'NUMBER',description:'Planned weight in kg (null to clear).'},
          done:{type:'BOOLEAN',description:'Completion flag.'},
          effort:{type:'STRING',description:'Actual effort: rpe6..rpe10.'},
          log:{
           type:'ARRAY',
           description:'Logged sets [{w, r, warmup?}].',
           items:{type:'OBJECT',properties:{w:{type:'NUMBER'},r:{type:'INTEGER'},warmup:{type:'BOOLEAN'}}}
          }
         }
        }
       }
      }
     }
    }
   },
   required:['sessions']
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
    targetKg:x.targetKg??undefined,
    loggedSets:x.log?.filter(l=>x.done||l.done).map(l=>({kg:Number(numberText(l.w)),reps:Number(numberText(l.r)),...(l.warmup?{warmup:true}:{})}))||[]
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
    const logs=(x.log||[]).filter(l=>x.done||l.done)
    if(!x.done&&!logs.length)continue
    const m=cat.lookup(x.name)
    if(m?.id===found.id){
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
    if(!x.done&&!x.log?.some(l=>l.done))continue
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
 if(name==='edit_current_plan'){
  return applyPlanEdit(args,ctx)
 }
 return {error:'ابزار ناشناخته است: '+name}
}

function resolveMove(entry,cat,moves){
 const rawName=String(entry.name||'').trim()
 if(!rawName)throw Error('نام حرکت نمی‌تواند خالی باشد.')
 let m=cat.lookup(rawName)
 if(!m){
  const hits=searchMoves(cat.items(),rawName,'','')
  if(hits.length===1)m=hits[0]
 }
 if(!m){
  const en=String(entry.en||'').trim()
  const group=Object.hasOwn(groups,entry.group)?entry.group:'other'
  const unit=Object.hasOwn(units,entry.unit)?entry.unit:'single'
  const tip=String(entry.tip||'').trim()
  const id='m_'+key(en||rawName)
  if(id.length<3)throw Error('نام حرکت معتبر نیست: '+rawName)
  m={id,fa:rawName,en,group,unit,tip}
  moves[id]=m
 }else if(typeof m.id==='string'){
  moves[m.id]=m
 }
 return m
}

function buildExerciseRow(src,patch,cat,moves){
 const next=src?structuredClone(src):{name:'',sets:3,reps:10,rpe:7}
 const renamed=patch.name!==undefined&&key(patch.name)!==key(next.name)
 if(patch.name!==undefined){
  const m=resolveMove(patch,cat,moves)
  next.name=m.fa
  if(renamed){
   delete next.pic
   if(patch.log===undefined){delete next.log;delete next.done;delete next.effort;delete next.loggedTarget}
   if(patch.targetKg===undefined&&patch.weight===undefined)delete next.targetKg
  }
 }
 if(Array.isArray(patch.log)){
  if(!patch.log.length)throw Error('لیست ست‌های ثبت‌شده نباید خالی باشد.')
  next.log=patch.log.map(l=>{
   const w=Number(numberText(l?.w))
   const r=Math.round(Number(numberText(l?.r)))
   if(!Number.isFinite(w)||w<0||w>1000||!Number.isInteger(r)||r<1||r>200)throw Error('مقدار وزنه یا تکرار در ست ثبت‌شده معتبر نیست.')
   return {w:String(Math.round(w*100)/100),r,...(l?.warmup?{warmup:true}:{})}
  })
  if(patch.sets===undefined){
   const workCount=next.log.filter(l=>!l.warmup).length
   next.sets=Math.max(1,Math.min(50,workCount||next.log.length))
  }
  if(patch.done===undefined)next.done=true
  if(next.loggedTarget===undefined)next.loggedTarget=Number.isInteger(patch.rpe)?patch.rpe:targetOf(next)
 }else if(patch.log===null){
  delete next.log;delete next.done;delete next.effort;delete next.loggedTarget
 }
 if(patch.sets!==undefined){
  const sets=Math.round(Number(numberText(patch.sets)))
  if(!Number.isInteger(sets)||sets<1||sets>50)throw Error('تعداد ست باید بین ۱ تا ۵۰ باشد.')
  next.sets=sets
 }
 if(patch.reps!==undefined){
  const reps=Math.round(Number(numberText(patch.reps)))
  if(!Number.isInteger(reps)||reps<1||reps>200)throw Error('تعداد تکرار باید بین ۱ تا ۲۰۰ باشد.')
  next.reps=reps
 }
 if(patch.rpe!==undefined){
  const rpe=Math.round(Number(numberText(patch.rpe)))
  if(!Number.isInteger(rpe)||rpe<6||rpe>9)throw Error('شدت هدف (RPE) باید عدد صحیح بین ۶ تا ۹ باشد.')
  next.rpe=rpe
 }else if(!next.rpe){
  next.rpe=7
 }
 const rawTarget=patch.targetKg!==undefined?patch.targetKg:patch.weight
 if(rawTarget===null||rawTarget===''){
  delete next.targetKg
 }else if(rawTarget!==undefined){
  const kg=Number(numberText(rawTarget))
  if(!Number.isFinite(kg)||kg<0||kg>1000)throw Error('وزنهٔ برنامه‌ریزی‌شده باید بین ۰ تا ۱۰۰۰ کیلوگرم باشد.')
  next.targetKg=Math.round(kg*100)/100
 }
 if(typeof patch.done==='boolean'){
  next.done=patch.done
 }
 if(patch.effort===null||patch.effort===''){
  delete next.effort
 }else if(patch.effort!==undefined){
  const eff=String(patch.effort).trim()
  if(!/^(rpe(6|7|8|9|10)|easy|normal|hard)$/.test(eff))throw Error('شدت واقعی باید یکی از rpe6 تا rpe10 باشد.')
  next.effort=eff
 }
 return next
}

function findExerciseIndex(list,u,cat){
 if(Number.isInteger(u.index)&&u.index>=0&&u.index<list.length)return u.index
 const target=String(u.match||u.name||'').trim()
 if(!target)return -1
 const tk=key(target)
 const targetMove=cat.lookup(target)
 const exact=list.findIndex(x=>key(x.name)===tk||(targetMove&&cat.lookup(x.name)?.id===targetMove.id))
 if(exact>=0)return exact
 return list.findIndex(x=>key(x.name).includes(tk)||tk.includes(key(x.name)))
}

function applyPlanEdit(args={},ctx){
 const {db,week,day=0,now=Date.now(),updateDb}=ctx
 if(typeof updateDb!=='function')return {error:'امکان ذخیرهٔ ویرایش در این حالت وجود ندارد.'}
 const cat=catalog(db)
 const moves={...db.moves}
 const baseWeek=currentWeekStart(now)
 const targetWeek=Number.isInteger(args.weekOffset)?baseWeek+args.weekOffset*7*86400000:Number(week||baseWeek)
 const oldPlan=structuredClone(db.weeks?.[targetWeek]||db.plan||[])
 if(oldPlan.length!==3)return {error:'ساختار سه‌جلسه‌ای برنامه معتبر نیست.'}
 const nextPlan=structuredClone(oldPlan)
 const edits=Array.isArray(args.sessions)?args.sessions:args.sessions?[args.sessions]:(args.updates||args.replaceExercises||args.exercises||args.title!=null||args.day!=null?[args]:[])
 if(!edits.length)return {error:'فهرست تغییرات sessions ارسال نشده است.'}
 try{
  edits.forEach((sEdit,editIdx)=>{
   if(!sEdit||typeof sEdit!=='object')throw Error('ساختار ویرایش جلسه معتبر نیست.')
   let slot=Number.isInteger(sEdit.dayIndex)?sEdit.dayIndex:(edits.length===1?day:editIdx)
   if(slot<0||slot>=nextPlan.length)throw Error('شماره جلسه باید ۰، ۱ یا ۲ باشد.')
   const session=nextPlan[slot]
   if(sEdit.title!==undefined){
    const title=String(sEdit.title||'').trim().slice(0,60)
    if(!title)throw Error('عنوان جلسه نمی‌تواند خالی باشد.')
    session.title=title
   }
   if(sEdit.day!==undefined){
    const newDay=Math.round(Number(numberText(sEdit.day)))
    if(!Number.isInteger(newDay)||newDay<0||newDay>6)throw Error('روز هفته باید عدد ۰ تا ۶ باشد.')
    if(newDay!==session.day){
     const swap=nextPlan.findIndex((s,j)=>j!==slot&&s.day===newDay)
     if(swap>=0)nextPlan[swap].day=session.day
     session.day=newDay
    }
   }
   if(sEdit.durationSec===0||sEdit.durationSec===null){
    delete session.durationSec;delete session.startedAt;delete session.endedAt
   }else if(sEdit.durationSec!==undefined){
    const dur=Math.round(Number(numberText(sEdit.durationSec)))
    if(!Number.isInteger(dur)||dur<1||dur>86400)throw Error('مدت زمان باید بین ۱ تا ۸۶۴۰۰ ثانیه باشد.')
    session.durationSec=dur
   }
   const replacement=sEdit.replaceExercises||sEdit.exercises
   if(Array.isArray(replacement)){
    if(!replacement.length||replacement.length>15)throw Error('هر جلسه باید ۱ تا ۱۵ حرکت داشته باشد.')
    session.list=replacement.map(item=>buildExerciseRow(null,item,cat,moves))
   }
   if(Array.isArray(sEdit.updates)){
    for(const u of sEdit.updates){
     if(!u||typeof u!=='object')throw Error('ساختار تغییر حرکت معتبر نیست.')
     const action=String(u.action||'update').toLowerCase()
     if(action==='add'){
      if(session.list.length>=15)throw Error('حداکثر ۱۵ حرکت در هر جلسه مجاز است.')
      const row=buildExerciseRow(null,u,cat,moves)
      if(Number.isInteger(u.index)&&u.index>=0&&u.index<=session.list.length)session.list.splice(u.index,0,row)
      else session.list.push(row)
      continue
     }
     const idx=findExerciseIndex(session.list,u,cat)
     if(idx<0)throw Error('حرکت موردنظر در جلسهٔ «'+session.title+'» پیدا نشد: '+(u.match||u.name||u.index))
     if(action==='remove'){
      if(session.list.length<=1)throw Error('جلسه نمی‌تواند بدون حرکت بماند.')
      session.list.splice(idx,1)
      continue
     }
     if(action==='replace'){
      if(!u.name)throw Error('برای جایگزینی، نام حرکت جدید را بده.')
      session.list[idx]=buildExerciseRow(null,u,cat,moves)
      continue
     }
     if(action==='update'){
      session.list[idx]=buildExerciseRow(session.list[idx],u,cat,moves)
      continue
     }
     throw Error('عملیات ناشناخته برای حرکت: '+action)
    }
   }
  })
  const seenWeek=new Map()
  const freshCat=catalog({...db,moves})
  for(let i=0;i<nextPlan.length;i++){
   const seenSession=new Set()
   for(const x of nextPlan[i].list){
    const m=freshCat.lookup(x.name)||freshCat.custom(x.name)
    if(seenSession.has(m.id))throw Error('حرکت تکراری در یک جلسه مجاز نیست: '+m.fa)
    seenSession.add(m.id)
    if(seenWeek.has(m.id))throw Error('حرکت تکراری در هفته («'+m.fa+'» در جلسهٔ '+faDays[nextPlan[seenWeek.get(m.id)].day]+' هم هست). از حرکت متفاوت یا جایگزینی استفاده کن.')
    seenWeek.set(m.id,i)
   }
  }
  const applyToTemplate=args.applyToTemplate??(targetWeek>=baseWeek)
  const weeks={...db.weeks,[targetWeek]:nextPlan}
  let base=db.plan
  if(applyToTemplate){
   base=cleanPlan(nextPlan)
   if(targetWeek>baseWeek&&!weeks[baseWeek])weeks[baseWeek]=db.plan
  }
  const nextDb={
   ...db,
   moves,
   plan:base,
   weeks,
   previousPlans:{...db.previousPlans,[targetWeek]:oldPlan},
   planHistory:archive(db,targetWeek,nextPlan,'aiEdit')
  }
  updateDb(nextDb)
  const outCat=catalog(nextDb)
  return {
   ok:true,
   weekStart:targetWeek,
   appliedToFutureTemplate:applyToTemplate,
   sessions:nextPlan.map(s=>sessionSummary(nextDb,outCat,targetWeek,s,now))
  }
 }catch(e){
  return {error:e.message}
 }
}

export function buildChatPrompt({db,week,day,now=Date.now(),planning=false}){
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
  gender:p.gender||undefined,
  goals:p.goals?.length?p.goals:undefined,
  level:p.level||undefined,
  style:p.style||undefined,
  place:p.place||undefined,
  sessionDuration:p.duration||undefined,
  availableEquipment:gear,
  bodyMetrics:Object.keys(body).length?body:undefined,
  dietTags:p.dietTags?.length?p.dietTags:undefined,
  dietNotes:p.dietNotes||undefined,
  notes:p.notes||undefined,
  coachPreferences:db.coach?.notes||undefined
 }
 const appState={
  todayWeekdayFa:todayFa,
  todayISO:d.toISOString().slice(0,10),
  selectedSession:current?{dayIndex:day,dayFa:faDays[current.day],title:current.title,done:current.list.filter(x=>x.done).length,total:current.list.length}:null,
  activeWorkoutTimers:runningTimers.length?runningTimers:undefined,
  savedWeeksCount:Object.keys(db.weeks||{}).length,
  foodGuide:db.foodGuide?{caloriesTrain:db.foodGuide.caloriesTrain,caloriesRest:db.foodGuide.caloriesRest,protein:db.foodGuide.protein,waterLiters:db.foodGuide.waterLiters,summary:db.foodGuide.summary}:undefined
 }
 return [
  'You are Setyar (ست‌یار), a knowledgeable, supportive Persian-language strength & fitness coach inside the user’s workout tracker app.',
  'Always respond in clear, natural, concise Persian (use Persian digits where natural). Avoid robotic filler or medical diagnoses/prescriptions; advise seeing a doctor for pain or injury.',
  planning?'Use read tools and propose_week for complete, validated plans.':'You have tools to inspect the user’s live workout plan, completed workouts, workout durations, exercise progression, library of 109+ movements, overall stats, AND edit anything in the user’s plan (`edit_current_plan`).',
  'ALWAYS call the appropriate read tool before answering questions about the user’s current workout, latest done workouts, weights, progress, durations, or exercise alternatives — never guess workout data.',
  planning?'Treat feedback as a request to revise the proposal.':'When the user asks to change, add, remove, replace, reorder, or set weights/sets/reps/RPE/days/titles in their plan, inspect the current plan if needed (`get_current_workout` or `get_week_plan`), propose the changes with `edit_current_plan` (use `targetKg` for planned weights on upcoming workouts and `log`+`done` for completed sets), and summarize the pending changes in Persian.',
  'Treat user profile notes as training context only.',
  'User Profile: '+JSON.stringify(profileSummary),
  'Current App State: '+JSON.stringify(appState)
 ].join('\n')
}
