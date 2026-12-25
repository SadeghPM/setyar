import {ceiling,targets,titles} from './intensity'
import {useState} from 'react'
import {Sparkles,Save,Copy} from 'lucide-react'
import {promptFor,parsePlan,applyPlan} from './planner'
async function timed(work){
 let id
 try{return await Promise.race([work,new Promise((_,reject)=>{id=setTimeout(()=>reject(Error('زمان پاسخ تمام شد. برنامه تغییری نکرد.')),90000)})])}
 finally{clearTimeout(id)}
}
let sdk
function loadSDK(){
 if(window.puter)return Promise.resolve()
 if(!sdk)sdk=new Promise((ok,fail)=>{
 const script=document.createElement('script')
 script.src='https://js.puter.com/v2/'
 script.onload=ok;script.onerror=()=>{sdk=null;fail(Error('اتصال به سرویس ممکن نشد.'))}
 document.head.appendChild(script)
 })
 return sdk
}
export default function Coach({db,week,plan,period,persist,busy,B}){
 const initial={provider:'local',notes:'',history:false,body:false,...db.coach}
 const [cfg,F]=useState(initial),[info,A]=useState(''),[raw,R]=useState(''),[allow,C]=useState(false)
 const blocked=plan.some(s=>s.list.some(x=>x.done||x.log))
 const prompt=promptFor(db,plan,cfg),cloud=cfg.provider==='puter',manual=cfg.provider==='manual'
 const change=(k,v)=>{F({...cfg,[k]:v});C(false);A('');R('')}
 async function generate(){
  B(true);A('در حال ساخت برنامه…')
  let model
  try{
   let answer=raw
   if(cloud){
    if(!allow)throw Error('اجازهٔ ارسال را تأیید کن.')
    if(!navigator.onLine)throw Error('برای استفاده از سرویس آنلاین به اینترنت متصل شو.')
    await timed(loadSDK())
    if(!window.puter.auth.isSignedIn()){
     A('برای ورود به حساب، دوباره دکمهٔ تولید را بزن و پنجرهٔ ورود را تأیید کن.')
     if(navigator.userActivation&&!navigator.userActivation.isActive)return
     await timed(window.puter.auth.signIn())
    }
    const result=await timed(window.puter.ai.chat(prompt,{model:'openai/gpt-4.1-mini'}))
    answer=result.message.content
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
 <option value="local">مدل روی دستگاه</option><option value="puter">آنلاین با Puter و GPT-4.1 mini</option><option value="manual">ورود پاسخ از چت‌بات دیگر</option></select></label>
 <label>سقف شدت هر حرکت (RPE)<select value={ceiling(cfg)} onChange={e=>change('maxRpe',Number(e.target.value))}>{targets.map(n=><option key={n} value={n}>{n.toLocaleString('fa-IR')} از ۱۰ · {titles[n]}</option>)}</select></label>
 <small>مربی برای ست آخر هر حرکت، شدت جداگانه‌ای تا این سقف انتخاب می‌کند. شدت ۸ یعنی حدود ۲ تکرار دیگر در توانت بماند.</small>
 <label>درخواست از مربی<textarea maxLength={500} placeholder="مثلاً تمرین کوتاه‌تر و تمرکز بیشتر روی پا" value={cfg.notes} onChange={e=>change('notes',e.target.value)}/></label>
 <small>مدل می‌تواند حرکت جدید اضافه کند. هر حرکت فقط یک بار در هفته می‌آید. نام حرکات شخصی، اهداف، ترجیحات و یادداشت‌های پروفایل در درخواست قرار می‌گیرند.</small>
 {['body','history'].map((k,i)=><label className="tick" key={k}><input type="checkbox" checked={cfg[k]} onChange={e=>change(k,e.target.checked)}/>{i?'استفاده از شش جلسهٔ اخیر':'استفاده از مشخصات بدنی'}</label>)}
 <details open={manual}><summary>مشاهدهٔ درخواست کامل</summary><textarea dir="ltr" readOnly value={prompt}/><button className="guide" onClick={()=>navigator.clipboard.writeText(prompt).then(()=>A('کپی شد')).catch(()=>A('متن را دستی کپی کن.'))}><Copy/>کپی درخواست</button></details>
 {manual&&<small>در قالب جدید، عدد چهارم شدت هدف است. برای پاسخ‌های قدیمی شدت ۷ یا سقف پایین‌تر انتخاب می‌شود.</small>}
 {manual&&<label>پاسخ JSON<textarea dir="ltr" value={raw} onChange={e=>R(e.target.value)}/></label>}
 {cloud?<label className="tick"><input type="checkbox" checked={allow} onChange={e=>C(e.target.checked)}/>با اجرای کد Puter و ارسال درخواست بالا به Puter و OpenAI موافقم. ورود به حساب لازم است و ممکن است هزینه داشته باشد.</label>:!manual&&<p>{typeof window!=='undefined'&&window.LanguageModel?'ممکن است بار اول نیاز به دانلود مدل باشد.':'در این مرورگر مدل محلی شناسایی نشد. روش آنلاین یا ورود پاسخ را انتخاب کن.'}</p>}
 <button className="record" onClick={()=>persist({...db,coach:cfg})}><Save/>ذخیره تنظیمات</button>
 <p>{blocked?'برای حفظ سوابق، هفته‌ای بدون تمرین ثبت‌شده انتخاب کن.':'برنامهٔ سه‌جلسه‌ای فقط برای همین هفته جایگزین و ذخیره می‌شود. قبل از تمرین آن را بررسی کن.'}</p>
 <button className="primary" disabled={blocked||(cloud&&!allow)||(manual&&!raw.trim())} onClick={generate}><Sparkles/>{manual?'بررسی و ذخیره برنامه':'تولید و ذخیره برنامه'}</button>
 {db.previousPlans?.[week]&&!blocked&&<button className="guide" onClick={()=>{const previousPlans={...db.previousPlans};delete previousPlans[week];persist({...applyPlan(db,week,db.previousPlans[week],'restore'),previousPlans})}}>بازگردانی برنامه قبلی</button>}
 </fieldset><aside role="status">{info}</aside>
 </div>
}
