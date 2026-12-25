import GoogleKey from './GoogleKey'
import {askGoogle,googleModel} from './google'
import {useState} from 'react'
import {Sparkles} from 'lucide-react'
import {modelFor,guideKey,guidePrompt,cleanGuide,askPuter} from './ai'

export default function SmartGuide({move,db,busy,B,saveDevice}){
 const [status,setStatus]=useState(''),[question,Q]=useState(''),[unsaved,U]=useState('')
 const key=guideKey(move),saved=db.guides?.[key],history=db.questions?.[key]||[]
 const google=db.coach?.provider==='google'
 const label=google?googleModel(db.coach):modelFor(db.coach)[1]
 async function ask(e){
  e.preventDefault()
  const q=question.trim()
  if(!q||busy)return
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
 <form onSubmit={ask}>
 <label>دربارهٔ این حرکت چه سؤالی داری؟
 <textarea rows={2} maxLength={400} disabled={busy} placeholder="مثلاً چطور این حرکت را در خانه انجام بدهم؟" value={question} onChange={e=>{Q(e.target.value);setStatus('')}}/></label>
 {google&&<GoogleKey busy={busy} reset={()=>setStatus('')}/>}
 <small>با ارسال، سؤال و نام حرکت به {google?'گوگل':'Puter و ارائه‌دهندهٔ مدل'} فرستاده می‌شود. سؤال و پاسخ در دفتر تمرین ذخیره می‌شوند.</small>
 <small dir="auto">{label}</small>
 <button type="submit" className="record" disabled={busy||!question.trim()}>ارسال سؤال</button>
 </form>
 <div role="status">{status}</div>
 {unsaved&&<p>{unsaved}</p>}
 {history.map(({q,answer},i)=><div className="savedAnswer" key={i}><b>{q}</b><p>{answer}</p></div>)}
 {saved&&<div className="savedAnswer"><b>راهنمای ذخیره‌شدهٔ قبلی</b><p>{saved}</p></div>}
 </details>
}
