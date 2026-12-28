export function uid(){
 if(typeof crypto!=='undefined'){
  if(typeof crypto.randomUUID==='function')return crypto.randomUUID()
  if(typeof crypto.getRandomValues==='function'){
   const b=crypto.getRandomValues(new Uint8Array(16))
   b[6]=(b[6]&15)|64
   b[8]=(b[8]&63)|128
   const h=[...b].map(x=>x.toString(16).padStart(2,'0')).join('')
   return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)
  }
 }
 return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10)
}
export const cleanPlan=plan=>plan.map(({startedAt,endedAt,durationSec,...s})=>({...s,list:s.list.map(({done,log,effort,loggedTarget,...exercise})=>exercise)}))
export const started=plan=>plan.some(s=>s.list.some(x=>x.done||x.log)||Boolean(s.durationSec))
export function allPlans(db){
 const out={...db.planHistory}
 const known=new Set(Object.values(out).map(r=>r.week))
 for(const [type,source] of [['previous',db.previousPlans],['saved',db.weeks]]){
  for(const [key,plan] of Object.entries(source||{})){
   if(!known.has(+key)&&!db.hiddenPlanWeeks?.[key])out[type+key]={week:+key,at:0,type,plan:cleanPlan(plan)}
  }
 }
 return out
}
export function removePlan(db,id){
 const all=allPlans(db)
 const target=all[id]
 if(!target)return db
 const planHistory={...db.planHistory}
 delete planHistory[id]
 const previousPlans={...db.previousPlans}
 if(id==='previous'+target.week)delete previousPlans[target.week]
 const hasMore=Object.values(planHistory).some(r=>r.week===target.week)
 const hiddenPlanWeeks={...db.hiddenPlanWeeks}
 if(!hasMore)hiddenPlanWeeks[target.week]=true
 return {...db,planHistory,previousPlans,hiddenPlanWeeks}
}
export function archive(db,week,next,type){
 const plans=allPlans(db)
 const before=cleanPlan(db.weeks[week]||db.plan)
 const after=cleanPlan(next)
 const same=JSON.stringify(before)===JSON.stringify(after)
 const entries=Object.values(plans).filter(p=>p.week===+week)
 if(!entries.length){
  plans['original'+week]={week:+week,at:0,type:'saved',plan:before}
 }
 if(!same||type!=='log'){
  const at=Date.now()
  plans[uid()]={week:+week,at,type,plan:after}
 }
 return plans
}
