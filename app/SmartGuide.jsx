import {useState} from 'react'
import {Sparkles} from 'lucide-react'
import {modelFor,guideKey,guidePrompt,cleanGuide,askPuter} from './ai'

export default function SmartGuide({move,db,busy,B,saveDevice}){
 const [status,setStatus]=useState('')
 const key=guideKey(move),saved=db.guides?.[key]
 const [,label]=modelFor(db.coach)
 async function generate(){
  B(true)
  setStatus('در حال دریافت راهنما…')
  try{
   const text=cleanGuide(await askPuter(guidePrompt(move),db.coach))
   try{
    await saveDevice({...db,guides:{...db.guides,[key]:text}})
    setStatus('')
   }catch{setStatus('ذخیره نشد. فضای دستگاه را بررسی کن و صفحه را تازه کن.')}
  }catch(e){setStatus(/[آ-ی]/.test(e.message)?e.message:'ورود به Puter انجام نشد. دوباره تلاش کن.')}
  finally{B(false)}
 }
 return <div className="smartGuide">
 <strong><Sparkles size={17}/> راهنمای هوشمند</strong>
 {saved?<><p>{saved}</p><small>ذخیره شده · قابل مشاهده بدون اینترنت</small></>:<>
 <small>با انتخاب این دکمه، کد Puter اجرا می‌شود و فقط نام حرکت برای تهیهٔ راهنمای فارسی به سرویس و ارائه‌دهندهٔ مدل فرستاده می‌شود.</small>
 <small dir="auto">{label}</small>
 <button className="record" disabled={busy} onClick={generate}>دریافت و ذخیرهٔ راهنما</button></>}
 <div role="status">{status}</div>
 </div>
}
