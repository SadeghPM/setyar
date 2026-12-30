import {useEffect,useRef,useState,useMemo} from 'react'
import {Brain,Check,History,MessageSquarePlus,Send,Square,Trash2,Wrench} from 'lucide-react'
import {askChat,providerLabel} from './ai'
import {buildChatPrompt,executeChatTool,currentWeekStart} from './chatTools'
import {uid} from './planHistory'
import {hasGoogleKey} from './google'
import Coach,{Preview,period} from './Coach'
import {planningTools,chatTools,stage,preview,planAt,planningPrompt} from './proposals'
import Markdown from './Markdown'

const starters=[
 'آخرین تمرینم چطور بود؟',
 'برنامه امروز چیه و چقدر وزنه بزنم؟',
 'آمار کلی تمرین‌هام چطوره؟',
 'با وسایل من یک حرکت جایگزین برای سینه پیشنهاد بده'
]
const toolLabels=Object.fromEntries(chatTools.map(t=>[t.name,t.labelFa]))
const fa=n=>Number(n).toLocaleString('fa-IR')

export default function Chat({db,week,day,busy,persist,openSettings,planning=false,planMode,onApplied}){
 const [activeId,setActiveId]=useState(null)
 const [showHistory,setShowHistory]=useState(false)
 const [input,setInput]=useState('')
 const [pendingUser,setPendingUser]=useState('')
 const [sending,setSending]=useState(false)
 const [progress,setProgress]=useState(null)
 const [err,setErr]=useState('')
 const inputRef=useRef(null)
 const threadRef=useRef(null)
 const abortRef=useRef(null)

 const chats=db.chats||{}
 const list=Object.values(chats).sort((a,b)=>b.updatedAt-a.updatedAt)
 const active=activeId&&chats[activeId]?chats[activeId]:null
 const messages=active?.messages||[]
 const cfg=db.coach||{}
 const manual=cfg.provider==='manual'&&planning
 const needsSetup=!manual&&(!['google','puter'].includes(cfg.provider)||(cfg.provider==='google'&&!hasGoogleKey()))
 const [local,setLocal]=useState(null)
 const proposal=local||active?.proposal
 const target=active?.planning||active?.proposal?active.week??week:week
 const {proposed,invalid}=useMemo(()=>{
  if(!proposal)return {}
  try{return {proposed:preview(db,proposal)}}catch(e){return {invalid:e.message}}
 },[db,proposal])
 function manualPreview(raw){
  try{setLocal(stage(db,target,day,Date.now(),null,{raw}).proposal);setErr('')}catch(e){setErr(e.message)}
 }
 function restore(){
  setLocal({week:target,restore:true,base:JSON.stringify(planAt(db,target),(k,v)=>k==='pic'?undefined:v)})
 }
 async function decide(accept){
  if(sending||busy)return
  try{
   let next=accept?preview(db,proposal):db
   if(active){
    const text=accept?'برنامه را تأیید کردم و اعمال شد.':'پیشنهاد را رد کردم.'
    const chat={...active,proposal:null,messages:[...messages,{role:'user',text,at:Date.now()}]}
    next={...next,chats:{...chats,[active.id]:chat}}
   }
   if((active||accept)&&!await persist(next))return setErr('ذخیره انجام نشد. دوباره تلاش کن.')
   setLocal(null);setErr('')
   if(accept)onApplied(proposal.week)
  }catch(e){setErr(e.message)}
 }

 useEffect(()=>{
  const el=threadRef.current
  if(el){
   const card=el.querySelector('.proposal')
   if(card)card.scrollIntoView({block:'start'})
   else el.scrollTop=el.scrollHeight
  }
 },[messages.length,pendingUser,sending,activeId,progress,local])

 useEffect(()=>()=>abortRef.current?.abort(),[])

 useEffect(()=>{
  const el=inputRef.current
  if(!el)return
  el.style.height='auto'
  el.style.height=Math.min(el.scrollHeight,140)+'px'
 },[input])

 function startNew(){
  setLocal(null);planMode(false);setInput('')
  setActiveId(null)
  setShowHistory(false)
  setErr('')
  setPendingUser('')
 }

 async function removeChat(id){
  if(busy||sending)return
  const next={...chats}
  delete next[id]
  if(activeId===id)startNew()
  await persist({...db,chats:next})
 }

 async function sendText(raw){
  const text=raw.trim()
  if(!text||sending||busy||needsSetup||manual||invalid)return
  const fromComposer=raw===input
  setErr('')
  setSending(true)
  setProgress({activeTool:null,doneTools:[],hasThought:false})
  setPendingUser(text)
  if(fromComposer)setInput('')
  const now=Date.now()
  const convId=active?.id||uid()
  const nextMessages=[...messages,{role:'user',text,at:now}]
  let pending=proposal
  let workingDb=proposed||db
  let failed=''
  function propose(change,t=target){
   try{
    if(pending&&pending.week!==t)throw Error('هر بار یک هفته را ویرایش کن.')
    const staged=stage(db,t,day,now,pending,change)
    workingDb=staged.next;pending=staged.proposal;failed=''
    return {pendingApproval:true,week:t}
   }catch(e){failed=e.message;return {error:failed}}
  }
  const ctrl=new AbortController()
  abortRef.current=ctrl
  try{
   const context=planning&&!cfg.body?{...workingDb,profile:{...workingDb.profile,age:null,height:null,weight:null,target:null,waist:null,fat:null}}:workingDb
   const system=buildChatPrompt({db:context,week:target,day,now,planning})+'\n'+(planning?planningPrompt(db,target,cfg,pending):'Any edit is a preview only. Never say it was saved. For a new week call get_planning_rules then propose_week; never use edit_current_plan for full regeneration. Pending edits: '+JSON.stringify(pending?.edits||[]))
   const reply=await askChat({
    system,
    messages:nextMessages,
    toolSpecs:planning?planningTools:chatTools,
    executeTool:(name,args={})=>{
     if(name==='get_planning_rules')return {rules:planningPrompt(db,target,cfg,pending)}
     if(name==='propose_week'&&pending?.edits)return {error:'Finish reviewing the current edits first.'}
     if(name==='propose_week')return propose({raw:typeof args.plan==='string'?args.plan:JSON.stringify(args.plan||args)})
     if(name==='edit_current_plan'){
      if(planning||pending?.raw)return {error:'Use propose_week instead'}
      const t=Number.isInteger(args.weekOffset)?currentWeekStart(now)+args.weekOffset*604800000:pending?.week??target
      return propose({edit:args},t)
     }
     return executeChatTool(name,args,{db:workingDb,week:pending?.week??target,day,now})
    },
    cfg,
    signal:ctrl.signal,
    onProgress:ev=>setProgress(prev=>{
     const base=prev||{activeTool:null,doneTools:[],hasThought:false}
     const hasThought=base.hasThought||Boolean(ev.hasThought)
     if(ev.phase==='tool'){
      if(ev.active)return {...base,activeTool:ev.tool,hasThought}
      return {
       ...base,
       activeTool:base.activeTool===ev.tool?null:base.activeTool,
       doneTools:base.doneTools.includes(ev.tool)?base.doneTools:[...base.doneTools,ev.tool],
       hasThought
      }
     }
     return {...base,activeTool:null,hasThought}
    })
   })
   if(ctrl.signal.aborted)return
   const rawResponse=planning&&/^(?:```(?:json)?\s*)?\{/.test(reply.text.trim())
   if(rawResponse)propose({raw:reply.text})
   if(failed)throw Error(failed)
   const finalMessages=[...nextMessages,{role:'model',text:rawResponse?'پیشنهاد آمادهٔ بررسی است.':reply.text,tools:reply.usedTools,...(reply.hasThought?{thought:true}:{}),at:Date.now()}]
   const title=active?.title||(text.length>44?text.slice(0,44)+'…':text)
   const conv={id:convId,title,planning:planning||!!pending?.raw,week:target,proposal:pending||null,createdAt:active?.createdAt||now,updatedAt:Date.now(),messages:finalMessages}
   if(!await persist({...db,chats:{...chats,[convId]:conv}}))throw Error('گفت‌وگو ذخیره نشد. دوباره تلاش کن.')
   if(ctrl.signal.aborted)return
   if(conv.planning)planMode(true)
   setActiveId(convId)
   setPendingUser('')
  }catch(e){
   setPendingUser('')
   if(fromComposer)setInput(text)
   if(ctrl.signal.aborted||e?.name==='AbortError')return
   setErr(/[آ-ی]/.test(e.message)?e.message:'ارسال پیام انجام نشد. اتصال و تنظیمات هوش مصنوعی را بررسی کن.')
  }finally{
   abortRef.current=null
   setSending(false)
   setProgress(null)
  }
 }

 const profile=db.profile||{}
 const contextTags=[...(profile.goals||[]),profile.level,profile.place,profile.style].filter(Boolean)

 return <section className="chatPage">
  <div className="chatTop">
   <div>
    <h1>{planning?'مربی هوشمند':'گفت‌وگو با مربی'}</h1>
    <small dir="auto">{providerLabel(cfg)}</small>
    {active&&<small> · {period(target)}</small>}
   </div>
   <div className="chatActions">
    <button type="button" className="record" onClick={startNew} disabled={sending}><MessageSquarePlus size={17}/>گفت‌وگوی جدید</button>
    <button type="button" className="record" aria-pressed={showHistory} onClick={()=>setShowHistory(v=>!v)} disabled={sending}><History size={17}/>تاریخچه{list.length>0&&' ('+fa(list.length)+')'}</button>
    {!planning&&<button className="record" disabled={sending} onClick={()=>{startNew();planMode(true)}}>ساخت برنامه</button>}
   </div>
  </div>

  {needsSetup&&<div className="chatNotice">
   <span>{cfg.provider==='google'?'کلید گوگل را در پروفایل وارد کن.':'برای گفت‌وگو، سرویس آنلاین را در پروفایل انتخاب کن.'}</span>
   <button className="record" onClick={openSettings}>رفتن به پروفایل</button>
  </div>}

  {showHistory?<div className="chatHistory">
   <h2>تاریخچهٔ گفت‌وگوها</h2>
   {!list.length?<p>هنوز گفت‌وگویی ذخیره نشده است. اولین پرسش خودت را بپرس.</p>:list.map(c=><div className={'chatHistoryRow'+(c.id===activeId?' current':'')} key={c.id}>
    <button type="button" className="chatHistoryOpen" onClick={()=>{setLocal(null);setInput('');planMode(!!c.planning);setActiveId(c.id);setShowHistory(false);setErr('')}}>
     <strong>{c.title}</strong>
     <small>{new Date(c.updatedAt).toLocaleString('fa-IR',{dateStyle:'medium',timeStyle:'short'})} · {fa(c.messages.length)} پیام</small>
    </button>
    <button type="button" className="chatDelete" aria-label={'حذف گفت‌وگو '+c.title} disabled={busy||sending} onClick={()=>removeChat(c.id)}><Trash2 size={17}/></button>
   </div>)}
  </div>:<>
   <div className="chatThread" ref={threadRef} role="log" aria-live="polite">
    {planning&&!messages.length&&!pendingUser&&!needsSetup&&!local&&<Coach db={db} week={target} send={sendText} busy={busy||sending} manualPreview={manualPreview} restore={restore}/>}
    {!planning&&!messages.length&&!pendingUser&&<div className="chatWelcome">
     <strong>دربارهٔ برنامه، وزنه‌ها و پیشرفتت بپرس</strong>
     <p>مربی به پروفایل{contextTags.length?' ('+contextTags.join('، ')+')':''}، برنامهٔ هفتگی، سوابق تمرین‌ها و کتابخانهٔ حرکات دسترسی دارد.</p>
     <div className="chatStarters">
      {starters.map(q=><button type="button" key={q} disabled={needsSetup||sending||busy} onClick={()=>sendText(q)}>{q}</button>)}
     </div>
    </div>}

    {messages.map((m,i)=><div className={'chatBubble '+m.role} key={i}>
     {m.role==='model'&&m.thought&&<div className="chatMetaRow"><span className="chatTools" title="همراه با تفکر مدل" aria-label="همراه با تفکر مدل"><Brain size={14}/></span></div>}
     {m.role==='model'?<Markdown text={m.text}/>:<div className="chatText">{m.text}</div>}
     {m.at&&<small className="chatTime">{new Date(m.at).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'})}</small>}
    </div>)}

    {!sending&&invalid&&<aside>{invalid}<button onClick={()=>decide(false)}>رد پیشنهاد</button></aside>}
    {!sending&&proposed&&<Preview previous={planAt(db,proposal.week)} plan={planAt(proposed,proposal.week)} proposal={proposal} busy={busy} manual={manual||!!local||needsSetup} approve={()=>decide(true)} cancel={()=>decide(false)} feedback={()=>inputRef.current?.focus()}/>}
    {pendingUser&&<div className="chatBubble user"><div className="chatText">{pendingUser}</div></div>}
    {sending&&<div className="chatBubble model loading" aria-live="polite">
     <div className="chatProgressHead"><span className="chatPulse" aria-hidden="true"/><span>{progress?.activeTool?'در حال بررسی '+(toolLabels[progress.activeTool]||progress.activeTool)+'…':progress?.doneTools?.length?'در حال نوشتن پاسخ…':'در حال فکر کردن…'}</span></div>
     {(progress?.hasThought||progress?.doneTools?.length>0||progress?.activeTool)&&<div className="chatMetaRow">
      {progress.hasThought&&<span className="chatTools" title="در حال تفکر" aria-label="تفکر"><Brain size={14}/></span>}
      {progress.doneTools.map(t=><span className="chatTools doneTool" key={t}><Check size={13}/>{toolLabels[t]||t}</span>)}
      {progress.activeTool&&<span className="chatTools activeTool"><Wrench size={13}/>{toolLabels[progress.activeTool]||progress.activeTool}</span>}
     </div>}
    </div>}
   </div>

   {err&&<aside role="status" className="chatError">{err}</aside>}

   {!manual&&!needsSetup&&!local&&<form className="chatForm" onSubmit={e=>{e.preventDefault();sendText(input)}}>
    <div className="chatComposer">
     <textarea ref={inputRef} rows={1} dir="auto" enterKeyHint="send" maxLength={1500} aria-label="پیام به مربی هوشمند" placeholder={proposal?'چه تغییری در پیشنهاد می‌خواهی؟':planning?'ترجیحات این هفته را بنویس…':'دربارهٔ تمرین‌ها بپرس…'} value={input} disabled={sending||busy||!!invalid} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendText(input)}}}/>
     {sending?<button type="button" className="record chatStop" aria-label="توقف پاسخ" title="توقف" onClick={()=>abortRef.current?.abort()}><Square size={15} fill="currentColor"/></button>:<button type="submit" className="primary chatSend" aria-label="ارسال پیام" disabled={busy||!input.trim()}><Send size={18}/></button>}
    </div>
    {input.length>1200&&<small className="chatCount">{fa(input.length)} / {fa(1500)}</small>}
   </form>}
  </>}
 </section>
}
