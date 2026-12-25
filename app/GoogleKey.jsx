import {useState} from 'react'
import {hasGoogleKey,setGoogleKey} from './google'
export default function GoogleKey({reset,busy}){
 const [ready,show]=useState(hasGoogleKey)
 return <div className="googleKey">
 {ready?<button type="button" className="guide" disabled={busy} onClick={()=>{setGoogleKey('');show(false);reset()}}>حذف یا تغییر کلید گوگل</button>:
 <label>کلید Google AI Studio<input type="password" dir="ltr" autoComplete="off" disabled={busy} spellCheck={false} placeholder="API key" onChange={e=>{setGoogleKey(e.target.value);reset()}}/></label>}
 <small>کلید فقط تا بازخوانی یا بستن صفحه در حافظه می‌ماند. <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">دریافت کلید از گوگل</a></small>
 </div>
}
