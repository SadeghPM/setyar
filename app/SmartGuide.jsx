import {askGoogle} from './google'
import {useState} from 'react'
import {Sparkles} from 'lucide-react'
import {providerLabel,guideKey,guidePrompt,cleanGuide,askPuter} from './ai'

export default function SmartGuide({move,db,busy,B,saveDevice}){
 const [status,setStatus]=useState(''),[question,Q]=useState(''),[unsaved,U]=useState('')
 const key=guideKey(move),saved=db.guides?.[key],history=db.questions?.[key]||[]
 const enabled=['google','puter'].includes(db.coach?.provider)
 const google=db.coach?.provider==='google'
 async function ask(e){
  e.preventDefault()
  const q=question.trim()
  if(!enabled||!q||busy)return
  B(true);U('');setStatus('در حال دریافت پاسخ…')
  try{
   const answer=cleanGuide(await (google?askGoogle:askPuter)(guidePrompt(move,q),db.coach))
   try{
    await saveDevice({...db,questions:{...db.questions,[key]:[{q,answer},...history]}})
    Q('');setStatus('پاسخ برای این حرکت ذخیره شد.')
   }catch{U(answer);setStatus('پاسخ ذخیره نشد. فضای دستگاه را بررسی کن و صفحه را تازه کن.')}
  }catch(e){setStatus(/[آ-ی]/.test(e.message)?e.message:'دریافت پاسخ ممکن نشد. دوباره تلاش کن.')}
  finally{B(false)}
 }
 return <details className="exerciseQA">
 <summary><Sparkles size={17}/> پرسش از هوش مصنوعی{history.length>0&&' ('+history.length.toLocaleString('fa-IR')+')'}</summary>
 {enabled?<form onSubmit={ask}>
 <label>دربارهٔ این حرکت چه سؤالی داری؟
 <textarea rows={2} maxLength={400} disabled={busy} placeholder="مثلاً چطور این حرکت را در خانه انجام بدهم؟" value={question} onChange={e=>{Q(e.target.value);setStatus('')}}/></label>
 <small dir="auto">{providerLabel(db.coach,true)}</small>
 <small>فقط سؤال و نام حرکت ارسال می‌شود. پاسخ در دفتر تمرین می‌ماند.</small>
 <button type="submit" className="record" disabled={busy||!question.trim()}>ارسال سؤال</button>
 </form>:<small>برای پرسش، سرویس آنلاین را در پروفایل انتخاب کن.</small>}
 <div role="status">{status}</div>
 {unsaved&&<p>{unsaved}</p>}
 {history.map(({q,answer},i)=><div className="savedAnswer" key={i}><b>{q}</b><p>{answer}</p></div>)}
 {saved&&<div className="savedAnswer"><b>راهنمای ذخیره‌شدهٔ قبلی</b><p>{saved}</p></div>}
 </details>
}
