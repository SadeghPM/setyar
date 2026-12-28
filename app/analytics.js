import {muscleLabels} from './catalog'

export function workingSetsOf(x){
 return (x?.log||[]).filter(l=>!l.warmup&&(x.done||l.done)).map(l=>({w:Number(l.w)||0,r:Number(l.r)||0}))
}

export function e1rm(w,r){
 if(!(w>0&&r>0))return 0
 return r===1?Math.round(w*10)/10:Math.round(w*(1+r/30)*10)/10
}

export function muscleVolume(db,cat,{week=null,weeks=null}={}){
 const allWeeks=db?.weeks||{}
 let keys
 if(week!=null){
  keys=Object.hasOwn(allWeeks,String(week))?[String(week)]:[]
 }else{
  keys=Object.keys(allWeeks).sort((a,b)=>Number(b)-Number(a))
  if(weeks>0)keys=keys.slice(0,weeks)
 }
 const byGroup={},byMuscle={}
 let totalSets=0
 for(const k of keys){
  for(const s of allWeeks[k]||[]){
   for(const x of s.list||[]){
    const hasCompletedLog=x.log?.some(l=>l.done)
    if(!x.done&&!hasCompletedLog)continue
    const sets=x.log?.length?workingSetsOf(x).length:(Number(x.sets)||0)
    if(sets<=0)continue
    totalSets+=sets
    const move=cat.lookup(x.name)
    const group=move?.group||'other'
    byGroup[group]=(byGroup[group]||0)+sets
    const targets=move?.targets?.length?move.targets:[group==='abs'?'abdominals':group==='back'?'lats':group]
    for(const t of targets){
     if(Object.hasOwn(muscleLabels,t))byMuscle[t]=(byMuscle[t]||0)+sets
    }
   }
  }
 }
 const push=(byGroup.chest||0)+(byGroup.shoulders||0)
 const pull=byGroup.back||0
 const legs=byGroup.legs||0
 const quads=byMuscle.quadriceps||0
 const hams=(byMuscle.hamstrings||0)+(byMuscle.glutes||0)
 const balanceNotes=[]
 if(totalSets>=6){
  if(push>0&&pull===0)balanceNotes.push('ست‌های فشار (سینه و سرشانه) بدون حرکت کششی پشت ثبت شده است.')
  else if(pull>0&&push>pull*1.7)balanceNotes.push('حجم حرکات فشار بیش از ۱٫۷ برابر پشت و زیربغل است.')
  else if(pull>=6&&push>0&&pull>push*1.7)balanceNotes.push('حجم حرکات پشت بیش از ۱٫۷ برابر فشار است.')
  if(quads>0&&hams===0)balanceNotes.push('برای تعادل پا، حرکت پشت ران یا باسن هم اضافه کن.')
  else if(hams>0&&quads>hams*2)balanceNotes.push('حجم چهارسر ران بیش از دو برابر پشت ران و باسن است.')
  if(legs===0&&push+pull>=8)balanceNotes.push('در این بازه ست کاری برای پا ثبت نشده است.')
  if(!balanceNotes.length&&push>0&&pull>0&&legs>0)balanceNotes.push('توزیع ست‌ها بین فشار، کشش و پا متعادل است.')
 }
 return {totalSets,byGroup,byMuscle,balanceNotes}
}

export function exerciseStats(history,selected){
 const rows=[]
 for(const s of history){
  for(const x of s.entries){
   if(x.name!==selected||!x.log?.length)continue
   const work=workingSetsOf(x)
   const sets=work.length?work:x.log.map(l=>({w:Number(l.w)||0,r:Number(l.r)||0}))
   rows.push({
    date:s.date,
    max:Math.max(...sets.map(l=>l.w)),
    e1rm:Math.max(...sets.map(l=>e1rm(l.w,l.r))),
    reps:sets.reduce((n,l)=>n+l.r,0),
    volume:Math.round(sets.reduce((n,l)=>n+l.w*l.r,0)),
    warmupOnly:!work.length
   })
  }
 }
 const valid=rows.filter(r=>!r.warmupOnly)
 const bestWeight=valid.length?Math.max(...valid.map(r=>r.max)):0
 const bestE1rm=valid.length?Math.max(...valid.map(r=>r.e1rm)):0
 const bestVolume=valid.length?Math.max(...valid.map(r=>r.volume)):0
 const latest=rows[0]
 const prev=rows.slice(1).filter(r=>!r.warmupOnly)
 const prs={
  bestWeight,
  bestE1rm,
  bestVolume,
  newWeight:Boolean(latest&&!latest.warmupOnly&&prev.length&&latest.max>Math.max(...prev.map(r=>r.max))),
  newE1rm:Boolean(latest&&!latest.warmupOnly&&prev.length&&latest.e1rm>Math.max(...prev.map(r=>r.e1rm))),
  newVolume:Boolean(latest&&!latest.warmupOnly&&prev.length&&latest.volume>Math.max(...prev.map(r=>r.volume)))
 }
 return {rows,prs}
}
