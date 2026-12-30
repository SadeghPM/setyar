import {useState} from 'react'
import {ChevronDown,ChevronLeft,ChartNoAxesCombined,Check} from 'lucide-react'
import Progress from './Progress'
import HistoryView from './History'
import {actualText} from './intensity'
import {formatDurationFa} from './chatTools'
import {muscleVolume} from './analytics'

const tabs=[['overview','نمای کلی'],['logs','جلسه‌ها'],['plans','برنامه‌ها']]
const complete=s=>s.list.length>0&&s.entries.length===s.list.length

function Week({db,cat,week,history,days,fmt,date,fa,show}){
 const sessions=history.filter(s=>s.t===week)
 const total=muscleVolume(db,cat,{week}).totalSets
 const seconds=sessions.reduce((sum,s)=>sum+(s.durationSec||0),0)
 const planned=(db.weeks[week]||db.plan).length
 return <section className="weekReport">
  <div className="flex"><h2>خلاصه هفته</h2><small>{fmt(date(week))} تا {fmt(date(week,6),true)}</small></div>
  <div className="weekNumbers">
   <div><strong>{fa(sessions.filter(complete).length)} از {fa(planned)}</strong>جلسه کامل</div>
   <div><strong>{fa(total)}</strong>ست کاری</div>
   <div><strong>{seconds?fa(Math.max(1,Math.round(seconds/60))):'—'}</strong>دقیقه تمرین</div>
  </div>
  <div className="weekStrip">{days.map((day,i)=>{
   const session=sessions.find(s=>s.day===i)
   const label=day+' '+fmt(date(week,i))
   return <button key={day} disabled={!session} aria-label={label+(session?' · نمایش جلسه':'')} onClick={()=>show(session)}>
    <small>{day.slice(0,1)}</small><span>{session&&complete(session)?<Check size={17}/>:date(week,i).toLocaleDateString('fa-IR',{day:'numeric'})}</span>
   </button>
  })}</div>
 </section>
}

function Session({s,fa,fmt,openSession,trend,expanded}){
 return <details className="sessionCard" open={expanded||undefined}>
  <summary><div><strong>{s.title}</strong><small>{fmt(s.date,true)} · {fa(s.entries.length)} حرکت {s.durationSec?' · '+formatDurationFa(s.durationSec):''}</small></div>
   <span>{complete(s)?'کامل':'ناقص'}</span><ChevronDown size={17}/></summary>
  {s.entries.map((x,j)=><div className="activityMove" key={j}>
   <div className="flex"><strong>{x.name}</strong>{x.log?.length>0&&<button aria-label={'روند '+x.name} onClick={()=>trend(x.name)}><ChartNoAxesCombined size={17}/>روند</button>}</div>
   {x.log?.length>0&&<div>{x.log.map((l,i)=><span key={i}>{l.warmup?'گرم · ':''}{fa(l.w)} کیلو × {fa(l.r)}</span>)}</div>}
   <small>{[(x.loggedTarget||x.rpe)&&'شدت هدف '+fa(x.loggedTarget??x.rpe)+' از ۱۰',x.effort&&'شدت واقعی '+actualText(x.effort)].filter(Boolean).join(' · ')}</small>
  </div>)}
  <button className="record" onClick={()=>openSession(s)}>نمایش جلسه<ChevronLeft size={16}/></button>
 </details>
}

export default function Activity(props){
 const {section,setSection,history,fa,week,focus,onSelect}=props
 const [query,search]=useState('')
 const [picked,pick]=useState(section==='logs'?{t:week,j:focus}:null)
 const overview=section==='overview'
 const filtered=history.filter(s=>[s.title,...s.entries.map(x=>x.name)].some(v=>v?.includes(query.trim())))
 function change(key,session=null){
  search('');pick(session);setSection(key);window.scrollTo(0,0)
 }
 function trend(name){
  onSelect(name);change('overview')
  requestAnimationFrame(()=>document.querySelector('#movementTrend')?.scrollIntoView({block:'start'}))
 }
 const target=picked&&history.find(s=>s.t===picked.t&&s.j===picked.j)
 const rows=overview?history.slice(0,2):filtered
 if(!overview&&target&&rows.includes(target)&&!query)rows.unshift(...rows.splice(rows.indexOf(target),1))
 return <div className="activity">
  <div className="flex"><h1>پیشرفت</h1><small>{fa(history.filter(complete).length)} جلسه کامل · {fa(history.reduce((n,s)=>n+s.entries.length,0))} حرکت</small></div>
  <div className="historyTabs" role="group" aria-label="گزارش تمرین">{tabs.map(([key,label])=><button key={key} aria-pressed={section===key} onClick={()=>change(key)}>{label}</button>)}</div>
  {section==='plans'?<HistoryView {...props}/>:<>
   {overview?<><Week {...props} show={s=>change('logs',s)}/>
    <div className="flex recentHeading"><h2>آخرین جلسه‌ها</h2>{history.length>0&&<button onClick={()=>change('logs')}>همه جلسه‌ها<ChevronLeft size={16}/></button>}</div></>:
    history.length>0&&<input type="search" aria-label="جست‌وجوی جلسات" placeholder="جست‌وجوی نام حرکت یا جلسه" value={query} onChange={e=>search(e.target.value)}/>}
   {rows.length?rows.map(s=><Session {...props} key={section+s.t+'-'+s.j} s={s} trend={trend} expanded={!overview&&s===target}/>):<p>{history.length?'جلسه‌ای با این نام پیدا نشد.':'بعد از تکمیل اولین حرکت، جزئیات تمرینت اینجا نمایش داده می‌شود.'}</p>}
   {overview&&<Progress {...props}/>}
  </>}
 </div>
}
