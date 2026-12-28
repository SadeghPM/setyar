import {targetOf,actualOf} from './intensity'
import {units} from './catalog'
const fa=n=>Number(n).toLocaleString('fa-IR',{maximumFractionDigits:2})
const down=n=>Math.floor(n*100)/100
const snap=n=>Math.round(n*2)/2
const workingOf=e=>(e?.log||[]).filter(l=>!l.warmup)
export function plateBreakdown(totalKg,barKg=20){
 const total=Number(totalKg),bar=Number(barKg)
 if(!Number.isFinite(total)||!Number.isFinite(bar)||total<=bar)return null
 let side=Math.round(((total-bar)/2)*100)/100
 const plates=[]
 for(const p of [25,20,15,10,5,2.5,1.25]){
  while(side+1e-6>=p){plates.push(p);side=Math.round((side-p)*100)/100}
 }
 return {barKg:bar,plates,remainder:side}
}
export function lastExerciseRecord({db,cat,week,day,x}){
 const move=cat.lookup(x?.name)
 if(!move||!db?.weeks)return null
 const when=+week+day*86400000
 let latest=null
 for(const [t,sessions] of Object.entries(db.weeks)){
  for(const s of sessions||[]){
   const date=+t+s.day*86400000
   if(date>=when)continue
   for(const e of s.list||[]){
    if(e.done&&e.log?.length&&cat.lookup(e.name)?.id===move.id){
     if(!latest||date>latest.date)latest={date,e}
    }
   }
  }
 }
 return latest
}
export function loadAdvice({db,cat,week,day,x,trial,effort}){
 const move=cat.lookup(x.name),unit=move?.unit||'single'
 const profile=db.profile||{}
 const body=Number(profile.weight),height=Number(profile.height)
 const intro=unit==='machine'&&height>0?'قد '+fa(height)+' سانتی‌متر است. صندلی و دامنه را با بدن خودت تنظیم کن. فقط رکورد همین دستگاه را مقایسه کن.':''
 const format=(kg,reason)=>({
  kg,unit,reason,fit:intro,
  label:kg===null?'تعیین وزنه با ست آزمایشی':kg===0?'وزن بدن · بدون وزنهٔ اضافه':fa(kg)+' کیلو · '+units[unit],
  relative:body>0&&kg!==null?(kg===0?'وزن بدن ثبت‌شده: '+fa(body)+' کیلو. برای وزنهٔ اضافه صفر ثبت کن.':unit!=='machine'?'نسبت وزنهٔ پیشنهادی به وزن بدن: '+fa(kg/body*100)+'٪'+(unit==='dumbbell'?' برای هر دست':''):''):''
 })
 if(trial>0&&Number.isFinite(+trial)&&effort){
  if(effort==='hard')return format(down(trial*.95)||null,'ست آزمایشی سخت بود. وزنه را سبک‌تر کن و فرم را دوباره بررسی کن.')
  return format(+trial,'در ست آزمایشی با این وزنه به تکرار هدف رسیدی. برای شروع همین مقدار را نگه دار.')
 }
 if(x.targetKg!=null&&x.targetKg!==''&&Number.isFinite(+x.targetKg)&&+x.targetKg>=0){
  return format(+x.targetKg,'وزنهٔ تعیین‌شده در برنامهٔ فعلی.')
 }
 if(unit==='body')return format(0,'بدون وزنهٔ اضافه شروع کن. اگر حرکت سخت است از نسخهٔ ساده‌تر یا کمک استفاده کن.')
 let previous=[]
 const when=+week+day*86400000
 for(const [t,sessions] of Object.entries(db.weeks)){
  for(const s of sessions){
   const date=+t+s.day*86400000
   if(date>=when)continue
   for(const e of s.list)if(e.done&&e.log?.length&&move&&cat.lookup(e.name)?.id===move.id)previous.push({date,e})
  }
 }
 previous.sort((a,b)=>b.date-a.date)
 const last=previous[0]
 if(!last||when-last.date>42*86400000)return format(null,last?'بیش از شش هفته از آخرین ثبت گذشته است. یک ست سبک را دوباره امتحان کن.':'هنوز رکوردی از این حرکت نداری. یک ست سبک را برای تکرار هدف امتحان کن.')
 const working=workingOf(last.e)
 if(!working.length)return format(null,'در جلسهٔ قبل فقط ست گرم‌کردن ثبت شده است. با یک ست آزمایشی شروع کن.')
 const weights=working.map(l=>+l.w)
 if(weights.some(w=>!Number.isFinite(w)||w<=0))return format(null,'رکورد قبلی شامل وزنهٔ صفر است. با یک ست آزمایشی شروع کن.')
 const base=Math.min(...weights)
 const target=targetOf(x)
 const above=actualOf(last.e.effort)>target
 const easy=({e})=>{
  const w=workingOf(e)
  return (actualOf(e.effort)?actualOf(e.effort)<target:e.effort==='easy')&&w.length>=+x.sets&&w.every(l=>+l.r>=+x.reps&&+l.w>=base)
 }
 const clean=({e})=>{
  const w=workingOf(e)
  return (actualOf(e.effort)?actualOf(e.effort)<=target:e.effort==='easy'||e.effort==='normal'||!e.effort)&&w.length>=+x.sets&&w.every(l=>+l.r>=+x.reps&&+l.w>=base)
 }
 const recentTwo=previous.length>=2&&when-previous[1].date<=42*86400000
 const twoEasy=recentTwo&&previous.slice(0,2).every(easy)
 const twoClean=recentTwo&&previous.slice(0,2).every(clean)
 let proposed=base,why='کمترین وزنهٔ ست‌های اصلی جلسهٔ قبل برای همین حرکت را مبنا قرار دادیم.'
 if(above||last.e.effort==='hard'||working.some(l=>+l.r<+x.reps)||working.length<+x.sets){
  proposed=base>=1?Math.min(base-.5,snap(base*.95)):down(base*.95)
  why=above?'شدت جلسهٔ قبل از هدف فعلی بیشتر بود. پیشنهاد حدود ۵٪ سبک‌تر است.':'ست‌های اصلی قبلی سخت بودند یا تعداد ست و تکرار به هدف فعلی نرسید. پیشنهاد حدود ۵٪ سبک‌تر است.'
 }else if(target>6&&(twoEasy||(profile.level==='مبتدی'&&easy(last))||(profile.level!=='پیشرفته'&&twoClean))){
  proposed=Math.max(base+.5,snap(base*1.025))
  why=twoEasy||profile.level==='مبتدی'?'ست‌های اصلی اخیر راحت‌تر از هدف تمام شدند. اگر فرم ثابت می‌ماند، کمی وزنه را افزایش بده.':'در دو جلسهٔ اخیر همهٔ ست‌های اصلی را طبق هدف کامل کردی. زمان افزایش تدریجی وزنه است.'
 }else if(target>6&&clean(last)){
  why='همهٔ ست‌های اصلی کامل شدند. اگر فرم ثابت است، ۱ تا ۲ تکرار بیشتر یا جلسهٔ بعد افزایش وزنه را امتحان کن.'
 }
 return format(proposed||null,'جلسهٔ قبل: '+fa(base)+' کیلو · '+new Date(last.date).toLocaleDateString('fa-IR')+' — '+why)
}
