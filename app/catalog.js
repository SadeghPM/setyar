import {names,tips} from './poses.jsx'

export const groups={chest:'سینه',triceps:'پشت بازو',back:'زیربغل',biceps:'جلو بازو',legs:'پا',shoulders:'سرشانه',abs:'شکم',other:'سایر'}
export const units={body:'وزن بدن',dumbbell:'هر دمبل',barbell:'مجموع میله و صفحات',machine:'عدد روی دستگاه',single:'وزنهٔ خارجی'}
const original=[
 ['barbell bench press','chest','barbell','bench press|flat barbell bench press|پرس سینه با هالتر'],
 ['incline dumbbell press','chest','dumbbell','incline dumbbell bench press|پرس بالاسینه با دمبل'],
 ['dumbbell fly','chest','dumbbell','dumbbell chest fly|فلای سینه دمبل'],
 ['cable triceps pushdown','triceps','machine','tricep pushdown|triceps pushdown'],
 ['overhead triceps extension','triceps','single','dumbbell overhead triceps extension'],
 ['lat pulldown','back','machine','cable lat pulldown|لت از جلو'],
 ['seated cable row','back','machine','cable row|قایقی'],
 ['one arm dumbbell row','back','dumbbell','single arm dumbbell row|دمبل تک خم|زیر بغل تک دمبل خم|one arm db row|dumbbell row'],
 ['dumbbell curl','biceps','dumbbell','dumbbell biceps curl'],
 ['hammer curl','biceps','dumbbell','dumbbell hammer curl'],
 ['barbell squat','legs','barbell','back squat|barbell back squat|اسکوات با هالتر'],
 ['Romanian deadlift','legs','barbell','rdl|barbell romanian deadlift|ددلیفت رومانیایی هالتر'],
 ['standing calf raise','legs','machine','ساق ایستاده'],
 ['dumbbell shoulder press','shoulders','dumbbell','dumbbell overhead press'],
 ['dumbbell lateral raise','shoulders','dumbbell','lateral raise|نشر از جانب دمبل'],
 ['abdominal crunch','abs','body','crunch|crunches|کرانچ'],
 ['reverse crunch','abs','body','reverse crunches'],
 ['dead bug','abs','body','دد باگ']
]
const more=[
 ['پرس پا دستگاه','leg press','legs','machine','کف پاها را روی صفحه نگه دار و بدون بلند شدن لگن، زانوها را خم و باز کن.','machine leg press|پرس پا'],
 ['اسکوات جام','goblet squat','legs','single','یک وزنه را نزدیک سینه نگه دار. با زانوها در راستای پنجه‌ها بنشین و بلند شو.','اسکوات گابلت|گابلت اسکوات|dumbbell goblet squat'],
 ['جلو پا دستگاه','leg extension','legs','machine','محور چرخش دستگاه را با زانو تنظیم کن و ساق‌ها را آرام بالا ببر.','machine leg extension'],
 ['پشت پا نشسته','seated leg curl','legs','machine','ران‌ها را ثابت نگه دار. پاشنه‌ها را به سمت زیر صندلی بکش.','پشت پا دستگاه نشسته'],
 ['لانج معکوس','reverse lunge','legs','body','یک قدم عقب برو، دو زانو را خم کن و با پای جلو به حالت اول برگرد.'],
 ['پل باسن','glute bridge','legs','body','به پشت بخواب، زانوها را خم کن و با فشار کف پا لگن را بالا ببر.'],
 ['هیپ تراست هالتر','barbell hip thrust','legs','barbell','بالای پشت را به نیمکت تکیه بده. لگن را بدون قوس اضافه در کمر بلند کن.','hip thrust|هیپ تراست'],
 ['اسکوات وزن بدن','bodyweight squat','legs','body','با کف پای ثابت، لگن را پایین بیاور و دوباره بلند شو.','air squat|اسکوات بدون وزنه'],
 ['شنا سوئدی','push up','chest','body','سر تا پاشنه را در یک خط نگه دار. سینه را به زمین نزدیک کن و بالا بیا.','شنا|شنای سوئدی|pushups'],
 ['پرس سینه دمبل','dumbbell bench press','chest','dumbbell','روی نیمکت صاف، دمبل‌ها را از کنار سینه رو به بالا پرس کن.','flat dumbbell press|dumbbell chest press|flat dumbbell bench press|پرس سینه با دمبل|پرس دمبل سینه|پرس سینه دمبل تخت|پرس سینه دمبل صاف'],
 ['پرس سینه دستگاه','machine chest press','chest','machine','دسته‌ها را هم‌سطح سینه تنظیم کن و پشت را روی تکیه‌گاه نگه دار.','chest press machine'],
 ['پرس بالا سینه هالتر','incline barbell bench press','chest','barbell','میله را به سمت بالای سینه پایین بیاور و در مسیر کنترل‌شده پرس کن.','incline bench press'],
 ['بارفیکس','pull up','back','body','با کف دست رو به بیرون، آرنج‌ها را پایین بکش و بدون تاب خوردن بالا برو.','pullups'],
 ['زیربغل هالتر خم','bent over barbell row','back','barbell','از لگن خم شو و با تنهٔ ثابت میله را به سمت شکم بکش.','barbell row|barbell bent over row'],
 ['زیربغل دستگاه','machine row','back','machine','با سینهٔ ثابت، دسته‌ها را به طرف پهلوها بکش و آرام برگردان.','seated machine row'],
 ['پارویی معکوس','inverted row','back','body','زیر میلهٔ ثابت، بدن را صاف نگه دار و سینه را به طرف میله بکش.','australian pull up'],
 ['جلو بازو هالتر','barbell curl','biceps','barbell','آرنج کنار تنه بماند و میله را بدون تاب دادن بالا بیاور.','barbell biceps curl'],
 ['پشت بازو دمبل خم','dumbbell triceps kickback','triceps','dumbbell','با بالاتنهٔ متمایل، بازو را ثابت نگه دار و آرنج را باز کن.'],
 ['پرس سرشانه هالتر','barbell overhead press','shoulders','barbell','با تنهٔ ثابت، میله را از مقابل شانه‌ها بالای سر ببر.','military press|overhead press|ohp'],
 ['نشر خم دمبل','rear delt fly','shoulders','dumbbell','از لگن خم شو و دمبل‌ها را با کمی خمیدگی آرنج به طرفین باز کن.','reverse dumbbell fly'],
 ['کرانچ دوچرخه','bicycle crunch','abs','body','شانه را به سمت زانوی مخالف بچرخان و سمت دیگر را تکرار کن.'],
 ['بالا آوردن زانو آویزان','hanging knee raise','abs','body','از میله آویزان شو و بدون تاب دادن بدن زانوها را بالا بیاور.'],
 ['کرانچ سیم‌کش','cable crunch','abs','machine','طناب را کنار سر نگه دار و دنده‌ها را به سمت لگن نزدیک کن.'],
 ['برد داگ','bird dog','abs','body','در حالت چهار دست و پا، دست و پای مخالف را آرام باز کن و لگن را ثابت نگه دار.','پرنده سگ']
]
export const builtins=[...original.map(([en,group,unit,aliases],i)=>[names[i],en,group,unit,tips[i],aliases]),...more].map(([fa,en,group,unit,tip,aliases],id)=>({fa,en,group,unit,tip,id,aliases:aliases?.split('|')||[]}))
export function key(text){
 return String(text??'').normalize('NFKC').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[أإآ]/g,'ا').replace(/[\u0640\u064b-\u065f]/g,'')
 .replace(/\b(db|dumbbells)\b/g,'dumbbell').replace(/\bbb\b/g,'barbell').replace(/\bwith\b/g,'').replace(/\b(presses|crunches)\b/g,m=>m.slice(0,-2)).replace(/\b(raises|rows|curls|squats|extensions|lunges|deadlifts|ups)\b/g,m=>m.slice(0,-1))
 .replace(/[^\p{L}\p{N}]+/gu,'')
}
export function catalog(db={}){
 const byId=new Map(),alias=new Map()
 function add(m,strict=false){
  const words=[m.fa,m.en,...(m.aliases||[])].map(key).filter(Boolean)
  const hits=[...new Set(words.map(k=>alias.get(k)).filter(Boolean))]
  if(strict&&hits.length>1)throw Error('نام‌های یک حرکت به چند حرکت موجود اشاره می‌کنند. نام دقیق را وارد کن.')
  const found=hits[0]||m
  if(!hits.length){
   byId.set(m.id,m)
   for(const k of words)alias.set(k,m)
  }
  return found
 }
 builtins.forEach(m=>add(m))
 for(const m of Object.values(db.moves||{}))add(m)
 function custom(name){
  return add({id:'m_'+key(name),fa:name.trim(),en:'',group:'other',unit:'single',tip:''})
 }
 for(const p of [db.plan,...Object.values(db.weeks||{}),...Object.values(db.planHistory||{}).map(x=>x.plan)]){
  for(const s of p||[])for(const x of s.list||[])if(x.name&&!alias.has(key(x.name)))custom(x.name)
 }
 function proposals(defs=[]){
  if(!Array.isArray(defs)||defs.length>21)throw Error('فهرست حرکات جدید نامعتبر است.')
  for(const m of defs){
   if(!m||typeof m.id!=='string'||!/^new[1-9]\d?$/.test(m.id)||byId.has(m.id)||
     typeof m.group!=='string'||typeof m.unit!=='string'||!Object.hasOwn(groups,m.group)||!Object.hasOwn(units,m.unit)||
     ![m.fa,m.en,m.tip].every((v,i)=>typeof v==='string'&&key(v).length>=(i===2?8:2)&&v.length<=(i===2?350:80))||
     !/[a-z]/i.test(m.en)||!/[آ-ی]/.test(m.fa))throw Error('تعریف حرکت جدید کامل نیست. نام فارسی و انگلیسی، گروه، نوع وزنه و راهنما لازم است.')
   const found=add({fa:m.fa.trim(),en:m.en.trim(),unit:m.unit,group:m.group,tip:m.tip.trim(),id:'x_'+key(m.en)},true)
   byId.set(m.id,found)
  }
 }
 return {get:id=>byId.get(id),lookup:name=>alias.get(key(name)),items:()=>[...new Set(byId.values())],custom,proposals}
}
export function normalizeSession(draft,db,day,plan){
 const cat=catalog(db),seen=new Set(),moves={...db.moves}
 const other=new Set(plan.flatMap((s,i)=>i===day?[]:s.list.map(x=>cat.lookup(x.name)?.id)))
 const prior=new Set(plan[day].list.map(x=>cat.lookup(x.name)?.id))
 const list=draft.list.map(x=>{
  if(!key(x.name))throw Error('نام حرکت را وارد کن.')
  const m=cat.lookup(x.name)||cat.custom(x.name)
  if(seen.has(m.id)||(other.has(m.id)&&!prior.has(m.id)))throw Error('حرکت تکراری در این هفته: '+m.fa)
  seen.add(m.id)
  if(typeof m.id==='string')moves[m.id]=m
  return {...x,name:m.fa}
 })
 return {session:{...draft,list},moves}
}
