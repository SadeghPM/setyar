import Live,{readLive,remember} from './Live'
import {record,currentSet} from './live.mjs'
import {privateSync} from './config.js'
import {catalog,normalizeSession,numberText} from './catalog'
import {ExercisePicker,SwapPicker,WeightCoach} from './Training'
import {loadAdvice,lastExerciseRecord} from './load'
import {targetOf,reserve,titles} from './intensity'
import Activity from './Activity'
import {archive,cleanPlan,removePlan} from './planHistory'
import {applyPlan} from './planner'
import Chat from './Chat'
import {formatClock,formatDurationFa} from './chatTools'
import AISettings,{AIShortcut} from './AISettings'
import Profile from './Profile'
import Food from './Food'
import {estimateTargets} from './nutrition'
import {Library,Movement} from './Library'
import {parseBackup} from './journal'
import {useJournal} from './useJournal'
import {useEffect,useRef,useState} from 'react'
import {CalendarDays,CalendarPlus,ChartNoAxesCombined,CheckCircle2,ChevronDown,ChevronLeft,ChevronRight,Check,Droplets,Flame,Plus,Trash2,Pencil,Play,Dumbbell,Layers,Timer,X,BookOpen,Save,UserRound,CloudCheck,CloudOff,RefreshCw,MessageCircle,Square,RotateCcw,Upload,ArrowLeftRight,Utensils,Sun,Moon} from 'lucide-react'
import SessionEditor from './SessionEditor'
const fa=n=>Number(n).toLocaleString('fa-IR'),days=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'],order=['اول','دوم','سوم']
function start(){let d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()-(d.getDay()+1)%7,8)}
function date(t,n=0){let d=new Date(+t);d.setDate(d.getDate()+n);return d}
function fmt(d,year=false){return d.toLocaleDateString('fa-IR',{day:'numeric',month:'long',...(year?{year:'numeric'}:{})})}
const num=x=>numberText(x).replace(/,/g,'.')
function Field({value,onChange,label,decimal=false}){return <input aria-label={label} inputMode={decimal?'decimal':'numeric'} value={String(value).replace(/\d/g,c=>fa(c))} placeholder="ـ" onChange={e=>{let v=num(e.target.value);if((decimal?/^\d{0,4}(\.\d{0,2})?$/:/^\d{0,3}$/).test(v))onChange(v)}}/>}
function Figure({x,move}){
 const [failed,F]=useState('')
 if(x.pic)return <img src={x.pic} alt={x.name} width="450" height="450"/>
 if(!move?.image||failed===move.image)return <BookOpen className="bookThumb"/>
 return <span className="diagramThumb"><img loading="lazy" src={'./'+move.image} alt="" width="900" height="450" onError={()=>F(move.image)}/></span>
}
function useDevicePreference(key,fallback){
 const [value,set]=useState(()=>{
  try{
   const stored=localStorage.getItem('setyar.'+key)
   if(typeof fallback==='boolean')return stored===null?fallback:stored!=='off'
   if(typeof fallback==='string')return stored==='light'||stored==='dark'?stored:fallback
   return [60,90,120,180].includes(+stored)?+stored:fallback
  }catch{return fallback}
 })
 function change(next){
  set(next)
  try{localStorage.setItem('setyar.'+key,typeof next==='boolean'?(next?'on':'off'):String(next))}catch{}
 }
 return [value,change]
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
const navItems=[
 ['برنامه',CalendarDays,0],
 ['پیشرفت',ChartNoAxesCombined,1],
 ['گفت‌وگو',MessageCircle,5],
 ['پروفایل',UserRound,3],
 ['حرکات',BookOpen,4]
]

export default function Page(){
const [viewId,view]=useState(null)
const [effort,setEffort]=useState('')
const [activeRow,expand]=useState(-1)
const [replaceRow,replaceAt]=useState(-1)
const [repeatEdit,setRepeatEdit]=useState(false)
const [profileDraft,updateProfile]=useState(null)
const [planning,planMode]=useState(false)
const [section,setSection]=useState('overview')
const [foodOpen,setFoodOpen]=useState(false)
const [restView,setRestView]=useState(false)
const [weekOpen,setWeekOpen]=useState(false)
const [backupPreview,setBackupPreview]=useState(null)
const [restSec,setRestSec]=useDevicePreference('rest',90)
const [autoRest,setAutoRest]=useDevicePreference('autoRest',true)
const [awake,toggle]=useDevicePreference('screen',true)
const [theme,setTheme]=useDevicePreference('theme','dark')
const [now,setNow]=useState(()=>Date.now())
const didInitDay=useRef(false)
const [busy,B]=useState(false),[page,P]=useState(0),[day,D]=useState(0),[week,W]=useState(0),[modal,M]=useState(''),[idx,I]=useState(0),[draft,F]=useState(null),[rows,R]=useState([]),[metric,T]=useState(''),[msg,A]=useState(''),[time,H]=useState(0)
const {db,status,ready,conflict,refresh,saveDevice,error,E}=useJournal(!!modal||busy||!!profileDraft)
useEffect(()=>{W(start())},[])
useEffect(()=>{
 document.documentElement.dataset.theme=theme
 const meta=document.querySelector('meta[name=theme-color]')
 if(meta)meta.content=theme==='light'?'#f4f6f8':'#121417'
},[theme])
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
   return
  }
 }
 const p=db.weeks?.[week]||db.plan
 const today=(new Date().getDay()+1)%7
 const match=p.findIndex(s=>s.day===today)
 const pending=p.findIndex(s=>s.list.some(x=>!x.done))
 D(match>=0?match:pending>=0?pending:0)
 setRestView(match<0)
},[db,week])
const hasActiveTimer=Boolean(db&&(Object.values(db.weeks||{}).some(wk=>(wk||[]).some(s=>s.startedAt&&!s.durationSec))||db.plan?.some(s=>s.startedAt&&!s.durationSec)))
useEffect(()=>{
 if(!hasActiveTimer)return
 setNow(Date.now())
 const id=setInterval(()=>setNow(Date.now()),1000)
 return()=>clearInterval(id)
},[hasActiveTimer])
useEffect(()=>{if(!time)return;let t=Date.now();let id=setTimeout(()=>{const nextTime=Math.max(0,time-Math.max(1,Math.round((Date.now()-t)/1000)));if(nextTime===0)ringRestTimer();H(nextTime)},1000);return ()=>clearTimeout(id)},[time])
function closeModal(){
 if(busy)return
 if(modal==='edit'&&JSON.stringify(draft)!==JSON.stringify(session)&&!window.confirm('بدون ذخیرهٔ تغییرات خارج می‌شوی؟'))return
 setBackupPreview(null);A('')
 M(modal==='library'?'edit':modal==='swap'?'log':'')
}
useEffect(()=>{
 function esc(e){if(e.key==='Escape'&&modal!=='live')closeModal()}
 window.addEventListener('keydown',esc)
 document.body.style.overflow=modal?'hidden':''
 return()=>window.removeEventListener('keydown',esc)
},[modal,busy,draft,db,week,day])
if(!db)return <main>{error?<button onClick={()=>location.reload()}>{error} · تلاش دوباره</button>:'در حال دریافت برنامه…'}</main>
const cat=catalog(db)
const viewed=cat.get(viewId)
const plan=db.weeks[week]||db.plan,session=plan[day],list=session.list,done=list.filter(x=>x.done).length,item=list[idx],total=list.reduce((n,x)=>n+Number(x.sets),0)
const running=Boolean(session.startedAt&&!session.durationSec)
const elapsedSec=running?Math.max(0,Math.floor((now-session.startedAt)/1000)):0
async function save(next,edit=false,moves=db.moves||{},back='',template=edit){
 if(busy)return
 let weeks={...db.weeks,[week]:next},base=db.plan
 if(template&&week>=start()){
 base=structuredClone(db.plan);base.forEach((s,j)=>s.day=next[j].day);base[day]=cleanPlan(next)[day]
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
 if(done===list.length){setSection('logs');P(1);window.scrollTo(0,0);return}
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
function edit(){expand(-1);replaceAt(-1);setRepeatEdit(false);A('');F(structuredClone(session));M('edit')}
function commit(){if(!draft.title.trim()||!draft.list.length||draft.list.some(x=>!x.name.trim()||+x.sets<1||+x.sets>50||+x.reps<1))return A('عنوان، نام حرکت، ۱ تا ۵۰ ست و تعداد تکرار را کامل کن.')
const swap=plan.findIndex((s,j)=>j!==day&&s.day===draft.day)
let next=structuredClone(plan);if(swap>=0)next[swap].day=session.day;try{const result=normalizeSession(draft,db,day,plan);next[day]=result.session
 const removed=session.list.filter(x=>(x.done||x.log?.length)&&!result.session.list.some(y=>y.name===x.name&&(y.done||y.log?.length)))
 if(removed.length&&!window.confirm('با ذخیره، سابقهٔ این جلسه برای «'+removed.map(x=>x.name).join('، ')+'» پاک می‌شود. ادامه می‌دهی؟'))return
 save(next,true,result.moves,'',repeatEdit)}catch(e){A(e.message)}}
function addMove(name){
 const list=[...draft.list]
 const at=replaceRow>=0?replaceRow:list.length
 const old=list[at]
 list[at]={name,sets:old?.sets??3,reps:old?.reps??10,rpe:old?targetOf(old):7}
 F({...draft,list});expand(at);replaceAt(-1);A('');M('edit')
}
let history=Object.entries(db.weeks).flatMap(([t,p])=>p.map((s,j)=>({...s,t:+t,j,date:date(t,s.day),entries:s.list.filter(x=>x.done).map(x=>({...x,name:cat.lookup(x.name)?.fa||x.name}))}))).filter(s=>s.entries.length||s.durationSec).sort((a,b)=>b.date-a.date)
let choices=[...new Set(history.flatMap(s=>s.entries.filter(x=>x.log).map(x=>x.name)))],selected=metric||choices[0]
const warn=error&&<aside>{error}<button onClick={()=>location.reload()}>تازه‌سازی</button></aside>
function switchWeek(nextWeek){
 W(nextWeek)
 const cur=start()
 if(nextWeek===cur){
  const curPlan=db.weeks?.[nextWeek]||db.plan
  const today=(new Date().getDay()+1)%7
  const match=curPlan.findIndex(s=>s.day===today)
  const pending=curPlan.findIndex(s=>s.list.some(x=>!x.done))
  D(match>=0?match:pending>=0?pending:0)
  setRestView(match<0)
 }else{
  setRestView(false)
 }
}
const isCurrentWeek=week===start()
const todayWeekday=(new Date().getDay()+1)%7
const todaySessionIdx=plan.findIndex(s=>s.day===todayWeekday)
const isRestToday=isCurrentWeek&&todaySessionIdx<0
const isRestView=isRestToday&&restView
const allWeekDone=plan.every(s=>s.list.length>0&&s.list.every(x=>x.done))
const foodEst=estimateTargets(db.profile||{},plan)
const foodGuide=db.foodGuide||null
const foodMode=isRestView?'rest':'training'
const activeCal=foodGuide?(isRestView?foodGuide.caloriesRest:foodGuide.caloriesTrain):(isRestView?foodEst.caloriesRest:foodEst.caloriesTrain)
const activeProtein=foodGuide?foodGuide.protein:foodEst.protein
const activeWater=foodGuide?foodGuide.waterLiters:foodEst.waterLiters
return <><header><div className="wrap flex"><b className="brand"><img src="./favicon.svg" width="42" height="36" alt=""/>ست‌یار</b><nav aria-label="اصلی">{navItems.map(([label,Icon,target])=><button key={label} className={page===target?'active':''} aria-current={page===target?'page':undefined} onClick={()=>{setSection('overview');setFoodOpen(false);if(page!==5)planMode(false);P(target);T('');window.scrollTo(0,0)}}><Icon aria-hidden="true"/><span>{label}</span></button>)}</nav><div className="flex user"><button className="syncButton" aria-label={status} title={status} data-state={status==='روی دستگاه'||status==='همگام شد'?'ok':'warn'} onClick={()=>M('sync')}>{status==='روی دستگاه'?<Save/>:status==='همگام شد'?<CloudCheck/>:status==='آفلاین'?<CloudOff/>:<RefreshCw/>}</button><button className="timerBtn" aria-label="تایمر استراحت" onClick={()=>M('timer')}><Timer/>{time?fa(time):''}</button><button className="themeBtn" aria-label={theme==='dark'?'تغییر به نمای روشن':'تغییر به نمای تیره'} title={theme==='dark'?'نمای روشن':'نمای تیره'} onClick={()=>setTheme(theme==='dark'?'light':'dark')}>{theme==='dark'?<Sun/>:<Moon/>}</button><button className="avatar" aria-label="پروفایل من" onClick={()=>{P(3);window.scrollTo(0,0)}}>{db.profile?.name?.trim()?.[0]||<UserRound size={18}/>}</button></div></div></header>
<main className={page===5?'chatMain':undefined}>{!modal&&warn}{conflict&&<button className="conflict" onClick={()=>M('sync')}>برای همگام‌سازی، نسخهٔ موردنظر را انتخاب کن</button>}
{page===5?<Chat planning={planning} planMode={planMode} onApplied={t=>{W(t);D(0);setFoodOpen(false);setRestView(false);P(0);planMode(false)}} db={db} week={week} day={day} busy={busy} persist={data=>persist(data,false,null)} openSettings={()=>{P(3);window.scrollTo(0,0)}}/>:page===4?<Library cat={cat} open={id=>{view(id);A('');M('movement')}}/>:page===3?<Profile {...{Field,fa,awake,toggle,restSec,setRestSec,autoRest,setAutoRest,theme,setTheme,status}} storage={()=>M('sync')} ai={<AIShortcut cfg={db.coach} open={()=>M('ai')}/>} saved={db.profile} draft={profileDraft} update={updateProfile} busy={busy} submit={profile=>persist({...db,profile})}/>:page===0?foodOpen?<><div className="flex weekHead foodBackHead"><button type="button" className="record" onClick={()=>{setFoodOpen(false);window.scrollTo(0,0)}}><ChevronRight size={17}/>بازگشت به امروز</button><h1>راهنمای تغذیه</h1></div><Food key={foodMode} initialMode={foodMode} db={db} plan={plan} busy={busy} persist={data=>persist(data,false,null)} openProfile={()=>{setFoodOpen(false);P(3);window.scrollTo(0,0)}} openAI={()=>M('ai')} openChat={()=>{setFoodOpen(false);planMode(false);P(5);window.scrollTo(0,0)}} fa={fa}/></>:<><div className="flex weekHead"><div className="todayTitle"><h1>{isCurrentWeek?'امروز':'برنامه هفتگی'}</h1><button type="button" className="weekToggle" aria-expanded={weekOpen||!isCurrentWeek} onClick={()=>setWeekOpen(v=>!v)}><span>{isCurrentWeek?days[todayWeekday]+' '+fmt(date(week,todayWeekday)):fmt(date(week))+' تا '+fmt(date(week,6),true)}</span><ChevronDown size={15}/></button></div><button type="button" className="weekCoach" onClick={()=>{planMode(true);P(5);window.scrollTo(0,0)}}><CalendarPlus size={17}/>مربی هوشمند</button></div>
{(weekOpen||!isCurrentWeek)&&<div className="flex dates"><button type="button" aria-label="هفته قبل" onClick={()=>switchWeek(+date(week,-7))}><ChevronRight/></button><button type="button" className="weekLabel" onClick={()=>switchWeek(start())}>{fmt(date(week))} تا {fmt(date(week,6),true)}</button><button type="button" aria-label="هفته بعد" onClick={()=>switchWeek(+date(week,7))}><ChevronLeft/></button>{!isCurrentWeek&&<button type="button" className="currentWeekBtn" onClick={()=>switchWeek(start())}>هفته جاری</button>}</div>}
<div className={isRestToday?'days daysFour':'days'}>
 {isRestToday&&<button type="button" className={isRestView?'chosen':''} aria-pressed={isRestView} onClick={()=>setRestView(true)}><b>استراحت</b><span className="dayBadge">امروز</span></button>}
 {plan.map((s,i)=>{const sDone=s.list.length>0&&s.list.every(x=>x.done);const sRun=Boolean(s.startedAt&&!s.durationSec);const isToday=isCurrentWeek&&s.day===todayWeekday;return <button type="button" key={i} className={!isRestView&&i===day?'chosen':''} aria-pressed={!isRestView&&i===day} onClick={()=>{setRestView(false);D(i)}}><b>{days[s.day]}</b>{sDone?<Check size={16} aria-label="تکمیل شد"/>:sRun?<Timer size={15} aria-label="در حال تمرین"/>:isToday?<span className="dayBadge">امروز</span>:null}</button>})}
</div>
{isRestView?<section className="hero restHero">
<div className="heroBody">
<div className="eyebrow">امروز · {days[todayWeekday]} {fmt(date(week,todayWeekday))}</div><h2>روز استراحت و ریکاوری</h2>
<p className="restNote">{allWeekDone?'هر ۳ جلسهٔ این هفته کامل شده است. امروز روی تغذیه، آب کافی و ریکاوری تمرکز کن.':'جلسهٔ بعدی: '+session.title+' ('+days[session.day]+'). امروز روی پروتئین کافی، آب و ریکاوری تمرکز کن.'}</p>
<div className="heroActions"><button type="button" className="primary" onClick={()=>setRestView(false)}><Dumbbell size={18}/>{allWeekDone?'مرور جلسات هفته':'مشاهده جلسه بعدی ('+days[session.day]+')'}</button></div>
</div>
</section>:<section className="hero">
<img className="heroPhoto" src={'./'+day+'.webp'} alt="" width="1400" height="583" fetchPriority="high"/>
<div className="heroBody">
<div className="eyebrow">{isCurrentWeek&&session.day===todayWeekday?'امروز · ':''}جلسه {order[day]} · {fmt(date(week,session.day))}</div><h2>{session.title}</h2>
<div className="meta"><span><Dumbbell/>{fa(list.length)} حرکت</span><span><Layers/>{fa(total)} ست</span>{!running&&!session.durationSec&&<span><Timer/>حدود {fa(Math.ceil(total*3.5/5)*5)} دقیقه</span>}</div>
{(running||session.durationSec)&&<div className="sessionTimerBar">
 {running?<><strong>زمان تمرین · <span dir="ltr">{formatClock(elapsedSec)}</span></strong><div className="timerBarActions"><button type="button" className="record" disabled={busy} onClick={finishWorkout}><Square size={15}/>پایان و ثبت زمان</button>{done===0&&<button type="button" className="guide" disabled={busy} aria-label="لغو تایمر" onClick={resetWorkoutTimer}><RotateCcw size={15}/>لغو</button>}</div></>:<><span>زمان کل این جلسه: <b>{formatDurationFa(session.durationSec)}</b></span><button type="button" className="guide" disabled={busy} onClick={resetWorkoutTimer}><RotateCcw size={15}/>پاک کردن زمان</button></>}
</div>}
<div className="heroActions"><button type="button" className="primary" onClick={startWorkout}>{done===list.length?<Check/>:<Play fill="currentColor"/>}{done===list.length?'مشاهده نتیجه':running||done?'ادامه تمرین':'شروع تمرین'}</button></div>
</div>
</section>}
<section className="foodStrip" aria-label="خلاصه تغذیه امروز">
 <div className="foodStripTop">
  <div className="foodStripTitle">
   <Utensils size={16} aria-hidden="true"/>
   <div>
    <strong>{isRestView?'تغذیه روز استراحت':'تغذیه روز تمرین'}</strong>
    <span className="foodStripTag">{foodGuide?foodEst.goalLabel:'برآورد اولیه'}</span>
   </div>
  </div>
  <button type="button" className="record" onClick={()=>{setFoodOpen(true);window.scrollTo(0,0)}}>{foodGuide?'وعده‌های امروز':'تنظیم تغذیه'}<ChevronLeft size={15} aria-hidden="true"/></button>
 </div>
 <div className="foodStripStats">
  <span><Flame size={14} aria-hidden="true"/><b>{fa(activeCal)}</b> کالری</span>
  <span><CheckCircle2 size={14} aria-hidden="true"/><b>{fa(activeProtein)}</b> گرم پروتئین</span>
  <span><Droplets size={14} aria-hidden="true"/><b>{fa(activeWater)}</b> لیتر آب</span>
 </div>
</section>
{!isRestView&&<>
<div className="flex sub"><h2>حرکات تمرین</h2><small>{fa(done)} از {fa(list.length)}</small><div className="track"><div style={{width:(list.length?done/list.length*100:0)+'%'}}/></div><button type="button" onClick={edit}><Pencil/>ویرایش جلسه</button></div>
{list.map((x,j)=>{const ws=x.log?.filter(l=>!l.warmup&&(x.done||l.done));const doneSets=x.log?.filter(l=>l.done&&!l.warmup).length||0;const show=ws?.length?ws:(x.done?x.log:null);const advice=loadAdvice({db,cat,week,day:session.day,x});return <article className={x.done?'done':''} key={j}><button type="button" className="thumb" aria-label={'راهنمای '+x.name} onClick={()=>open(j,'guide')}><Figure x={x} move={cat.lookup(x.name)}/></button><button type="button" className="detail" onClick={()=>open(j)}><strong>{x.name}</strong><span className="cardSets">{show?fa(show.length)+' ست'+(ws?.length&&ws.length<x.log.length?' اصلی':'')+' · '+fa(Math.max(...show.map(l=>+l.w)))+' کیلوگرم':doneSets>0?fa(doneSets)+' از '+fa(x.sets)+' ست ثبت‌شده':fa(x.sets)+' ست × '+fa(x.reps)+' تکرار'}</span><span className="rpeLine" data-level={targetOf(x)}>شدت {fa(targetOf(x))} از ۱۰</span>{!x.done&&advice.kg!==null&&<small className="suggested">{advice.label}</small>}</button>
<button type="button" aria-label="روش اجرا" className="guide" onClick={()=>open(j,'guide')}><BookOpen/><span>روش اجرا</span></button><button type="button" className="record" onClick={()=>open(j)}>{x.done?<><Check size={15}/>تکمیل شد</>:doneSets>0?<><Pencil/>ادامه</>:<><Plus/>ثبت ست</>}</button></article>})}
</>}</>:<Activity {...{db,week,days,fmt,date,fa,busy,section,setSection,cat,history,choices,selected}}
 focus={day} onSelect={T} openSession={s=>{W(s.t);D(s.j);setFoodOpen(false);setRestView(false);P(0);window.scrollTo(0,0)}}
 remove={id=>persist(removePlan(db,id),false,'',true)}
 reuse={async selected=>{if(await persist(applyPlan(db,week,selected,'reuse'))){D(0);setFoodOpen(false);setRestView(false);P(0)}}}/>}
</main>
 {modal==='live'&&item&&<Live {...{awake,toggle,session,week,day,idx,elapsedSec,time,H,autoRest,setAutoRest,restSec,setRestSec,busy,error,Field,fa}}
 select={I} submit={submitLive} close={()=>M('')} manual={()=>open(idx)}
 advice={loadAdvice({db,cat,week,day:session.day,x:item})}
 previous={(lastExerciseRecord({db,cat,week,day:session.day,x:item})?.e?.log||[]).filter(l=>!l.warmup)}
 figure={<Figure x={item} move={cat.lookup(item.name)}/>}/>}
{modal&&modal!=='live'&&<div className="shade" onClick={closeModal}><section className={modal==='edit'?'modal sessionEditor':'modal'} role="dialog" aria-modal="true" aria-labelledby="modalTitle" onClick={e=>e.stopPropagation()}><div className="flex modalHead"><h2 id="modalTitle">{modal==='ai'?'تنظیمات هوش مصنوعی':modal==='library'?(replaceRow>=0?'انتخاب حرکت جایگزین':'کتابخانهٔ حرکات'):modal==='swap'?'جایگزینی حرکت':modal==='sync'?(privateSync?'همگام‌سازی':'ذخیره روی دستگاه'):modal==='edit'?'ویرایش جلسه '+order[day]:modal==='timer'?'تایمر استراحت':modal==='movement'?viewed?.fa:item?.name}</h2><button className="closeBtn" aria-label="بستن" disabled={busy} onClick={closeModal}><X/></button></div>
{modal==='ai'&&<AISettings db={db} busy={busy} save={data=>persist(data,false,'')}/>}
{modal==='movement'&&viewed?<Movement key={viewId} move={viewed} {...{db,busy,B,saveDevice}}/>:modal==='ai'?null:modal==='library'?<ExercisePicker cat={cat} draft={draft} day={day} plan={plan} add={addMove}/>:modal==='swap'&&item?<SwapPicker cat={cat} plan={plan} profile={db.profile} currentName={item.name} onPick={swapCurrentMove}/>:modal==='sync'?<div className="syncPanel">
<h3>{status}</h3><p>{ready}</p>
{!privateSync?<><p>برنامه، مشخصات بدنی و تمرین‌ها در همین مرورگر ذخیره می‌شوند. این نسخه با سرور همگام نمی‌شود. پاک کردن داده‌های سایت، اطلاعات تمرین را هم حذف می‌کند.</p><button className="record" onClick={()=>{const link=document.createElement('a');const file=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));link.href=file;link.download='setyar-backup.json';link.click();setTimeout(()=>URL.revokeObjectURL(file),2000)}}>دریافت پشتیبان شخصی</button><label className="record uploadBtn"><Upload size={17}/>بازیابی از فایل پشتیبان<input type="file" accept=".json,application/json" hidden onChange={async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;A('');try{setBackupPreview(parseBackup(await file.text()))}catch(err){setBackupPreview(null);A(err.message||'خواندن فایل پشتیبان ممکن نشد.')}}}/></label>{backupPreview&&<div className="backupConfirm"><strong>فایل پشتیبان معتبر است</strong><small>{fa(backupPreview.summary.weeksCount)} هفته · {fa(backupPreview.summary.sessionsDone)} جلسهٔ ثبت‌شده · {fa(backupPreview.summary.chatsCount)} گفت‌وگو</small><p>بازیابی پشتیبان، اطلاعات فعلی این مرورگر را جایگزین می‌کند.</p><div className="flex"><button type="button" className="primary" disabled={busy} onClick={async()=>{if(await persist(backupPreview.db,true,'',true))setBackupPreview(null)}}>تأیید و جایگزینی</button><button type="button" className="record" disabled={busy} onClick={()=>setBackupPreview(null)}>انصراف</button></div></div>}</>:conflict?<><p>این موارد در دو دستگاه تغییر کرده‌اند. برای موارد مشترک، یک نسخه را نگه دار. سایر تغییرات با هم ترکیب می‌شوند.</p>
<strong>{conflict.problems.join('، ')}</strong>
<button className="primary" onClick={()=>{M('');refresh('local')}}>نگه‌داشتن تغییرات این دستگاه</button>
<button className="record" onClick={()=>{M('');refresh('server')}}>نگه‌داشتن تغییرات سرور</button></>:<>
<p>تغییرات ابتدا روی این دستگاه ذخیره می‌شوند. بعد از اتصال، برنامه را باز نگه دار تا پیام «همگام شد» را ببینی.</p>
<p>برای استفاده در باشگاه، برنامه را به صفحهٔ اصلی اضافه کن و یک بار از همان‌جا با اینترنت باز کن. قبل از خروج، وضعیت «آمادهٔ استفاده آفلاین» را بررسی کن.</p>
<small>تا قبل از همگام‌سازی، داده‌های مرورگر را پاک نکن. نسخهٔ محلی روی این دستگاه در دسترس می‌ماند.</small>
<button className="primary" onClick={()=>{M('');refresh()}}><RefreshCw/>همگام‌سازی اکنون</button></>}</div>:modal==='timer'?<><p className="timerReadout">{fa(time)} ثانیه</p><div className="flex">{[60,90,120,180,0].map(t=><button key={t} className="record" onClick={()=>{if(t)setRestSec(t);H(t)}}>{t?fa(t):'توقف'}</button>)}</div><label className="tick restAutoTick"><input type="checkbox" checked={autoRest} onChange={e=>setAutoRest(e.target.checked)}/>شروع خودکار تایمر بعد از ثبت هر ست اصلی (پیش‌فرض {fa(restSec)} ثانیه)</label></>:modal==='guide'?<><Movement key={item.name} pic={item.pic} move={cat.lookup(item.name)||cat.custom(item.name)} {...{db,busy,B,saveDevice}}/><button className="primary" disabled={busy} onClick={()=>M('log')}>ثبت ست‌ها</button></>:modal==='log'&&item?(()=>{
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
<SessionEditor {...{draft,session,plan,days,Field,fa,busy,commit,activeRow,expand,repeatEdit,setRepeatEdit,msg}}
 update={F} canRepeat={week>=start()} error={A}
 library={i=>{replaceAt(i);A('');M('library')}}/></>}
{msg&&modal!=='edit'&&<aside>{msg}</aside>}{warn}</section></div>}</>}