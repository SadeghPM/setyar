import {useState} from 'react'
import {Check,ChevronDown,ChevronLeft,Database,Dumbbell,Pencil,Ruler,Save,Target,Timer,UserRound,Utensils} from 'lucide-react'
import {Equipment} from './Library'
import {gearLabels,equipmentFor} from './catalog'

const measures=[
 ['age','سن (سال)'],['height','قد (سانتی‌متر)'],['weight','وزن (کیلوگرم)'],['target','وزن هدف (کیلوگرم)'],['waist','دور کمر (سانتی‌متر)'],['fat','چربی بدن (درصد)']
]
const genders=['مرد','زن']
const goals=['سلامت و تناسب اندام','عضله‌سازی','کاهش چربی','افزایش قدرت','افزایش استقامت','بهبود انعطاف‌پذیری']
const dietTags=['پروتئین بالا','اقتصادی','آسان و سریع','گیاه‌خواری','بدون لبنیات','بدون گلوتن']
const preferences=[
 ['level','سطح تمرین',['مبتدی','متوسط','پیشرفته']],
 ['style','سبک تمرین',['تمام بدن','تفکیک عضلات','فشار، کشش و پا','ترکیب قدرتی و هوازی']],
 ['place','محل تمرین',['باشگاه','خانه','خانه و باشگاه','فضای باز']],
 ['duration','زمان هر جلسه',['۳۰ دقیقه','۴۵ دقیقه','۶۰ دقیقه','۷۵ دقیقه','۹۰ دقیقه','بیش از ۹۰ دقیقه']]
]
function Group({icon:Icon,title,summary,active,open,children}){
 return <section className="prefGroup">
  <button type="button" className="prefTop" aria-expanded={active} onClick={open}>
   <Icon size={21}/><span><b>{title}</b><small>{summary}</small></span><ChevronDown size={18}/>
  </button>
  {active&&<div className="prefBody">{children}</div>}
 </section>
}

