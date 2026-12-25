import {targets,describe,actualLabels} from './intensity'
import {useState} from 'react'
import {Search,Plus} from 'lucide-react'
import {groups,units,searchMoves,gearLabels} from './catalog'
import {loadAdvice} from './load'
export function ExercisePicker({cat,draft,plan,day,add}){
 const [query,Q]=useState(''),[group,G]=useState(''),[gear,T]=useState('')
 const used=new Set(plan.flatMap((s,i)=>(i===day?draft:s).list.map(x=>cat.lookup(x.name)?.id)))
 const items=searchMoves(cat.items(),query,group,gear)
 return <section className="picker">
 <label className="flex"><Search/><input placeholder="جست‌وجوی فارسی یا انگلیسی" value={query} onChange={e=>Q(e.target.value)}/></label>
 <select aria-label="گروه عضلانی" value={group} onChange={e=>G(e.target.value)}><option value="">همهٔ گروه‌ها</option>{Object.entries(groups).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <select aria-label="وسیله" value={gear} onChange={e=>T(e.target.value)}><option value="">همهٔ وسایل</option>{Object.entries(gearLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <small>{items.length.toLocaleString('fa-IR')} حرکت</small>
 {items.map(m=><div key={m.id} className="pickRow"><details><summary>{m.fa}</summary><small dir="ltr">{m.en}</small><p>{m.tip||'حرکت شخصی'} · {units[m.unit]}</p></details><button className="record" onClick={()=>add(m.fa)} disabled={used.has(m.id)}>{used.has(m.id)?'در برنامه':<><Plus/>افزودن</>}</button></div>)}
 {!items.length&&<p>حرکتی پیدا نشد. از گزینهٔ «حرکت دلخواه» استفاده کن.</p>}
 </section>
}
export function WeightCoach({db,cat,week,day,x,Field,rows,R,effort,setEffort}){
 const [trial,T]=useState(''),[rating,H]=useState('')
 const info=loadAdvice({db,cat,week,day,x,trial,effort:rating})
 return <><section className="loadBox">
 <b>{info.label}</b>
 <p>{info.reason}</p>
 {info.relative&&<small>{info.relative}</small>}
 {info.fit&&<p>{info.fit}</p>}
 {info.unit!=='body'&&<details open={info.kg===null||!!trial}>
 <summary>تنظیم با ست آزمایشی · {units[info.unit]}</summary>
 <p>با یک وزنهٔ سبک امتحان کن. قبل از به‌هم‌خوردن فرم توقف کن. اگر درد داری ادامه نده.</p>
 <label>وزنهٔ آزمایشی (کیلوگرم)<Field value={trial} onChange={v=>{T(v);H('')}} decimal label="وزنهٔ آزمایشی"/></label>
 <select value={rating} aria-label="نتیجهٔ ست آزمایشی" onChange={e=>H(e.target.value)}><option value="">نتیجهٔ ست را انتخاب کن</option><option value="good">تکرار هدف با فرم درست و شدت تعیین‌شده</option><option value="hard">سخت‌تر از شدت هدف بود یا تکرارها کامل نشد</option></select>
 </details>}
 {info.kg!==null&&rows.some(l=>l.w==='')&&<button className="guide" onClick={()=>R(rows.map(l=>l.w===''?{...l,w:String(info.kg)}:l))}>درج پیشنهاد در ست‌های خالی</button>}
 <small>این عدد تخمینی است. اگر این وزنه موجود نیست، رو به پایین گرد کن. قد و وزن به‌تنهایی معیار قدرت نیستند.</small>
 </section>
 <label>شدت واقعی ست آخر (اختیاری)<select value={effort} onChange={e=>setEffort(e.target.value)}><option value="">انتخاب کن</option>{actualLabels[effort]&&<option value={effort}>{actualLabels[effort]} · ثبت قدیمی</option>}{[...targets,10].map(n=><option key={n} value={'rpe'+n}>{describe(n)}</option>)}</select></label></>
}
