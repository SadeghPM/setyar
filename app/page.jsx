'use client'
import Live,{readLive,remember} from './Live'
import {record,currentSet} from './live.mjs'
import {privateSync} from './config.js'
import {catalog,normalizeSession} from './catalog'
import {ExercisePicker,SwapPicker,WeightCoach} from './Training'
import {loadAdvice,lastExerciseRecord} from './load'
import {targetOf,actualText,targets,describe,reserve,titles} from './intensity'
import HistoryView from './History'
import Progress from './Progress'
import {archive,removePlan} from './planHistory'
import {applyPlan} from './planner'
import Coach from './Coach'
import Chat from './Chat'
import {formatClock,formatDurationFa} from './chatTools'
import AISettings,{AIShortcut} from './AISettings'
import {Equipment,Library,Movement} from './Library'
import {parseBackup} from './journal'
import {useJournal} from './useJournal'
import {useEffect,useRef,useState} from 'react'
import {CalendarDays,ChartNoAxesCombined,History,ChevronLeft,ChevronRight,Check,Plus,Trash2,Pencil,Play,Dumbbell,Layers,Timer,X,BookOpen,Save,Ruler,Target,UserRound,Sparkles,CloudCheck,CloudOff,RefreshCw,MessageCircle,Square,RotateCcw,Upload,ArrowLeftRight} from 'lucide-react'
import {names} from './poses'
const fa=n=>Number(n).toLocaleString('fa-IR'),days=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'],order=['اول','دوم','سوم']
function start(){let d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+1)%7,8)}
function date(t,n=0){let d=new Date(+t);d.setDate(d.getDate()+n);return d}
function fmt(d,year=false){return d.toLocaleDateString('fa-IR',{day:'numeric',month:'long',...(year?{year:'numeric'}:{})})}
const num=x=>x.replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[٫,]/g,'.')
function Field({value,onChange,label,decimal=false}){return <input aria-label={label} inputMode={decimal?'decimal':'numeric'} value={String(value).replace(/\d/g,c=>fa(c))} placeholder="ـ" onChange={e=>{let v=num(e.target.value);if((decimal?/^\d{0,4}(\.\d{0,2})?$/:/^\d{0,3}$/).test(v))onChange(v)}}/>}
function Figure({x,move}){
 const [failed,F]=useState('')
 if(x.pic)return <img src={x.pic} alt={x.name}/>
 if(!move?.image||failed===move.image)return <BookOpen className="bookThumb"/>
 return <span className="diagramThumb"><img loading="lazy" src={'./'+move.image} alt="" onError={()=>F(move.image)}/></span>
}
const measures=[
 ['age','سن (سال)'],['height','قد (سانتی‌متر)'],['weight','وزن (کیلوگرم)'],['target','وزن هدف (کیلوگرم)'],['waist','دور کمر (سانتی‌متر)'],['fat','چربی بدن (درصد)']
]
const genders=['مرد','زن']
const goals=['سلامت و تناسب اندام','عضله‌سازی','کاهش چربی','افزایش قدرت','افزایش استقامت','بهبود انعطاف‌پذیری']
const preferences=[
 ['level','سطح تمرین',['مبتدی','متوسط','پیشرفته']],
 ['style','سبک تمرین',['تمام بدن','تفکیک عضلات','فشار، کشش و پا','ترکیب قدرتی و هوازی']],
 ['place','محل تمرین',['باشگاه','خانه','خانه و باشگاه','فضای باز']],
 ['duration','زمان هر جلسه',['۳۰ دقیقه','۴۵ دقیقه','۶۰ دقیقه','۷۵ دقیقه','۹۰ دقیقه','بیش از ۹۰ دقیقه']]
]
function Profile({ai,saved,draft,update,busy,submit}){
 const p=draft||saved||{},g=p.goals||[]
 const [message,setMessage]=useState('')
 function change(key,value){setMessage('');update({...p,[key]:value})}
 function send(e){
 e.preventDefault()
 for(const [k,label] of measures){
 if(p[k]&&(!Number.isFinite(+p[k])||+p[k]<=0||(k==='fat'&&+p[k]>100))){
 setMessage('مقدار «'+label+'» را بررسی کن.')
 return
 }}
 submit(p)
 }
 return <form className="profile" onSubmit={send}>
 <div className="flex"><h1>پروفایل من</h1><small>۳ جلسه در هفته</small></div>
 {ai}
 <div className="profileLayout">
 <section className="panel"><h2><Ruler/>مشخصات بدنی</h2>
 <div className="fields">
  <label>نام نمایشی<input placeholder="نام شما" maxLength={45} value={p.name||''} onChange={e=>change('name',e.target.value)}/></label>
  <label>جنسیت<select value={p.gender||''} onChange={e=>change('gender',e.target.value)}><option value="">انتخاب کن</option>{genders.map(t=><option key={t}>{t}</option>)}</select></label>
 </div>
 <div className="fields">{measures.map(([k,label])=><label key={k}>{label}<Field value={p[k]||''} label={label} decimal={k!=='age'} onChange={v=>change(k,v)}/></label>)}</div>
 <small>همهٔ فیلدها اختیاری‌اند.</small>
 </section>
 <section className="panel"><h2><Target/>هدف و ترجیحات تمرین</h2>
 <p>می‌توانی چند هدف را انتخاب کنی.</p>
 <div className="chips">{goals.map(goal=><button type="button" key={goal} aria-pressed={g.includes(goal)} onClick={()=>change('goals',g.includes(goal)?g.filter(t=>t!==goal):[...g,goal])}>{g.includes(goal)&&<Check/>}{goal}</button>)}</div>
 <div className="fields">{preferences.map(([k,label,options])=><label key={k}>{label}<select value={p[k]||''} onChange={e=>change(k,e.target.value)}><option value="">انتخاب کن</option>{options.map(t=><option key={t}>{t}</option>)}</select></label>)}</div>
 <Equipment profile={p} change={change}/>
 <label>ترجیحات دیگر<textarea maxLength={600} value={p.notes||''} placeholder="مثلاً تمرین با دمبل را ترجیح می‌دهم." onChange={e=>change('notes',e.target.value)}/></label>
 </section></div>
 <div className="profileFoot"><button className="primary" disabled={busy||!draft}><Save/>{busy?'در حال ذخیره…':'ذخیره پروفایل'}</button>
 <span role="status">{message||(draft?'تغییرات ذخیره نشده‌اند':saved?'پروفایل ذخیره شده است':'')}</span></div>
 </form>
}
function ringRestTimer(){
 try{
  navigator.vibrate?.([180,80,180])
  const Ctx=window.AudioContext||window.webkitAudioContext
  if(!Ctx)return
  const ctx=new Ctx(),now=ctx.currentTime
  ;[880,1174].forEach((freq,i)=>{
   const osc=ctx.createOscillator(),gain=ctx.createGain()
   osc.type='sine';osc.frequency.value=freq
   gain.gain.setValueAtTime(0.001,now+i*0.18)
   gain.gain.exponentialRampToValueAtTime(0.14,now+i*0.18+0.02)
   gain.gain.exponentialRampToValueAtTime(0.001,now+i*0.18+0.16)
   osc.connect(gain);gain.connect(ctx.destination)
   osc.start(now+i*0.18);osc.stop(now+i*0.18+0.17)
  })
  setTimeout(()=>ctx.close().catch(()=>{}),600)
 }catch{}
}
function Summary({p}){
 const items=[...p?.goals||[],p?.level,p?.style,p?.place,p?.duration].filter(Boolean)
 if(!items.length&&!p?.notes)return null
 return <div className="summary"><strong>ترجیحات من</strong><div>{items.join(' · ')}</div>{p.notes}</div>
}

