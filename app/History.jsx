import {useState} from 'react'
import {Trash2} from 'lucide-react'
import {allPlans,started} from './planHistory'
const types={saved:'برنامه هفته',previous:'نسخه قبلی',local:'مدل روی دستگاه',google:'Google AI Studio',puter:'مربی آنلاین',manual:'پاسخ واردشده',edit:'ویرایش دستی',aiEdit:'ویرایش با گفت‌وگو',restore:'بازگردانی',reuse:'استفاده مجدد'}
export default function HistoryView({db,week,days,fmt,date,fa,reuse,remove,busy,openLogs,children}){
 const [view,setView]=useState(openLogs?'logs':'plans')
 const [confirm,ask]=useState(null)
 const [confirmDelete,askDelete]=useState(null)
 const all=Object.entries(allPlans(db)).sort(([,a],[,b])=>b.week-a.week||b.at-a.at||Number(b.type==='saved')-Number(a.type==='saved'))
 const blocked=started(db.weeks[week]||db.plan)
 const period=t=>fmt(date(t))+' تا '+fmt(date(t,6),true)
 return <><h1>سوابق</h1>
 <div className="historyTabs">{[['plans','برنامه‌ها'],['logs','تمرین‌های انجام‌شده']].map(([k,title])=><button key={k} aria-pressed={view===k} onClick={()=>setView(k)}>{title}</button>)}</div>
 {view==='logs'?children:!all.length?<p>با ذخیرهٔ برنامه یا ثبت اولین حرکت، برنامهٔ آن هفته اینجا بایگانی می‌شود.</p>:all.map(([id,r])=><details className="panel version" key={id}>
 <summary><div><strong>{period(r.week)}</strong><small>{types[r.type]||'برنامه'}{r.at?' · '+new Date(r.at).toLocaleString('fa-IR',{dateStyle:'medium',timeStyle:'short'}):''} · {fa(r.plan.reduce((n,s)=>n+s.list.length,0))} حرکت</small></div></summary>
 {r.plan.map((s,i)=><div key={i}><h3>{days[s.day]} · {s.title}</h3>{s.list.map((x,j)=><div className="flex" key={j}><span>{x.name}</span><small>{fa(x.sets)} ست × {fa(x.reps)} تکرار{x.rpe&&<span className="effortHistory">شدت {fa(x.rpe)} از ۱۰</span>}</small></div>)}</div>)}
 {blocked?<p>برای استفادهٔ مجدد، در صفحهٔ برنامه یک هفته بدون تمرین ثبت‌شده انتخاب کن.</p>:confirm===id?<><p>برنامهٔ {period(week)} جایگزین شود؟ نسخهٔ قبلی در سوابق می‌ماند.</p><div className="flex"><button disabled={busy} className="record" onClick={()=>reuse(r.plan)}>تأیید جایگزینی</button><button onClick={()=>ask(null)}>انصراف</button></div></>:<button className="primary" onClick={()=>{askDelete(null);ask(id)}}>استفاده برای {period(week)}</button>}
 {confirmDelete===id?<div className="deleteConfirm"><p>این برنامه از فهرست سوابق حذف شود؟ سوابق تمرین‌های انجام‌شده حفظ می‌شوند.</p><div className="flex"><button type="button" disabled={busy} className="record dangerBtn" onClick={async()=>{await remove(id);askDelete(null)}}>تأیید حذف</button><button type="button" disabled={busy} className="guide" onClick={()=>askDelete(null)}>انصراف</button></div></div>:<button type="button" disabled={busy} className="guide deletePlanBtn" onClick={()=>{ask(null);askDelete(id)}}><Trash2 size={16}/>حذف برنامه</button>}
 </details>)}</>
}
