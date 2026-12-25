import {useState} from 'react'
import {hasGoogleKey,setGoogleKey,rememberGoogleKey,remembersGoogleKey} from './google'
export default function GoogleKey({reset,busy}){
 const [ready,show]=useState(hasGoogleKey)
 const [available,setAvailable]=useState(hasGoogleKey)
 const [remembered,mark]=useState(remembersGoogleKey)
 const [error,warn]=useState('')
 function toggle(enabled){
  try{
   rememberGoogleKey(enabled)
   mark(enabled);show(true);warn('')
  }catch{warn(enabled?'ذخیره در مرورگر ممکن نشد. کلید فقط تا بازخوانی صفحه فعال است.':'حذف کلید از مرورگر ممکن نشد. تنظیمات ذخیره‌سازی مرورگر را بررسی کن.')}
 }
 function forget(){
  try{
   setGoogleKey('')
   show(false);setAvailable(false);mark(false);warn('');reset()
  }catch{warn('حذف کلید ممکن نشد. تنظیمات ذخیره‌سازی مرورگر را بررسی کن.')}
 }
 return <div className="googleKey">
 {ready?<div><b>کلید گوگل · ••••••••</b> <button type="button" className="guide" disabled={busy} onClick={forget}>حذف یا تغییر کلید</button></div>:
 <label>کلید Google AI Studio<input type="password" dir="ltr" autoComplete="off" disabled={busy} spellCheck={false} placeholder="API key" onChange={e=>{setGoogleKey(e.target.value);setAvailable(!!e.target.value.trim());reset()}}/></label>}
 <label className="rememberKey"><input type="checkbox" disabled={busy||!available} checked={remembered} onChange={e=>toggle(e.target.checked)}/>ذخیره کلید در این دستگاه</label>
 <small role="status">{remembered?'کلید در این مرورگر ذخیره شد. با برداشتن تیک، نسخهٔ ذخیره‌شده حذف می‌شود.':'کلید فقط تا بازخوانی صفحه فعال است. با زدن تیک، کلید بلافاصله در مرورگر ذخیره می‌شود.'}</small>
 <small>ذخیره بدون رمزگذاری است. فقط در دستگاه شخصی استفاده کن. <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer">دریافت کلید از گوگل</a></small>
 {error&&<aside role="alert">{error}</aside>}
 </div>
}
