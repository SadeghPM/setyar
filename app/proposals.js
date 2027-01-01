import {applyPlan,parsePlan,promptFor} from './planner'
import {executeChatTool,toolSpecs} from './chatTools'
import {started} from './planHistory'

export const planningTool={
 name:'propose_week',labelFa:'بررسی برنامهٔ پیشنهادی',
 description:'Preview a complete 3-session week for user approval. Pass the JSON object as a string. Correct any validation errors and retry.',
 parameters:{type:'OBJECT',properties:{plan:{type:'STRING',description:'JSON text with sessions and optional newExercises'}},required:['plan']}
}
export const planningTools=[...toolSpecs.filter(t=>t.name!=='edit_current_plan'),planningTool]
export const planAt=(db,week)=>db.weeks?.[week]||db.plan
export const locked=plan=>started(plan)||plan.some(s=>s.startedAt)
export const snapshot=plan=>JSON.stringify(plan,(k,v)=>k==='pic'?undefined:v)

export function planningPrompt(db,week,cfg,proposal){
 const prompt=promptFor(db,planAt(db,week),cfg).replace('Return JSON only with','The propose_week plan argument must be a JSON string with')
 return [
  'For weekly planning and revisions call propose_week with the entire plan, then explain briefly in Persian. Never claim it was applied. Only the user can approve it. Ask a question if essential information is missing.',
  'Use get_week_plan and other relevant read tools before planning. For impossible requests explain why instead of submitting invalid data.',
  prompt,
  proposal?'Revise this pending proposal according to user feedback: '+proposal.raw:''
 ].join('\n')
}

export function preview(db,proposal){
 const {week,raw,base,edits,day,now}=proposal
 const plan=planAt(db,week)
 if(snapshot(plan)!==base)throw Error('برنامه از زمان پیشنهاد تغییر کرده. پیشنهاد تازه بگیر.')
 if(proposal.restore){
  if(locked(plan)||!db.previousPlans?.[week])throw Error('بازگردانی این هفته ممکن نیست.')
  return applyPlan(db,week,db.previousPlans[week],'restore')
 }
 if(raw){
  if(locked(plan))throw Error('تمرین این هفته شروع شده. برای برنامهٔ جدید هفته‌ای بدون تمرین ثبت‌شده انتخاب کن.')
  const generated=parsePlan(raw,plan,db.profile,db.coach||{},db)
  return applyPlan(db,week,generated,db.coach?.provider)
 }
 let next=db
 for(const args of edits){
  const result=executeChatTool('edit_current_plan',args,{db:next,week,day,now,updateDb:data=>{next=data}})
  if(result.error)throw Error(result.error)
 }
 return next
}

export function stage(db,week,day,now,prior,change){
 const proposal={week,day,now,base:prior?.base??snapshot(planAt(db,week))}
 if(change.raw)proposal.raw=change.raw
 else{
  const {weekOffset,...args}=change.edit
  proposal.edits=[...(prior?.edits||[]),{...args,applyToTemplate:false}]
 }
 const next=preview(db,proposal)
 return {proposal,next}
}

export const chatTools=[...toolSpecs,{
 name:'get_planning_rules',labelFa:'شرایط برنامه‌سازی',
 description:'Before proposing a complete new week, get planning rules, movement IDs and user constraints, then call propose_week.',
 parameters:{type:'OBJECT',properties:{}}
},planningTool]