export default function Profile({ai,saved,draft,update,busy,submit,Field,fa,awake,toggle,restSec,setRestSec,autoRest,setAutoRest,theme='dark',setTheme,storage,status}){
 const p=draft||saved||{},g=p.goals||[]
 const [expanded,setExpanded]=useState('')
 const [message,setMessage]=useState('')
 const group=id=>({active:expanded===id,open:()=>{
  setExpanded(expanded===id?'':id)
  if(expanded!==id)requestAnimationFrame(()=>{
   const top=document.querySelector('.profile [aria-expanded=true]')
   if(top&&top.getBoundingClientRect().top<80)top.scrollIntoView({block:'start'})
  })
 }})
 function change(key,value){setMessage('');update({...p,[key]:value})}
 async function send(e){
  e.preventDefault()
  if(!draft||busy)return
  for(const [k,label] of measures){
   if(p[k]&&(!Number.isFinite(+p[k])||+p[k]<=0||(k==='fat'&&+p[k]>100))){
    setExpanded(k==='age'?'identity':'body')
    setMessage('مقدار «'+label+'» را بررسی کن.')
    requestAnimationFrame(()=>document.querySelector('.prefBody input[aria-label="'+label+'"]')?.focus())
    return
   }
  }
  if(await submit(p)){
   setMessage('پروفایل ذخیره شد')
   setExpanded('')
  }else setMessage('ذخیره انجام نشد. دوباره تلاش کن.')
 }
 const name=p.name?.trim()
 const gear=equipmentFor(p)
 const equipment=p.equipment?.length?p.equipment.map(k=>gearLabels[k]).join('، '):gear.length===1?'فقط وزن بدن':'همه وسایل'
 const choose=([key,label,options])=><label key={key}>{label}<select value={p[key]||''} onChange={e=>change(key,e.target.value)}><option value="">انتخاب کن</option>{options.map(t=><option key={t}>{t}</option>)}</select></label>
 const measure=([k,label])=><label key={k}>{label}<Field value={p[k]??''} label={label} decimal={k!=='age'} onChange={v=>change(k,v)}/></label>
 return <form className="profile" onSubmit={send}>
  <div className="identityCard">
   <button type="button" className="identity" aria-expanded={expanded==='identity'} onClick={group('identity').open}>
    <span>{name?.[0]||<UserRound/>}</span><div><h1>{name||'پروفایل من'}</h1><small>{[p.level,p.place,'۳ جلسه در هفته'].filter(Boolean).join(' · ')}</small></div><Pencil size={18}/>
   </button>
   {expanded==='identity'&&<div className="prefBody">
    <label>نام نمایشی<input placeholder="نام شما" maxLength={45} value={p.name||''} onChange={e=>change('name',e.target.value)}/></label>
    <div className="fields">{measure(measures[0])}{choose(['gender','جنسیت',genders])}</div>
   </div>}
   <button type="button" className="bodyNumbers" onClick={group('body').open} aria-label="ویرایش اندازه‌های بدن">
    {['weight','target','height'].map((key,i)=><span key={key}><small>{['وزن فعلی','وزن هدف','قد'][i]}</small><b>{+p[key]>0?fa(p[key])+(i===2?' سانتی‌متر':' کیلو'):'—'}</b></span>)}
   </button>
  </div>
  <h2>برنامه تمرین</h2>
  <Group {...group('plan')} icon={Target} title="هدف و سبک تمرین" summary={[...g,p.style,p.duration].filter(Boolean).join(' · ')||'هدف، سطح و مدت جلسه را انتخاب کن'}>
   <p>می‌توانی چند هدف را انتخاب کنی.</p>
   <div className="chips">{goals.map(goal=><button type="button" key={goal} aria-pressed={g.includes(goal)} onClick={()=>change('goals',g.includes(goal)?g.filter(t=>t!==goal):[...g,goal])}>{g.includes(goal)&&<Check/>}{goal}</button>)}</div>
   <div className="fields">{[preferences[0],preferences[3]].map(choose)}</div>
   {choose(preferences[1])}
   <label>ترجیحات دیگر<textarea maxLength={600} value={p.notes||''} placeholder="مثلاً در هر جلسه یک حرکت شکم داشته باشم." onChange={e=>change('notes',e.target.value)}/></label>
   <small>این ترجیحات هنگام ساخت برنامه بعدی استفاده می‌شوند.</small>
  </Group>
  <Group {...group('gear')} icon={Dumbbell} title="محل تمرین و تجهیزات" summary={[p.place||'انتخاب محل',equipment].filter(Boolean).join(' · ')}>
   {choose(preferences[2])}<Equipment profile={p} change={change}/>
  </Group>
  <Group {...group('body')} icon={Ruler} title="اندازه‌های بدن" summary={+p.target>0&&+p.weight>0?(+p.target===+p.weight?'به وزن هدف رسیدی':fa(Math.abs(p.weight-p.target))+' کیلو تا وزن هدف'):'وزن، قد، دور کمر و درصد چربی'}>
   <div className="fields">{[measures[2],measures[3],measures[1],measures[4],measures[5]].map(measure)}</div>
   <small>همه اندازه‌ها اختیاری‌اند.</small>
  </Group>
  <Group {...group('diet')} icon={Utensils} title="ترجیحات و محدودیت‌های غذایی" summary={[...(p.dietTags||[]),p.dietNotes?.trim()].filter(Boolean).join(' · ')||'آلرژی، سبک غذا، بودجه یا محدودیت‌ها'}>
   <p>برای شخصی‌سازی راهنمای تغذیه، گزینه‌های مناسب خودت را انتخاب کن.</p>
   <div className="chips">{dietTags.map(tag=>{const list=p.dietTags||[];return <button type="button" key={tag} aria-pressed={list.includes(tag)} onClick={()=>change('dietTags',list.includes(tag)?list.filter(t=>t!==tag):[...list,tag])}>{list.includes(tag)&&<Check/>}{tag}</button>})}</div>
   <label>محدودیت‌ها، حساسیت‌ها یا عادت غذایی<textarea maxLength={500} value={p.dietNotes||''} placeholder="مثلاً حساسیت به بادام‌زمینی، ناهار سر کار هستم، غذای ساده و سریع می‌خواهم." onChange={e=>change('dietNotes',e.target.value)}/></label>
   <small>این اطلاعات هنگام ساخت راهنمای تغذیه و گفت‌وگو با مربی استفاده می‌شوند.</small>
  </Group>
  <h2>تنظیمات</h2>
  <Group {...group('device')} icon={Timer} title="اجرای تمرین" summary={(autoRest?'استراحت '+fa(restSec)+' ثانیه‌ای':'استراحت دستی')+(awake?' · صفحه روشن':'')}>
   <label className="prefSwitch">استراحت خودکار بعد از هر ست اصلی<input type="checkbox" checked={autoRest} onChange={e=>setAutoRest(e.target.checked)}/></label>
   <div className="chips">{[60,90,120,180].map(n=><button key={n} type="button" aria-pressed={restSec===n} onClick={()=>setRestSec(n)}>{fa(n)} ثانیه</button>)}</div>
   <label className="prefSwitch">روشن ماندن صفحه حین تمرین<input type="checkbox" checked={awake} onChange={e=>toggle(e.target.checked)}/></label>
   {setTheme&&<div className="chips">{[['dark','نمای تیره'],['light','نمای روشن']].map(([k,label])=><button key={k} type="button" aria-pressed={theme===k} onClick={()=>setTheme(k)}>{label}</button>)}</div>}
   <small>این تنظیمات فوراً روی همین دستگاه ذخیره می‌شوند. روشن ماندن صفحه به پشتیبانی مرورگر بستگی دارد.</small>
  </Group>
  {ai}
  <button className="aiShortcut" type="button" onClick={storage}><Database/><span><b>ذخیره‌سازی و پشتیبان‌گیری</b><small>{status}</small></span><ChevronLeft/></button>
  {draft?<div className="profileFoot">
   {message&&<span role="alert">{message}</span>}
   <button className="primary" disabled={busy}><Save/>{busy?'در حال ذخیره…':'ذخیره تغییرات'}</button>
   <button type="button" disabled={busy} onClick={()=>{update(null);setMessage('')}}>انصراف</button>
  </div>:<span role="status">{message}</span>}
 </form>
}
