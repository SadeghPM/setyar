import {targets,describe,actualLabels} from './intensity'
import {useState} from 'react'
import {Search,Plus,ArrowLeftRight} from 'lucide-react'
import {groups,units,searchMoves,gearLabels,fits} from './catalog'
import {loadAdvice,plateBreakdown} from './load'
const fa=n=>Number(n).toLocaleString('fa-IR',{maximumFractionDigits:2})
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
export function SwapPicker({cat,plan,profile,currentName,onPick}){
 const currentMove=cat.lookup(currentName)
 const [query,Q]=useState(''),[group,G]=useState(currentMove?.group||''),[onlyMine,setOnlyMine]=useState(true)
 const used=new Set(plan.flatMap(s=>s.list.map(x=>cat.lookup(x.name)?.id)).filter(id=>id!=null))
 const items=searchMoves(cat.items(),query,group,'').filter(m=>!onlyMine||fits(m,profile))
 return <section className="picker">
 <label className="flex"><Search/><input placeholder="جست‌وجوی حرکت جایگزین" value={query} onChange={e=>Q(e.target.value)}/></label>
 <select aria-label="گروه عضلانی" value={group} onChange={e=>G(e.target.value)}><option value="">همهٔ عضلات</option>{Object.entries(groups).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>
 <label className="tick swapFilter"><input type="checkbox" checked={onlyMine} onChange={e=>setOnlyMine(e.target.checked)}/>فقط با وسایل در دسترس من</label>
 <small>{items.length.toLocaleString('fa-IR')} حرکت</small>
 {items.map(m=>{const inPlan=used.has(m.id);return <div key={m.id} className="pickRow"><details><summary>{m.fa}</summary><small dir="ltr">{m.en}</small><p>{m.tip||'حرکت شخصی'} · {units[m.unit]}</p></details><button type="button" className="record" disabled={inPlan} onClick={()=>onPick(m.fa)}>{inPlan?'در برنامه':<><ArrowLeftRight size={15}/>جایگزین</>}</button></div>})}
 {!items.length&&<p>حرکتی پیدا نشد. فیلتر وسایل یا گروه عضلانی را تغییر بده.</p>}
 </section>
}
export function WeightCoach({db,cat,week,day,x,prev,Field,rows,R,effort,setEffort}){
 const [trial,T]=useState(''),[rating,H]=useState('')
 const info=loadAdvice({db,cat,week,day,x,trial,effort:rating})
 const activeWeight=Number(rows.find(l=>!l.warmup&&l.w!=='')?.w??info.kg)
 const plates=info.unit==='barbell'?plateBreakdown(activeWeight):null
 return <><section className="loadBox">
 <b>{info.label}</b>
 <p>{info.reason}</p>
 {info.relative&&<small>{info.relative}</small>}
 {info.fit&&<p>{info.fit}</p>}
 {info.unit!=='body'&&<details open={!!trial}>
 <summary>تنظیم با ست آزمایشی · {units[info.unit]}</summary>
 <p>با یک وزنهٔ سبک امتحان کن. قبل از به‌هم‌خوردن فرم توقف کن. اگر درد داری ادامه نده.</p>
 <label>وزنهٔ آزمایشی (کیلوگرم)<Field value={trial} onChange={v=>{T(v);H('')}} decimal label="وزنهٔ آزمایشی"/></label>
 <select value={rating} aria-label="نتیجهٔ ست آزمایشی" onChange={e=>H(e.target.value)}><option value="">نتیجهٔ ست را انتخاب کن</option><option value="good">تکرار هدف با فرم درست و شدت تعیین‌شده</option><option value="hard">سخت‌تر از شدت هدف بود یا تکرارها کامل نشد</option></select>
 </details>}
 {plates&&<details className="plateDetails">
 <summary>صفحات هر سمت هالتر برای {fa(activeWeight)} کیلو (میله ۲۰ کیلو)</summary>
 <p>{plates.plates.length?plates.plates.map(p=>fa(p)).join(' + ')+' کیلوگرم در هر طرف':'فقط میلهٔ خالی'}{plates.remainder>0?' · باقیمانده: '+fa(plates.remainder)+' کیلو':''}</p>
 </details>}
 <div className="loadActions">
 {info.kg!==null&&rows.some(l=>l.w===''&&!l.warmup)&&<button type="button" className="guide" onClick={()=>R(rows.map(l=>l.w===''&&!l.warmup?{...l,w:String(info.kg)}:l))}>درج پیشنهاد در ست‌های خالی</button>}
 {prev?.e?.log?.length>0&&<button type="button" className="guide" onClick={()=>R(prev.e.log.map(l=>({w:String(l.w),r:l.r,...(l.warmup?{warmup:true}:{}),done:false})))}>کپی ست‌های جلسهٔ قبل</button>}
 </div>
 <small>این عدد تخمینی است. اگر این وزنه موجود نیست، رو به پایین گرد کن. قد و وزن به‌تنهایی معیار قدرت نیستند.</small>
 </section>
 <label>شدت واقعی ست آخر (اختیاری)<select value={effort} onChange={e=>setEffort(e.target.value)}><option value="">انتخاب کن</option>{actualLabels[effort]&&<option value={effort}>{actualLabels[effort]} · ثبت قدیمی</option>}{[...targets,10].map(n=><option key={n} value={'rpe'+n}>{describe(n)}</option>)}</select></label></>
}
