import {useState} from 'react'
import {Check,MessageSquare,RefreshCw} from 'lucide-react'
import {promptFor} from './planner'
import {locked,planAt} from './proposals'
import {targets,ceiling,titles} from './intensity'

const fa=n=>Number(n).toLocaleString('fa-IR')
const days=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه']
export const period=week=>[week,+week+6*86400000].map(t=>new Date(t).toLocaleDateString('fa-IR',{day:'numeric',month:'long'})).join(' تا ')

export function Preferences({cfg,change}){
 return <details className="planPrefs"><summary>ترجیحات برنامه‌سازی</summary>
 <label>سقف شدت هر حرکت<select value={ceiling(cfg)} onChange={e=>change('maxRpe',+e.target.value)}>{targets.map(n=><option key={n} value={n}>{fa(n)} · {titles[n]}</option>)}</select></label>
 <label>تمرین شکم<select value={cfg.absMode||'auto'} onChange={e=>change('absMode',e.target.value)}>
 <option value="auto">طبق ترجیحات من</option><option value="every">در هر جلسه</option><option value="none">بدون حرکت شکم</option></select></label>
 <label>درخواست همیشگی<textarea maxLength={500} value={cfg.notes||''} onChange={e=>change('notes',e.target.value)}/></label>
 {['body','history'].map((k,i)=><label className="tick" key={k}><input type="checkbox" checked={!!cfg[k]} onChange={e=>change(k,e.target.checked)}/>{i?'افزودن شش جلسهٔ اخیر به درخواست':'افزودن اندازه‌های بدن به درخواست'}</label>)}
 </details>
}

export default function Coach({db,week,send,busy,manualPreview,restore}){
 const [raw,setRaw]=useState('')
 const plan=planAt(db,week),cfg=db.coach||{}
 const manual=cfg.provider==='manual'
 return <div className="chatWelcome planWelcome">
  <strong>برنامهٔ سه جلسه‌ای · {period(week)}</strong>
  <div>{plan.map(s=>days[s.day]).join('، ')}</div>
  {locked(plan)?<p>تمرین این هفته شروع شده. از صفحهٔ برنامه، هفته‌ای بدون تمرین ثبت‌شده انتخاب کن.</p>:<>
   <p>{[...(db.profile?.goals||[]),db.profile?.style,db.profile?.duration,db.profile?.place].filter(Boolean).join(' · ')||'ترجیحاتت را در پروفایل تنظیم کن یا همین‌جا بنویس.'}</p>
   {manual?<><textarea dir="ltr" readOnly value={promptFor(db,plan,cfg)}/><label>پاسخ JSON<textarea dir="ltr" value={raw} onChange={e=>setRaw(e.target.value)}/></label>
    <button className="primary" disabled={!raw.trim()||busy} onClick={()=>manualPreview(raw)}>بررسی و پیش‌نمایش</button></>:<>
    <p>با ارسال پیام، سرویس فعال به اطلاعات پروفایل، برنامه و ابزارهای بررسی سوابق دسترسی دارد. برنامه فقط با تأیید تو تغییر می‌کند.</p>
    <button className="primary" disabled={busy} onClick={()=>send('برای هفتهٔ انتخاب‌شده با توجه به هدف، تجهیزات و سوابقم یک برنامهٔ سه جلسه‌ای پیشنهاد بده.')}>پیشنهاد برنامه با مربی</button>
    <small>یا درخواستت را پایین بنویس، مثلاً «هر جلسه حداکثر ۴۵ دقیقه باشه».</small>
   </>}
   {db.previousPlans?.[week]&&<button className="guide" disabled={busy} onClick={restore}><RefreshCw size={16}/>پیش‌نمایش برنامهٔ قبلی</button>}
  </>}
 </div>
}

export function Preview({previous,plan,proposal,approve,cancel,feedback,busy,manual}){
 return <section className="proposal">
  <h2>پیش‌نمایش · {period(proposal.week)}</h2>
  <small>فقط برای همین هفته · هنوز اعمال نشده</small>
  {proposal.edits&&previous.some((s,i)=>s.list.some(x=>(x.done||x.log?.length)&&!plan[i].list.some(y=>y.name===x.name&&y.done===x.done&&JSON.stringify(y.log)===JSON.stringify(x.log))))&&<p role="alert">این تغییر روی ست‌ها یا حرکات ثبت‌شده اثر دارد. قبل از تأیید سوابق را بررسی کن.</p>}
  {plan.map((s,i)=><div key={i}>
   <h3>{days[s.day]} · {s.title}</h3>
   {proposal.edits&&previous[i].list.filter(x=>!s.list.some(y=>y.name===x.name)).map(x=><small key={x.name}>حذف «{x.name}» </small>)}
   {s.list.map((x,j)=><div className="planLine" key={j}><span>{x.name}{x.done?' ✓':''}</span>
    <small>{fa(x.sets)} ست × {fa(x.reps)} تکرار{ x.rpe?' · شدت '+fa(x.rpe):''}{x.targetKg!=null?' · '+fa(x.targetKg)+' کیلو':''}</small>
    {x.log?.length>0&&<small>{x.log.map(l=>fa(l.w)+' کیلو × '+fa(l.r)).join('، ')}</small>}
   </div>)}
   {s.durationSec>0&&<small>مدت جلسه {fa(s.durationSec)} ثانیه</small>}
  </div>)}
  <button className="primary" disabled={busy} onClick={approve}><Check size={18}/>تأیید و اعمال برنامه</button>
  <div className="flex">{!manual&&<button disabled={busy} onClick={feedback}><MessageSquare size={16}/>درخواست اصلاح</button>}<button disabled={busy} onClick={cancel}>رد پیشنهاد</button></div>
 </section>
}
