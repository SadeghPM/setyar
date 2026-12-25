import {useState} from 'react'
import {Save,Settings2,ChevronLeft} from 'lucide-react'
import GoogleKey from './GoogleKey'
import {googleModel,googleModels,hasGoogleKey} from './google'
import {models,modelFor} from './ai'

export function AIShortcut({cfg,open}){
 const google=cfg?.provider==='google'
 const name=google?'Google · '+googleModel(cfg):cfg?.provider==='puter'?'Puter · '+modelFor(cfg)[1]:cfg?.provider==='manual'?'ورود دستی پاسخ':'مدل روی دستگاه'
 return <button type="button" className="aiShortcut" onClick={open}>
 <Settings2/><span><b>تنظیمات هوش مصنوعی</b><small dir="auto">{name}</small>
 {google&&!hasGoogleKey()&&<small>کلید گوگل را وارد کن</small>}</span><ChevronLeft/></button>
}

export default function AISettings({db,busy,save}){
 const [cfg,F]=useState(()=>({provider:db.coach?.provider||'local',model:modelFor(db.coach)[0],googleModel:googleModel(db.coach)}))
 const google=cfg.provider==='google'
 const change=(k,v)=>F({...cfg,[k]:v})
 return <div className="coach"><fieldset disabled={busy}>
 <label>سرویس تولید برنامه<select value={cfg.provider} onChange={e=>change('provider',e.target.value)}>
 <option value="local">مدل روی دستگاه</option><option value="google">Google AI Studio · Gemini</option><option value="puter">آنلاین با Puter</option><option value="manual">ورود پاسخ از چت‌بات دیگر</option></select></label>
 {google&&<><label>مدل گوگل<select dir="ltr" value={googleModel(cfg)} onChange={e=>change('googleModel',e.target.value)}>{googleModels.map(id=><option key={id}>{id}</option>)}</select></label>
 <GoogleKey busy={busy} reset={()=>{}}/>
 <small>با ذخیرهٔ تنظیمات، پاسخ به سؤال‌های حرکات هم از همین مدل استفاده می‌کند. هزینه به حساب گوگل شما بستگی دارد.</small></>}
 {cfg.provider==='puter'&&<><label>مدل هوش مصنوعی<select value={modelFor(cfg)[0]} onChange={e=>change('model',e.target.value)}>{models.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
 <small>مدل‌های رایگان سهمیه دارند. در صورت اتمام سهمیه، مدل دیگری خودکار انتخاب نمی‌شود. برای پاسخ به سؤال‌های حرکات هم از مدل ذخیره‌شده استفاده می‌شود.</small></>}
 {!google&&hasGoogleKey()&&<GoogleKey busy={busy} reset={()=>{}}/>}
 {['local','manual'].includes(cfg.provider)&&<p>پاسخ به سؤال‌های حرکات با Puter و مدل {modelFor(cfg)[1]} تولید می‌شود. قبل از درخواست، نام سرویس را در بخش روش اجرا می‌بینی.</p>}
 <button type="button" className="primary" onClick={()=>save({...db,coach:{...db.coach,...cfg}})}><Save/>ذخیره تنظیمات هوش مصنوعی</button>
 </fieldset></div>
}
