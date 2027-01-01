import rows from './exercises.json'

export const groups={chest:'سینه',triceps:'پشت بازو',back:'زیربغل',biceps:'جلو بازو',legs:'پا',shoulders:'سرشانه',abs:'شکم',other:'سایر'}
export const units={body:'وزن بدن',dumbbell:'هر دمبل',barbell:'مجموع میله و صفحات',machine:'عدد روی دستگاه',single:'وزنهٔ خارجی'}
export const muscleLabels={
 chest:'سینه',triceps:'پشت بازو',lats:'پشتی بزرگ (زیربغل)','middle back':'میان‌پشت',
 biceps:'جلو بازو',quadriceps:'چهارسر ران',hamstrings:'پشت ران',calves:'ساق پا',
 shoulders:'سرشانه',abdominals:'شکم',glutes:'باسن',abductors:'دورکننده‌های ران',
 adductors:'نزدیک‌کننده‌های ران','lower back':'پایین کمر',traps:'ذوزنقه‌ای (کول)'
}
export const builtins=rows
export const gearLabels={x:'وزن بدن',d:'دمبل',b:'هالتر',bench:'نیمکت یا سکو',rack:'رک',bar:'میله بارفیکس یا افقی',c:'سیم‌کش',m:'دستگاه',k:'کتل‌بل',band:'کش تمرین',ez:'هالتر خمیده'}
export const gearText=m=>m.gear?.split('+').map(part=>part.split('/').map(k=>gearLabels[k]).join(' یا ')).join(' + ')||units[m.unit]
export function searchMoves(items,query='',group='',gear=''){
 const exact=key(query)
 const match=m=>[m.fa,m.en,...m.aliases||[]].some(n=>key(n)===exact)
 const words=query.trim().split(/\s+/).map(key)
 return items.filter(m=>(!group||m.group===group)&&(!gear||m.gear?.split(/[+/]/).includes(gear))&&
   words.every(w=>[m.fa,m.en,...m.aliases||[]].some(n=>key(n).includes(w)))).sort((a,b)=>exact?Number(match(b))-Number(match(a)):0)
}
export function equipmentFor(p={}){
 if(p.equipment?.length)return [...new Set(['x',...p.equipment])]
 return ['خانه','فضای باز','home','outside'].includes(p.place)?['x']:Object.keys(gearLabels)
}
export function fits(m,p={}){
 const have=equipmentFor(p)
 if(!m.gear)return have.length===Object.keys(gearLabels).length||m.unit==='body'
 return m.gear.split('+').every(part=>part.split('/').some(k=>have.includes(k)))
}
export const numberText=s=>String(s??'').replace(/[۰-۹]/g,c=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/٫/g,'.')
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
