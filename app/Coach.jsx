import GoogleKey from './GoogleKey'
import {askGoogle,googleModel,googleModels} from './google'
import {ceiling,targets,titles} from './intensity'
import {useState} from 'react'
import {Sparkles,Save,Copy} from 'lucide-react'
import {promptFor,parsePlan,applyPlan} from './planner'
import {models,modelFor,askPuter,timed} from './ai'
import {absEverySession} from './planner'
export default function Coach({db,week,plan,period,persist,busy,B}){
 const initial={provider:'local',notes:'',history:false,body:false,...db.coach}
 initial.model=modelFor(initial)[0]
 const [cfg,F]=useState(initial),[info,A]=useState(''),[raw,R]=useState(''),[allow,C]=useState(false)
 const blocked=plan.some(s=>s.list.some(x=>x.done||x.log))
 const prompt=promptFor(db,plan,cfg),google=cfg.provider==='google',cloud=google||cfg.provider==='puter',manual=cfg.provider==='manual'
 const change=(k,v)=>{F({...cfg,[k]:v});C(false);A('');R('')}
 async function generate(){
  B(true);A('در حال ساخت برنامه…')
  let model
  try{
   let answer=raw
   if(cloud){
    if(!allow)throw Error('اجازهٔ ارسال را تأیید کن.')
    answer=google?await askGoogle(prompt,cfg,true):await askPuter(prompt,cfg)
   }else if(!manual){
    if(!window.LanguageModel||await window.LanguageModel.availability()==='unavailable')throw Error('مدل محلی اینجا در دسترس نیست. سرویس آنلاین یا ورود پاسخ را انتخاب کن.')
    model=await timed(window.LanguageModel.create({expectedOutputs:[{type:'text',languages:['en']}]}))
    answer=await timed(model.prompt(prompt))
   }
   const next=applyPlan(db,week,parsePlan(answer,plan,db.profile,cfg,db),cfg.provider)
   A('');await persist({...next,coach:cfg},true)
  }catch(e){A(/[آ-ی]/.test(e.message)?e.message:'تولید انجام نشد. دسترسی مدل، اتصال و اعتبار حساب را بررسی کن. برنامه قبلی حفظ شد.')}
  finally{model?.destroy();B(false)}
 }
 return <div className="coach">
 <div className="summary"><strong>{period}</strong><div>{db.profile?.goals?.join('، ')||'هدف را در پروفایل تعیین کن'}</div>{[db.profile?.style,db.profile?.level,db.profile?.place,db.profile?.duration].filter(Boolean).join(' · ')}</div>
 <fieldset disabled={busy}>
 <label>روش تولید<select value={cfg.provider} onChange={e=>change('provider',e.target.value)}>
 <option value="local">مدل روی دستگاه</option><option value="google">Google AI Studio · Gemini</option><option value="puter">آنلاین با Puter</option><option value="manual">ورود پاسخ از چت‌بات دیگر</option></select></label>
 {google&&<><label>مدل گوگل<select dir="ltr" value={googleModel(cfg)} onChange={e=>change('googleModel',e.target.value)}>{googleModels.map(id=><option key={id}>{id}</option>)}</select></label>
 <GoogleKey busy={busy} reset={()=>{C(false);A('')}}/>
 <small>با ذخیرهٔ تنظیمات، راهنمای حرکات هم از همین مدل استفاده می‌کند. هزینه به حساب گوگل شما بستگی دارد.</small></>}
 {cfg.provider==='puter'&&<><label>مدل هوش مصنوعی<select value={modelFor(cfg)[0]} onChange={e=>change('model',e.target.value)}>{models.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
 <small>مدل‌های رایگان سهمیه دارند. در صورت اتمام سهمیه، مدل دیگری خودکار انتخاب نمی‌شود. برای راهنمای حرکات هم از مدل ذخیره‌شده استفاده می‌شود.</small></>}
 <label>سقف شدت هر حرکت (RPE)<select value={ceiling(cfg)} onChange={e=>change('maxRpe',Number(e.target.value))}>{targets.map(n=><option key={n} value={n}>{n.toLocaleString('fa-IR')} از ۱۰ · {titles[n]}</option>)}</select></label>
 <small>مربی برای ست آخر هر حرکت، شدت جداگانه‌ای تا این سقف انتخاب می‌کند. شدت ۸ یعنی حدود ۲ تکرار دیگر در توانت بماند.</small>
 <label>درخواست از مربی<textarea maxLength={500} placeholder="مثلاً تمرین کوتاه‌تر و تمرکز بیشتر روی پا" value={cfg.notes} onChange={e=>change('notes',e.target.value)}/></label>
 <label>تمرین شکم<select value={cfg.absMode||'auto'} onChange={e=>change('absMode',e.target.value)}>
 <option value="auto">از روی ترجیحات و درخواست من</option><option value="every">در هر سه جلسه الزامی باشد</option><option value="none">حرکت شکم در برنامه نباشد</option></select></label>
 <small>{absEverySession(db.profile,cfg)?'هر جلسه باید یک حرکت شکم متفاوت داشته باشد. برنامهٔ ناقص ذخیره نمی‌شود.':cfg.absMode==='none'?'هیچ حرکت مستقیمی برای شکم پذیرفته نمی‌شود.':'تمرین شکم در هر جلسه الزامی نیست.'}</small>
 <small>مدل می‌تواند حرکت جدید اضافه کند. هر حرکت فقط یک بار در هفته می‌آید. نام حرکات شخصی، اهداف، ترجیحات و یادداشت‌های پروفایل در درخواست قرار می‌گیرند.</small>
 {['body','history'].map((k,i)=><label className="tick" key={k}><input type="checkbox" checked={cfg[k]} onChange={e=>change(k,e.target.checked)}/>{i?'استفاده از شش جلسهٔ اخیر':'استفاده از مشخصات بدنی'}</label>)}
 <details open={manual}><summary>مشاهدهٔ درخواست کامل</summary><textarea dir="ltr" readOnly value={prompt}/><button className="guide" onClick={()=>navigator.clipboard.writeText(prompt).then(()=>A('کپی شد')).catch(()=>A('متن را دستی کپی کن.'))}><Copy/>کپی درخواست</button></details>
 {manual&&<small>در قالب جدید، عدد چهارم شدت هدف است. برای پاسخ‌های قدیمی شدت ۷ یا سقف پایین‌تر انتخاب می‌شود.</small>}
 {manual&&<label>پاسخ JSON<textarea dir="ltr" value={raw} onChange={e=>R(e.target.value)}/></label>}
 {cloud?<label className="tick"><input type="checkbox" checked={allow} onChange={e=>C(e.target.checked)}/>{google?'با ارسال درخواست بالا به گوگل موافقم.':'با اجرای کد Puter و ارسال درخواست بالا به Puter و ارائه‌دهندهٔ مدل انتخابی موافقم. ورود به حساب لازم است و ممکن است هزینه داشته باشد.'}</label>:!manual&&<p>{typeof window!=='undefined'&&window.LanguageModel?'ممکن است بار اول نیاز به دانلود مدل باشد.':'در این مرورگر مدل محلی شناسایی نشد. روش آنلاین یا ورود پاسخ را انتخاب کن.'}</p>}
 <button className="record" onClick={()=>persist({...db,coach:cfg})}><Save/>ذخیره تنظیمات</button>
 <p>{blocked?'برای حفظ سوابق، هفته‌ای بدون تمرین ثبت‌شده انتخاب کن.':'برنامهٔ سه‌جلسه‌ای فقط برای همین هفته جایگزین و ذخیره می‌شود. قبل از تمرین آن را بررسی کن.'}</p>
 <button className="primary" disabled={blocked||(cloud&&!allow)||(manual&&!raw.trim())} onClick={generate}><Sparkles/>{manual?'بررسی و ذخیره برنامه':'تولید و ذخیره برنامه'}</button>
 {db.previousPlans?.[week]&&!blocked&&<button className="guide" onClick={()=>{const previousPlans={...db.previousPlans};delete previousPlans[week];persist({...applyPlan(db,week,db.previousPlans[week],'restore'),previousPlans})}}>بازگردانی برنامه قبلی</button>}
 </fieldset><aside role="status">{info}</aside>
 </div>
}