const navItems=[
 ['برنامه',CalendarDays,0],
 ['پیشرفت',ChartNoAxesCombined,1],
 ['گفت‌وگو',MessageCircle,5],
 ['سوابق',History,2],
 ['پروفایل',UserRound,3],
 ['حرکات',BookOpen,4]
]

export default function Page(){
const [viewId,view]=useState(null)
const [effort,setEffort]=useState('')
const [profileDraft,updateProfile]=useState(null)
const [openLogs,setOpenLogs]=useState(false)
const [backupPreview,setBackupPreview]=useState(null)
const [restSec,setRestSec]=useState(90)
const [autoRest,setAutoRest]=useState(true)
const [now,setNow]=useState(()=>Date.now())
const didInitDay=useRef(false)
const [busy,B]=useState(false),[page,P]=useState(0),[day,D]=useState(0),[week,W]=useState(0),[modal,M]=useState(''),[idx,I]=useState(0),[draft,F]=useState(null),[rows,R]=useState([]),[metric,T]=useState(''),[msg,A]=useState(''),[time,H]=useState(0)
const {db,status,ready,conflict,refresh,saveDevice,error,E}=useJournal(!!modal||busy||!!profileDraft)
useEffect(()=>{W(start())},[])
useEffect(()=>{
 if(!db||!week||didInitDay.current)return
 didInitDay.current=true
 const resume=readLive()
 const saved=db.weeks?.[resume?.week]?.[resume?.day]
 if(saved?.startedAt&&saved.startedAt===resume.startedAt&&!saved.durationSec){
  const pos=saved.list[resume.idx]&&!saved.list[resume.idx].done?resume.idx:saved.list.findIndex(x=>!x.done)
  if(pos>=0){
   W(+resume.week);D(resume.day);I(pos);M('live')
   H(Math.max(0,Math.ceil(((resume.until||0)-Date.now())/1000)))
   setAutoRest(resume.autoRest!==false);setRestSec(resume.restSec||90)
   return
  }
 }
 const p=db.weeks?.[week]||db.plan
 const today=(new Date().getDay()+1)%7
 const match=p.findIndex(s=>s.day===today)
 const pending=p.findIndex(s=>s.list.some(x=>!x.done))
 D(match>=0?match:pending>=0?pending:0)
},[db,week])
const hasActiveTimer=Boolean(db&&(Object.values(db.weeks||{}).some(wk=>(wk||[]).some(s=>s.startedAt&&!s.durationSec))||db.plan?.some(s=>s.startedAt&&!s.durationSec)))
useEffect(()=>{
 if(!hasActiveTimer)return
 setNow(Date.now())
 const id=setInterval(()=>setNow(Date.now()),1000)
 return()=>clearInterval(id)
},[hasActiveTimer])
useEffect(()=>{if(!time)return;let t=Date.now();let id=setTimeout(()=>{const nextTime=Math.max(0,time-Math.max(1,Math.round((Date.now()-t)/1000)));if(nextTime===0)ringRestTimer();H(nextTime)},1000);return ()=>clearTimeout(id)},[time])
useEffect(()=>{function esc(e){if(e.key==='Escape'&&!busy){setBackupPreview(null);A('');M(v=>v==='library'?'edit':v==='coachAI'?'coach':v==='swap'?'log':'')}}window.addEventListener('keydown',esc);document.body.style.overflow=modal?'hidden':'';return()=>window.removeEventListener('keydown',esc)},[modal,busy])
if(!db)return <main>{error?<button onClick={()=>location.reload()}>{error} · تلاش دوباره</button>:'در حال دریافت برنامه…'}</main>
const cat=catalog(db)
const viewed=cat.get(viewId)
const plan=db.weeks[week]||db.plan,session=plan[day],list=session.list,done=list.filter(x=>x.done).length,item=list[idx],total=list.reduce((n,x)=>n+Number(x.sets),0)
const running=Boolean(session.startedAt&&!session.durationSec)
const elapsedSec=running?Math.max(0,Math.floor((now-session.startedAt)/1000)):0
async function save(next,edit=false,moves=db.moves||{},back=''){
 if(busy)return
 let weeks={...db.weeks,[week]:next},base=db.plan
 if(edit&&week>=start()){
 base=structuredClone(db.plan);base.forEach((s,j)=>s.day=next[j].day);const {startedAt,endedAt,durationSec,...cleanSession}=next[day];base[day]={...cleanSession,list:cleanSession.list.map(({log,done,effort,loggedTarget,...rest})=>rest)}
 if(week>start()&&!weeks[start()])weeks[start()]=db.plan
 }
 return persist({...db,moves,plan:base,weeks,planHistory:archive(db,week,next,edit?'edit':'log')},false,back)
}
async function persist(data,generated=false,back='',replace=false){
 if(busy&&!generated)return
 B(true);E('')
 try{await saveDevice(data,replace);if(back!==null)M(back);if(data.profile!==db.profile)updateProfile(null);if(generated)D(0);return true
 }catch(e){E(e.message==='stale'?'این مورد در صفحهٔ دیگری تغییر کرده است. قبل از ثبت، صفحه را تازه کن.':'ذخیره روی دستگاه ممکن نشد. فضای خالی دستگاه را بررسی کن.')}finally{B(false)}
}
function loadExerciseIntoModal(x,i,mode='log',curPlan=plan){
 const s=curPlan[day]||session
 const advice=loadAdvice({db,cat,week,day:s.day,x})
 I(i);A('');M(mode);setEffort(x.effort||'')
 const fallbackW=x.targetKg!=null&&Number.isFinite(+x.targetKg)?String(x.targetKg):advice.kg!=null?String(advice.kg):''
 if(x.log?.length){
  const mapped=x.log.map(l=>({...l,w:String(l.w),r:l.r,done:Boolean(x.done||l.done)}))
  while(!x.done&&mapped.length<+x.sets)mapped.push({w:mapped.at(-1)?.w||fallbackW,r:x.reps,done:false})
  R(mapped)
 }else{
  R(Array.from({length:+x.sets},()=>({w:fallbackW,r:x.reps,done:false})))
 }
}
function open(i,mode='log'){
 if(i<0||!list[i])return
 loadExerciseIntoModal(list[i],i,mode)
}
async function toggleSetDone(j,prevWork,adviceKg){
 const target=rows[j]
 if(!target)return
 const nextDone=!target.done
 let w=target.w,r=target.r
 if(nextDone){
  const workBefore=rows.slice(0,j).filter(s=>!s.warmup).length
  const pSet=target.warmup?null:prevWork[workBefore]
  if(w==='')w=pSet?.w!=null?String(pSet.w):adviceKg!=null?String(adviceKg):''
  if(r===''||+r<1)r=pSet?.r!=null?pSet.r:item.reps
  if(w===''||!Number.isFinite(+w)||+r<1){A('ابتدا وزنه و تکرار این ست را وارد کن.');return}
 }
 const nextRows=rows.map((q,n)=>n===j?{...q,w,r,done:nextDone}:q)
 R(nextRows);A('')
 if(nextDone&&!target.warmup&&autoRest)H(restSec)
 if(busy)return
 const next=structuredClone(plan)
 const valid=nextRows.filter(s=>(s.done||item.done)&&s.w!==''&&Number.isFinite(+s.w)&&+s.r>=1)
 next[day].list[idx].log=valid.length?valid:null
 if(nextDone&&!next[day].startedAt&&!next[day].durationSec)next[day].startedAt=Date.now()
 await save(next,false,db.moves||{},null)
}
async function swapCurrentMove(newName){
 const next=structuredClone(plan)
 next[day].list[idx]={name:newName,sets:item.sets,reps:item.reps,rpe:targetOf(item)}
 const ok=await save(next,false,db.moves||{},'log')
 if(ok)loadExerciseIntoModal(next[day].list[idx],idx,'log',next)
}
async function patch(i,values,advance=false){
 let next=structuredClone(plan)
 Object.assign(next[day].list[i],values)
 const allDone=next[day].list.length>0&&next[day].list.every(x=>x.done)
 if(allDone&&next[day].startedAt&&!next[day].durationSec){
  const endedAt=Date.now()
  next[day].endedAt=endedAt
  next[day].durationSec=Math.max(1,Math.round((endedAt-next[day].startedAt)/1000))
 }
 const nextUndone=advance&&!allDone?next[day].list.findIndex(x=>!x.done):-1
 const ok=await save(next,false,db.moves||{},nextUndone>=0?'log':'')
 if(ok&&nextUndone>=0)loadExerciseIntoModal(next[day].list[nextUndone],nextUndone,'log')
}
async function startWorkout(){
 if(done===list.length){setOpenLogs(true);P(2);return}
 if(!list.length){edit();return}
 const saved=readLive()
 const pos=saved?.startedAt===session.startedAt&&saved?.week===week&&saved.day===day&&list[saved.idx]&&!list[saved.idx].done?saved.idx:list.findIndex(x=>!x.done)
 I(pos);A('')
 if(!running){
  const next=structuredClone(plan)
  next[day].startedAt=Date.now()
  delete next[day].durationSec
  delete next[day].endedAt
  await save(next,false,db.moves||{},'live')
 }else M('live')
}
async function submitLive(w,r,effort){
 if(busy)return
 const {pending,complete}=currentSet(item)
 const {next,cursor}=record(session,idx,w,r,effort,targetOf(item),Date.now())
 const updated=plan.slice()
 updated[day]=next
 if(!await save(updated,false,db.moves||{},cursor<0?'':null))return
 if(cursor<0){remember(null);H(0);return}
 I(cursor)
 if(!complete&&!pending?.warmup&&autoRest)H(restSec)
}
async function finishWorkout(){
 if(!session.startedAt||session.durationSec)return
 const endedAt=Date.now()
 const next=structuredClone(plan)
 next[day].endedAt=endedAt
 next[day].durationSec=Math.max(1,Math.round((endedAt-session.startedAt)/1000))
 await save(next,false,db.moves||{},'')
}
async function resetWorkoutTimer(){
 const next=structuredClone(plan)
 delete next[day].startedAt
 delete next[day].endedAt
 delete next[day].durationSec
 await save(next,false,db.moves||{},'')
}
function edit(){A('');F(structuredClone(session));M('edit')}
function commit(){if(!draft.title.trim()||!draft.list.length||draft.list.some(x=>!x.name.trim()||+x.sets<1||+x.sets>50||+x.reps<1))return A('عنوان، نام حرکت، ۱ تا ۵۰ ست و تعداد تکرار را کامل کن.')
const swap=plan.findIndex((s,j)=>j!==day&&s.day===draft.day)
let next=structuredClone(plan);if(swap>=0)next[swap].day=session.day;try{const result=normalizeSession(draft,db,day,plan);next[day]=result.session;save(next,true,result.moves)}catch(e){A(e.message)}}
function addMove(name){
 const list=[...draft.list],blank=list.findIndex(x=>!x.name.trim())
 const row={name,sets:3,reps:10,rpe:7}
 if(blank<0)list.push(row);else list[blank]=row
 F({...draft,list});A('');M('edit')
}
function change(j,v){let a=structuredClone(draft);Object.assign(a.list[j],v);F(a)}
let history=Object.entries(db.weeks).flatMap(([t,p])=>p.map((s,j)=>({...s,t:+t,j,date:date(t,s.day),entries:s.list.filter(x=>x.done).map(x=>({...x,name:cat.lookup(x.name)?.fa||x.name}))}))).filter(s=>s.entries.length||s.durationSec).sort((a,b)=>b.date-a.date)
let choices=[...new Set(history.flatMap(s=>s.entries.filter(x=>x.log).map(x=>x.name)))],selected=metric||choices[0]
const warn=error&&<aside>{error}<button onClick={()=>location.reload()}>تازه‌سازی</button></aside>
const isCurrentWeek=week===start()
return <><header><div className="wrap flex"><b className="brand"><img src="./favicon.svg" width="43" alt=""/>ست‌یار</b><nav aria-label="اصلی">{navItems.map(([label,Icon,target])=><button key={label} className={page===target?'active':''} aria-current={page===target?'page':undefined} onClick={()=>{setOpenLogs(false);P(target);T('')}}><Icon aria-hidden="true"/><span>{label}</span></button>)}</nav><div className="flex user"><button className="syncButton" aria-label={status} title={status} data-state={status==='روی دستگاه'||status==='همگام شد'?'ok':'warn'} onClick={()=>M('sync')}>{status==='روی دستگاه'?<Save/>:status==='همگام شد'?<CloudCheck/>:status==='آفلاین'?<CloudOff/>:<RefreshCw/>}</button><button className="timerBtn" aria-label="تایمر استراحت" onClick={()=>M('timer')}><Timer/>{time?fa(time):''}</button><button className="avatar" aria-label="پروفایل من" onClick={()=>P(3)}>{db.profile?.name?.trim()?.[0]||'ص'}</button></div></div></header>
<main className={page===5?'chatMain':undefined}>{!modal&&warn}{conflict&&<button className="conflict" onClick={()=>M('sync')}>برای همگام‌سازی، نسخهٔ موردنظر را انتخاب کن</button>}
{page===5?<Chat db={db} week={week} day={day} busy={busy} persist={data=>persist(data,false,null)} openSettings={()=>M('ai')}/>:page===4?<Library cat={cat} open={id=>{view(id);A('');M('movement')}}/>:page===3?<Profile ai={<AIShortcut cfg={db.coach} open={()=>M('ai')}/>} saved={db.profile} draft={profileDraft} update={updateProfile} busy={busy} submit={profile=>persist({...db,profile})}/>:page===0?<><div className="flex heading"><h1>برنامه هفتگی</h1><div className="flex dates"><button aria-label="هفته قبل" onClick={()=>W(+date(week,-7))}><ChevronRight/></button><button className="weekLabel" onClick={()=>W(start())}>{fmt(date(week))} تا {fmt(date(week,6),true)}</button><button aria-label="هفته بعد" onClick={()=>W(+date(week,7))}><ChevronLeft/></button>{!isCurrentWeek&&<button className="currentWeekBtn" onClick={()=>W(start())}>هفته جاری</button>}</div></div>
<div className="days">{plan.map((s,i)=>{const sDone=s.list.length>0&&s.list.every(x=>x.done);const sRun=Boolean(s.startedAt&&!s.durationSec);return <button key={i} className={i===day?'chosen':''} aria-pressed={i===day} onClick={()=>D(i)}><span className={'dayIcon'+(sDone?' doneDay':sRun?' liveDay':'')}>{sDone?<Check/>:<Dumbbell/>}</span><b>{days[s.day]}</b><span>{sRun?'در حال تمرین':sDone?'تکمیل شد':'جلسه '+order[i]}</span></button>})}</div>
<section className="hero" style={{'--photo':'url(./'+day+'.webp)'}}>
<div className="eyebrow">جلسه {order[day]}<i/> {fmt(date(week,session.day))}</div><h2>{session.title}</h2>
<div className="meta"><span><Dumbbell/>{fa(list.length)} حرکت</span><span><Layers/>{fa(total)} ست</span><span><Timer/>{session.durationSec?'زمان ثبت‌شده: '+formatDurationFa(session.durationSec):running?'در حال تمرین: '+formatClock(elapsedSec):'حدود '+fa(Math.ceil(total*3.5/5)*5)+' دقیقه'}</span></div>
{(running||session.durationSec)&&<div className="sessionTimerBar">
 {running?<><strong>زمان تمرین · <span dir="ltr">{formatClock(elapsedSec)}</span></strong><div className="timerBarActions"><button type="button" className="record" disabled={busy} onClick={finishWorkout}><Square size={15}/>پایان و ثبت زمان</button>{done===0&&<button type="button" className="guide" disabled={busy} aria-label="لغو تایمر" onClick={resetWorkoutTimer}><RotateCcw size={15}/>لغو</button>}</div></>:<><span>زمان کل این جلسه: <b>{formatDurationFa(session.durationSec)}</b></span><button type="button" className="guide" disabled={busy} onClick={resetWorkoutTimer}><RotateCcw size={15}/>پاک کردن زمان</button></>}
</div>}
<div className="heroActions"><button className="primary" onClick={startWorkout}>{done===list.length?<Check/>:<Play fill="currentColor"/>}{done===list.length?'مشاهده نتیجه':running||done?'ادامه تمرین':'شروع تمرین'}</button><button className="ai" onClick={()=>M('coach')}><Sparkles/>مربی هوشمند</button></div>
</section>
<div className="flex sub"><h2>حرکات تمرین</h2><small>{fa(done)} از {fa(list.length)}</small><div className="track"><div style={{width:(list.length?done/list.length*100:0)+'%'}}/></div><button onClick={edit}><Pencil/>ویرایش برنامه</button></div>
{list.map((x,j)=>{const ws=x.log?.filter(l=>!l.warmup&&(x.done||l.done));const doneSets=x.log?.filter(l=>l.done&&!l.warmup).length||0;const show=ws?.length?ws:(x.done?x.log:null);return <article className={x.done?'done':''} key={j}><button className="thumb" aria-label={'راهنمای '+x.name} onClick={()=>open(j,'guide')}><Figure x={x} move={cat.lookup(x.name)}/></button><button className="detail" onClick={()=>open(j)}><strong>{x.name}</strong><span className="cardSets">{show?fa(show.length)+' ست'+(ws?.length&&ws.length<x.log.length?' اصلی':'')+' · '+fa(Math.max(...show.map(l=>+l.w)))+' کیلوگرم':doneSets>0?fa(doneSets)+' از '+fa(x.sets)+' ست ثبت‌شده':fa(x.sets)+' ست × '+fa(x.reps)+' تکرار'}</span><span className="rpeLine" data-level={targetOf(x)}>شدت {fa(targetOf(x))} از ۱۰ · {titles[targetOf(x)]}</span>{!x.done&&<small className="suggested">{loadAdvice({db,cat,week,day:session.day,x}).label}</small>}</button>
<button aria-label="روش اجرا" className="guide" onClick={()=>open(j,'guide')}><BookOpen/><span>روش اجرا</span></button><button className="record" onClick={()=>open(j)}>{x.done||doneSets>0?<Pencil/>:<Plus/>}{x.done||doneSets>0?'ویرایش':'ثبت ست'}</button><button className="check" disabled={busy} aria-label={'انجام '+x.name} aria-pressed={!!x.done} onClick={()=>patch(j,{done:!x.done})}><span className="checkDot" aria-hidden="true"><Check/></span></button></article>})}
</>:page===2?<HistoryView {...{db,week,days,fmt,date,fa,busy,openLogs}} remove={id=>persist(removePlan(db,id),false,'',true)} reuse={async selected=>{if(await persist(applyPlan(db,week,selected,'reuse'))){D(0);P(0)}}}>{history.length?history.map(s=><section className="panel" key={s.date}><div className="flex"><h3>{s.title}</h3><span>{fmt(s.date,true)}</span></div>{s.durationSec&&<p className="durationTag"><Timer size={15}/> مدت تمرین: {formatDurationFa(s.durationSec)}</p>}{s.entries.map((x,j)=><p key={j}>{x.name} · {x.log?x.log.map(l=>(l.warmup?'(گرم) ':'')+fa(l.w)+' کیلو × '+fa(l.r)).join('، '):'انجام شد'}{(x.loggedTarget||x.rpe||x.effort)&&<small className="effortHistory">{(x.loggedTarget||x.rpe)?'شدت هدف '+fa(x.loggedTarget??x.rpe)+' از ۱۰':''}{x.effort?' · شدت واقعی '+actualText(x.effort):''}</small>}</p>)}<button className="record" onClick={()=>{W(s.t);D(s.j);P(0)}}>نمایش جلسه</button></section>):<p>با علامت زدن هر حرکت، سابقهٔ آن اینجا نمایش داده می‌شود.</p>}</HistoryView>:<Progress db={db} cat={cat} week={week} history={history} choices={choices} selected={selected} onSelect={T} fmt={fmt} fa={fa}/>}
</main>
 {modal==='live'&&item&&<Live {...{session,week,day,idx,elapsedSec,time,H,autoRest,setAutoRest,restSec,setRestSec,busy,error,Field,fa}}
 select={I} submit={submitLive} close={()=>M('')} manual={()=>open(idx)}
 advice={loadAdvice({db,cat,week,day:session.day,x:item})}
 previous={(lastExerciseRecord({db,cat,week,day:session.day,x:item})?.e?.log||[]).filter(l=>!l.warmup)}
 figure={<Figure x={item} move={cat.lookup(item.name)}/>}/>}
{modal&&modal!=='live'&&<div className="shade" onClick={()=>{if(!busy){setBackupPreview(null);A('');M(modal==='library'?'edit':modal==='coachAI'?'coach':modal==='swap'?'log':'')}}}><section className="modal" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()}><div className="flex modalHead"><h2>{['ai','coachAI'].includes(modal)?'تنظیمات هوش مصنوعی':modal==='library'?'کتابخانهٔ حرکات':modal==='swap'?'جایگزینی حرکت':modal==='coach'?'مربی هوشمند':modal==='sync'?(privateSync?'همگام‌سازی':'ذخیره روی دستگاه'):modal==='edit'?'ویرایش جلسه '+order[day]:modal==='timer'?'تایمر استراحت':modal==='movement'?viewed?.fa:item?.name}</h2><button className="closeBtn" aria-label="بستن" disabled={busy} onClick={()=>{setBackupPreview(null);A('');M(modal==='library'?'edit':modal==='coachAI'?'coach':modal==='swap'?'log':'')}}><X/></button></div>
{['ai','coachAI'].includes(modal)&&<AISettings db={db} busy={busy} save={data=>persist(data,false,modal==='coachAI'?'coach':'')}/>}
{modal==='movement'&&viewed?<Movement key={viewId} move={viewed} {...{db,busy,B,saveDevice}}/>:modal==='ai'?null:modal==='library'?<ExercisePicker cat={cat} draft={draft} day={day} plan={plan} add={addMove}/>:modal==='swap'&&item?<SwapPicker cat={cat} plan={plan} profile={db.profile} currentName={item.name} onPick={swapCurrentMove}/>:['coach','coachAI'].includes(modal)?<div hidden={modal==='coachAI'}><Coach openSettings={()=>M('coachAI')} db={db} week={week} plan={plan} period={fmt(date(week))+' تا '+fmt(date(week,6),true)} persist={persist} busy={busy} B={B}/></div>:modal==='sync'?<div className="syncPanel">
<h3>{status}</h3><p>{ready}</p>
{!privateSync?<><p>برنامه، مشخصات بدنی و تمرین‌ها در همین مرورگر ذخیره می‌شوند. این نسخه با سرور همگام نمی‌شود. پاک کردن داده‌های سایت، اطلاعات تمرین را هم حذف می‌کند.</p><button className="record" onClick={()=>{const link=document.createElement('a');const file=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));link.href=file;link.download='setyar-backup.json';link.click();setTimeout(()=>URL.revokeObjectURL(file),2000)}}>دریافت پشتیبان شخصی</button><label className="record uploadBtn"><Upload size={17}/>بازیابی از فایل پشتیبان<input type="file" accept=".json,application/json" hidden onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;A('');try{setBackupPreview(parseBackup(await file.text()))}catch(err){setBackupPreview(null);A(err.message||'خواندن فایل پشتیبان ممکن نشد.')}}}/></label>{backupPreview&&<div className="backupConfirm"><strong>فایل پشتیبان معتبر است</strong><small>{fa(backupPreview.summary.weeksCount)} هفته · {fa(backupPreview.summary.sessionsDone)} جلسهٔ ثبت‌شده · {fa(backupPreview.summary.chatsCount)} گفت‌وگو</small><p>بازیابی پشتیبان، اطلاعات فعلی این مرورگر را جایگزین می‌کند.</p><div className="flex"><button type="button" className="primary" disabled={busy} onClick={async()=>{if(await persist(backupPreview.db,true,'',true))setBackupPreview(null)}}>تأیید و جایگزینی</button><button type="button" className="record" disabled={busy} onClick={()=>setBackupPreview(null)}>انصراف</button></div></div>}</>:conflict?<><p>این موارد در دو دستگاه تغییر کرده‌اند. برای موارد مشترک، یک نسخه را نگه دار. سایر تغییرات با هم ترکیب می‌شوند.</p>
<strong>{conflict.problems.join('، ')}</strong>
<button className="primary" onClick={()=>{M('');refresh('local')}}>نگه‌داشتن تغییرات این دستگاه</button>
<button className="record" onClick={()=>{M('');refresh('server')}}>نگه‌داشتن تغییرات سرور</button></>:<>
<p>تغییرات ابتدا روی این دستگاه ذخیره می‌شوند. بعد از اتصال، برنامه را باز نگه دار تا پیام «همگام شد» را ببینی.</p>
<p>برای استفاده در باشگاه، برنامه را به صفحهٔ اصلی اضافه کن و یک بار از همان‌جا با اینترنت باز کن. قبل از خروج، وضعیت «آمادهٔ استفاده آفلاین» را بررسی کن.</p>
<small>تا قبل از همگام‌سازی، داده‌های مرورگر را پاک نکن. نسخهٔ محلی روی این دستگاه در دسترس می‌ماند.</small>
<button className="primary" onClick={()=>{M('');refresh()}}><RefreshCw/>همگام‌سازی اکنون</button></>}</div>:modal==='timer'?<><h1 style={{textAlign:'center'}}>{fa(time)} ثانیه</h1><div className="flex">{[60,90,120,180,0].map(t=><button key={t} className="record" onClick={()=>{if(t)setRestSec(t);H(t)}}>{t?fa(t):'توقف'}</button>)}</div><label className="tick restAutoTick"><input type="checkbox" checked={autoRest} onChange={e=>setAutoRest(e.target.checked)}/>شروع خودکار تایمر بعد از ثبت هر ست اصلی (پیش‌فرض {fa(restSec)} ثانیه)</label></>:modal==='guide'?<><Movement key={item.name} pic={item.pic} move={cat.lookup(item.name)||cat.custom(item.name)} {...{db,busy,B,saveDevice}}/><button className="primary" disabled={busy} onClick={()=>M('log')}>ثبت ست‌ها</button></>:modal==='log'&&item?(()=>{
 const prevRecord=lastExerciseRecord({db,cat,week,day:session.day,x:item})
 const prevAll=prevRecord?.e?.log||[]
 const prevWork=prevAll.filter(l=>!l.warmup)
 const advice=loadAdvice({db,cat,week,day:session.day,x:item})
 let workNo=0
 return <>
<div className="logTopBar">
 <div className="logTopBtns">
  <button type="button" className="restPill guidePill" onClick={()=>M('guide')}><BookOpen size={15}/>روش اجرا</button>
  <button type="button" className="restPill" onClick={()=>{A('');M('swap')}}><ArrowLeftRight size={15}/>جایگزین</button>
 </div>
 {running&&<span className="liveBadge" dir="ltr"><Timer size={15}/>{formatClock(elapsedSec)}</span>}
 <div className="restQuick">{[60,90,120].map(t=><button type="button" key={t} className={'restPill'+(restSec===t?' selected':'')} onClick={()=>{setRestSec(t);H(t)}}>{fa(t)} ث</button>)}{time>0&&<button type="button" className="restPill stop" onClick={()=>H(0)}>{fa(time)}</button>}</div>
</div>
<p className="logGoal">هدف: {fa(item.sets)} ست × {fa(item.reps)} تکرار · شدت {fa(targetOf(item))} از ۱۰ ({titles[targetOf(item)]})</p>
{prevAll.length>0&&<div className="prevSessionLine"><span>جلسهٔ قبل ({fmt(new Date(prevRecord.date))}):</span> <b>{prevAll.map(l=>(l.warmup?'(گرم) ':'')+fa(l.w)+'×'+fa(l.r)).join('، ')}</b></div>}
<div className="grid logGrid gridHead"><span>ست</span><span>وزنه (کیلو)</span><span>تکرار</span><span>ثبت</span><span></span></div>
{rows.map((l,j)=>{
 if(!l.warmup)workNo++
 const prevSet=l.warmup?null:prevWork[workNo-1]
 return <div className={'grid logGrid'+(l.warmup?' warmupRow':'')+(l.done?' setDoneRow':'')} key={j}>
  <button type="button" className={'setTypeBtn'+(l.warmup?' warmup':'')} aria-pressed={!!l.warmup} aria-label={l.warmup?'ست گرم‌کردن (تبدیل به ست اصلی)':'ست اصلی '+fa(workNo)+' (تبدیل به گرم‌کردن)'} title={l.warmup?'ست گرم‌کردن':'تبدیل به گرم‌کردن'} onClick={()=>R(rows.map((q,n)=>n===j?{...q,warmup:!q.warmup}:q))}>{l.warmup?'گرم':fa(workNo)}</button>
  <div className="fieldWrap"><Field label="وزنه" decimal value={l.w} onChange={v=>R(rows.map((q,n)=>n===j?{...q,w:v}:q))}/>{prevSet&&<small className="prevHint">قبلی {fa(prevSet.w)}</small>}</div>
  <div className="fieldWrap"><Field label="تکرار" value={l.r} onChange={v=>R(rows.map((q,n)=>n===j?{...q,r:v}:q))}/>{prevSet&&<small className="prevHint">× {fa(prevSet.r)}</small>}</div>
  <button type="button" className={'setCheckBtn'+(l.done?' checked':'')} aria-pressed={!!l.done} aria-label={(l.done?'لغو ثبت ست ':'ثبت ست ')+fa(j+1)} onClick={()=>toggleSetDone(j,prevWork,advice.kg)}><Check size={16}/></button>
  <button type="button" className="rowTrash" aria-label={'حذف ست '+fa(j+1)} disabled={rows.length===1} onClick={()=>R(rows.filter((_,n)=>n!==j))}><Trash2/></button>
 </div>
})}
<button type="button" className="guide addSetBtn" disabled={rows.length>=50} onClick={()=>{const last=rows.at(-1);R([...rows,{w:last.w,r:last.r,done:false}])}}><Plus/>افزودن ست</button>
<label className="tick restAutoTick"><input type="checkbox" checked={autoRest} onChange={e=>setAutoRest(e.target.checked)}/>شروع خودکار استراحت ({fa(restSec)} ثانیه) با تیک زدن هر ست اصلی</label>
<small className="logHint">با زدن شمارهٔ ست می‌توانی آن را «گرم‌کردن» علامت بزنی. برای حرکت بدون وزنه صفر وارد کن.</small>
<details className="targetDetails"><summary>توضیح شدت هدف · {fa(targetOf(item))} از ۱۰</summary><div className="targetBox">در پایان آخرین ست اصلی، باید بتوانی {reserve(targetOf(item))} با فرم درست انجام بدهی.</div></details>
<WeightCoach db={db} cat={cat} week={week} day={session.day} x={item} prev={prevRecord} Field={Field} rows={rows} R={R} effort={effort} setEffort={setEffort}/>
<div className="logFooter"><button className="primary" disabled={busy} onClick={()=>rows.some(l=>l.w===''||!Number.isFinite(+l.w)||+l.r<1)?A('وزنه و تکرار همهٔ ست‌ها را وارد کن.'):patch(idx,{log:rows.map(({done,...rest})=>({...rest,done:true})),effort,loggedTarget:item.loggedTarget??targetOf(item),done:true},true)}><Check/>ثبت و تکمیل حرکت</button></div></>})():<>
<Summary p={db.profile}/><label>عنوان جلسه<input value={draft.title} maxLength={60} onChange={e=>F({...draft,title:e.target.value})}/></label>
<label>روز تمرین<select value={draft.day} onChange={e=>F({...draft,day:+e.target.value})}>{days.map((d,i)=><option value={i} key={i}>{d}</option>)}</select>{draft.day!==session.day&&plan.some(s=>s.day===draft.day)&&<small>روز این دو جلسه با هم جابه‌جا می‌شود.</small>}</label>
<datalist id="moves">{cat.items().map(m=><option key={m.id} value={m.fa}>{m.en}</option>)}</datalist>
{draft.list.map((x,j)=><div key={j} className="editrow"><div className="flex"><input list="moves" aria-label="نام حرکت" placeholder="نام حرکت" value={x.name} onChange={e=>change(j,{name:e.target.value,pic:null,targetKg:null,done:false,log:null,effort:null,loggedTarget:null})}/><button aria-label="حذف حرکت" onClick={()=>F({...draft,list:draft.list.filter((_,n)=>n!==j)})}><Trash2/></button></div>
<div className="flex">ست<Field label="ست" value={x.sets} onChange={v=>change(j,{sets:v})}/>تکرار<Field label="تکرار" value={x.reps} onChange={v=>change(j,{reps:v})}/></div>
<label>شدت هدف ست آخر<select value={targetOf(x)} onChange={e=>change(j,{rpe:Number(e.target.value)})}>{targets.map(n=><option key={n} value={n}>{describe(n)}</option>)}</select></label>
{!names.includes(x.name)&&<label>{x.pic?'تغییر تصویر':'تصویر حرکت'}<input type="file" accept="image/*" onChange={async e=>{let f=e.target.files[0];if(!f)return;try{let bitmap=await createImageBitmap(f),c=document.createElement('canvas'),s=Math.min(1,450/Math.max(bitmap.width,bitmap.height));c.width=bitmap.width*s;c.height=bitmap.height*s;c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);change(j,{pic:c.toDataURL('image/webp',.65)})}catch{A('تصویر قابل خواندن نیست')}}}/></label>}</div>)}
<div className="editActions"><button type="button" className="guide" onClick={()=>F({...draft,list:[...draft.list,{name:'',sets:3,reps:10,rpe:7}]})}><Plus/>حرکت دلخواه</button><button type="button" className="record" onClick={()=>{A('');M('library')}}><BookOpen/>کتابخانهٔ حرکات · {fa(cat.items().length)}</button></div>
<small>ویرایش روی این جلسه{week>=start()?' و الگوی هفته‌های جدید':''} اعمال می‌شود. تغییر نام یا حذف حرکت، ثبت همین جلسه را پاک می‌کند.</small><button className="primary" disabled={busy} onClick={commit}><Save/>ذخیره برنامه</button></>}
{msg&&<aside>{msg}</aside>}{warn}</section></div>}</>}