import {useState} from 'react'
import {CheckCircle2,ChevronDown,Droplets,Flame,MessageCircle,Pencil,RefreshCw,Sparkles,Trash2,Utensils} from 'lucide-react'
import {providerLabel} from './ai'
import {hasGoogleKey} from './google'
import {estimateTargets,foodPrompt,generateFoodGuide,parseFoodGuide} from './nutrition'

const days=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه']

export default function Food({db,plan,busy,persist,openProfile,openAI,openChat,fa}){
 const [mode,setMode]=useState('training')
 const [note,setNote]=useState('')
 const [manualRaw,setManualRaw]=useState('')
 const [showManual,setShowManual]=useState(false)
 const [controlsOpen,setControlsOpen]=useState(false)
 const [loading,setLoading]=useState(false)
 const [err,setErr]=useState('')

 const cfg=db.coach||{}
 const profile=db.profile||{}
 const est=estimateTargets(profile,plan)
 const guide=db.foodGuide||null
 const manual=cfg.provider==='manual'
 const needsSetup=!manual&&(!['google','puter'].includes(cfg.provider)||(cfg.provider==='google'&&!hasGoogleKey()))
 const trainingDays=(plan||[]).map(s=>days[s.day]).filter(Boolean).join('، ')
 const dietSummary=[...(profile.dietTags||[]),profile.dietNotes?.trim()].filter(Boolean)

 async function buildOnline(){
  if(loading||busy||needsSetup||manual)return
  setErr('');setLoading(true)
  try{
   const nextGuide=await generateFoodGuide(db,plan,note)
   const saved={...nextGuide,updatedAt:Date.now(),provider:providerLabel(cfg),note:note.trim()||undefined}
   if(await persist({...db,foodGuide:saved})){setNote('');setControlsOpen(false)}
  }catch(e){
   setErr(/[آ-ی]/.test(e.message)?e.message:'ساخت راهنمای تغذیه انجام نشد. دوباره تلاش کن.')
  }finally{
   setLoading(false)
  }
 }

 async function saveManual(){
  if(loading||busy||!manualRaw.trim())return
  setErr('')
  try{
   const parsed=parseFoodGuide(manualRaw)
   const saved={...parsed,updatedAt:Date.now(),provider:'ورود دستی',note:note.trim()||undefined}
   if(await persist({...db,foodGuide:saved})){
    setManualRaw('')
    setShowManual(false)
    setControlsOpen(false)
    setNote('')
   }
  }catch(e){
   setErr(e.message||'متن JSON معتبر نیست.')
  }
 }

 async function clearGuide(){
  if(loading||busy||!guide)return
  const next={...db}
  delete next.foodGuide
  await persist(next)
 }

 const activeCal=guide?(mode==='training'?guide.caloriesTrain:guide.caloriesRest):(mode==='training'?est.caloriesTrain:est.caloriesRest)
 const activeProtein=guide?guide.protein:est.protein
 const activeWater=guide?guide.waterLiters:est.waterLiters
 const activeMeals=guide?(mode==='training'?(guide.trainingMeals||(guide.meals||[]).map(m=>({...m,options:m.training||[]}))):(guide.restMeals||(guide.meals||[]).map(m=>({...m,options:m.rest||[]})))):[]

 const expanded=!guide||controlsOpen||loading||showManual||!!err
 const controlsBody=<div className={guide?'prefBody foodControls':'panel foodControls'}>
  <div className="flex foodControlsHead">
   <div>
    <strong>{guide?'به‌روزرسانی یا تغییر راهنما':'ساخت راهنمای تغذیه'}</strong>
    <small dir="auto">{providerLabel(cfg)}</small>
   </div>
   <button type="button" className="record" onClick={openProfile}><Pencil size={15}/>ویرایش ترجیحات غذایی</button>
  </div>

  <label>درخواست یا تغییر خاص برای راهنما (اختیاری)
   <input maxLength={250} disabled={loading||busy} value={note} placeholder="مثلاً وعدهٔ ناهار سر کار هستم، غذای اقتصادی یا بدون ماهی می‌خواهم." onChange={e=>setNote(e.target.value)}/>
  </label>

  {needsSetup&&<div className="chatNotice">
   <span>{cfg.provider==='google'?'برای ساخت راهنمای هوشمند، کلید گوگل را وارد کن.':'برای ساخت راهنما، سرویس هوش مصنوعی را تنظیم کن.'}</span>
   <button type="button" className="record" onClick={openAI}>تنظیمات هوش مصنوعی</button>
  </div>}

  {err&&<aside role="status" className="chatError">{err}</aside>}

  <div className="foodActionRow">
   {manual?<button type="button" className="primary" disabled={loading||busy} onClick={()=>setShowManual(v=>!v)}><Sparkles size={17}/>{showManual?'بستن راهنمای دستی':'دریافت پرامپت و ثبت دستی'}</button>
   :<button type="button" className="primary" disabled={loading||busy||needsSetup} onClick={buildOnline}>{guide?<RefreshCw size={17}/>:<Sparkles size={17}/>}{loading?'در حال ساخت راهنما…':guide?'به‌روزرسانی راهنما':'ساخت راهنمای تغذیه با هوش مصنوعی'}</button>}
   <button type="button" className="record" disabled={loading||busy} onClick={openChat}><MessageCircle size={17}/>پرسش در گفت‌وگو</button>
  </div>

  {manual&&showManual&&<div className="foodManual">
   <label>متن درخواست (کپی کن و به چت‌بات بده)
    <textarea dir="ltr" readOnly value={foodPrompt(db,plan,note)}/>
   </label>
   <label>پاسخ JSON دریافتی
    <textarea dir="ltr" value={manualRaw} placeholder='{"summary": ...}' onChange={e=>setManualRaw(e.target.value)}/>
   </label>
   <button type="button" className="primary" disabled={busy||!manualRaw.trim()} onClick={saveManual}>ثبت راهنمای تغذیه</button>
  </div>}
 </div>

 return <div className="foodPage">
  <section className="foodHero">
   <div className="eyebrow"><Utensils size={15}/>راهنمای تغذیه شخصی<i/>{est.goalLabel}</div>
   <p className="foodSummaryText">{guide?guide.summary:'برآورد اولیه بر اساس پروفایل و برنامهٔ تمرینی تو آماده است. برای دریافت پیشنهادهای غذایی متناسب با سفرهٔ ایرانی، راهنمای هوشمند بساز.'}</p>
   <div className="foodStats">
    <div className="foodStat">
     <span><Flame size={15}/>کالری {mode==='training'?'روز تمرین':'روز استراحت'}</span>
     <strong>{guide?'':'~'}{fa(activeCal)} <small>کیلوکالری</small></strong>
    </div>
    <div className="foodStat">
     <span><CheckCircle2 size={15}/>پروتئین روزانه</span>
     <strong>{guide?'':'~'}{fa(activeProtein)} <small>گرم</small></strong>
    </div>
    <div className="foodStat">
     <span><Droplets size={15}/>آب پیشنهادی</span>
     <strong>{fa(activeWater)} <small>لیتر</small></strong>
    </div>
   </div>
   {!est.hasWeight&&<div className="foodNotice">
    <span>وزن فعلی در پروفایل ثبت نشده است؛ اعداد بالا تقریبی هستند.</span>
    <button type="button" className="guide" onClick={openProfile}>تکمیل پروفایل</button>
   </div>}
   {dietSummary.length>0&&<div className="foodTagsLine"><span>محدودیت و ترجیحات ثبت‌شده:</span> <small>{dietSummary.join(' · ')}</small></div>}
  </section>

  {guide?<section className="prefGroup foodControlsGroup">
   <button type="button" className="prefTop" aria-expanded={expanded} onClick={()=>setControlsOpen(v=>!v)}>
    <RefreshCw size={20}/>
    <span><b>تنظیم یا به‌روزرسانی راهنما</b><small>{guide.note||'تغییر درخواست، ترجیحات غذایی یا بازسازی'}</small></span>
    <ChevronDown size={18}/>
   </button>
   {expanded&&controlsBody}
  </section>:controlsBody}

  <div className="historyTabs" role="tablist" aria-label="نوع روز">
   <button type="button" role="tab" aria-selected={mode==='training'} aria-pressed={mode==='training'} onClick={()=>setMode('training')}>روز تمرین{trainingDays?' ('+trainingDays+')':''}</button>
   <button type="button" role="tab" aria-selected={mode==='rest'} aria-pressed={mode==='rest'} onClick={()=>setMode('rest')}>روز استراحت</button>
  </div>

  {guide?<>
   {(mode==='training'?guide.trainingNote:guide.restNote)&&<p className="balanceNote">{mode==='training'?guide.trainingNote:guide.restNote}</p>}
   <div className="foodMeals">
    {activeMeals.map(m=><article className="foodMealCard" key={m.id}>
     <div className="foodMealHead">
      <strong>{m.title}</strong>
      {m.timing&&<span className="rpeLine">{m.timing}</span>}
     </div>
     <ul className="foodOptions">
      {(m.options||[]).map((opt,i)=><li key={i}>{opt}</li>)}
     </ul>
    </article>)}
   </div>
   {guide.rules?.length>0&&<section className="panel foodRules">
    <h3>اصول کلیدی تغذیه تو</h3>
    <ul>{guide.rules.map((r,i)=><li key={i}>{r}</li>)}</ul>
   </section>}
   <div className="flex foodFoot">
    <small>{guide.updatedAt?'به‌روزرسانی: '+new Date(guide.updatedAt).toLocaleDateString('fa-IR',{day:'numeric',month:'long'}):''}{guide.provider?' · '+guide.provider:''}</small>
    <button type="button" className="guide" disabled={loading||busy} onClick={clearGuide}><Trash2 size={15}/>حذف راهنما</button>
   </div>
  </>:<section className="panel foodEmpty">
   <h3>راهنمای وعده‌ها هنوز ساخته نشده</h3>
   <p>{mode==='training'?'در روزهای تمرین تمرکز روی تأمین انرژی قبل از جلسه و پروتئین و کربوهیدرات کافی برای ریکاوری است.':'در روزهای استراحت حجم پروتئین را ثابت نگه دار و کربوهیدرات را متناسب با فعالیت کمتر تنظیم کن.'}</p>
   <p>دکمهٔ بالا را بزن تا بر اساس وزن، هدف و ترجیحات غذایی تو، پیشنهادهای وعدهٔ ایرانی ساخته شود.</p>
  </section>}
 </div>
}
