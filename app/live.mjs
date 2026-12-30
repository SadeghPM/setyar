export function currentSet(item){
 const log=item.log||[]
 const work=log.filter(row=>row.done&&!row.warmup)
 const pending=log.find(row=>!row.done)
 return {work,pending,number:work.length+1,complete:!pending&&work.length>=+item.sets}
}

export function record(session,index,w,r,effort,target,now){
 const next=structuredClone(session)
 const item=next.list[index]
 const {pending,complete}=currentSet(item)
 if(!complete){
  if(String(w).trim()===''||!Number.isFinite(+w)||+w<0||!Number.isInteger(+r)||+r<1)throw Error('invalid set')
  const row={w:String(w),r:+r,done:true}
  if(pending)Object.assign(pending,row)
  else (item.log??=[]).push(row)
 }
 if(currentSet(item).complete)Object.assign(item,{done:true,effort,loggedTarget:item.loggedTarget??target})
 next.startedAt??=now
 const remaining=next.list.findIndex(x=>!x.done)
 if(remaining<0){
  next.endedAt=now
  next.durationSec=Math.max(1,Math.round((now-next.startedAt)/1000))
 }
 return {next,cursor:item.done?remaining:index}
}
