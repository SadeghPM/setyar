import {targetOf,actualOf} from './intensity'
import {units} from './catalog'
const fa=n=>Number(n).toLocaleString('fa-IR',{maximumFractionDigits:2})
const down=n=>Math.floor(n*100)/100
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
 const weights=last.e.log.map(l=>+l.w)
 if(weights.some(w=>!Number.isFinite(w)||w<=0))return format(null,'رکورد قبلی شامل وزنهٔ صفر است. با یک ست آزمایشی شروع کن.')
 const base=Math.min(...weights)
 const target=targetOf(x)
 const above=actualOf(last.e.effort)>target
 const easy=({e})=>(actualOf(e.effort)?actualOf(e.effort)<target:e.effort==='easy')&&e.log.length>=+x.sets&&e.log.every(l=>+l.r>=+x.reps&&+l.w>=base)
 let proposed=base,why='کمترین وزنهٔ جلسهٔ قبل برای همین حرکت را مبنا قرار دادیم.'
 if(above||last.e.effort==='hard'||last.e.log.some(l=>+l.r<+x.reps)||last.e.log.length<+x.sets){
  proposed=down(base*.95)
  why=above?'شدت جلسهٔ قبل از هدف فعلی بیشتر بود. پیشنهاد حدود ۵٪ سبک‌تر است.':'ست‌های قبلی سخت بودند یا تعداد ست و تکرار به هدف فعلی نرسید. پیشنهاد حدود ۵٪ سبک‌تر است.'
 }else if(target>6&&profile.level==='پیشرفته'&&previous.length>=2&&when-previous[1].date<=42*86400000&&previous.slice(0,2).every(easy)){
  proposed=down(base*1.025)
  why='در دو جلسهٔ اخیر همهٔ ست‌ها را راحت تمام کردی. اگر فرم ثابت می‌ماند، حداکثر ۲٫۵٪ بیشتر را امتحان کن.'
 }
 return format(proposed||null,'جلسهٔ قبل: '+fa(base)+' کیلو · '+new Date(last.date).toLocaleDateString('fa-IR')+' — '+why)
}
