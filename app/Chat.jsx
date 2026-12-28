import {useEffect,useRef,useState} from 'react'
import {Brain,Check,History,MessageSquarePlus,Send,Settings2,Square,Trash2,Wrench} from 'lucide-react'
import {askChat,providerLabel} from './ai'
import {buildChatPrompt,executeChatTool,toolSpecs} from './chatTools'
import {uid} from './planHistory'
import {hasGoogleKey} from './google'
import Markdown from './Markdown'

const starters=[
 'آخرین تمرینم چطور بود؟',
 'برنامه امروز چیه و چقدر وزنه بزنم؟',
 'آمار کلی تمرین‌هام چطوره؟',
 'با وسایل من یک حرکت جایگزین برای سینه پیشنهاد بده'
]
const toolLabels=Object.fromEntries(toolSpecs.map(t=>[t.name,t.labelFa]))
const fa=n=>Number(n).toLocaleString('fa-IR')

export default function Chat({db,week,day,busy,persist,openSettings}){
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
 const cfg=db.coach||{provider:'local'}
 const needsSetup=cfg.provider==='manual'||(cfg.provider==='google'&&!hasGoogleKey())

 useEffect(()=>{
  const el=threadRef.current
  if(el)el.scrollTop=el.scrollHeight
 },[messages.length,pendingUser,sending,activeId,progress])

 useEffect(()=>()=>abortRef.current?.abort(),[])

 useEffect(()=>{
  const el=inputRef.current
  if(!el)return
  el.style.height='auto'
  el.style.height=Math.min(el.scrollHeight,140)+'px'
 },[input])

 function startNew(){
  setActiveId(null)
  setShowHistory(false)
  setErr('')
  setPendingUser('')
 }

 async function removeChat(id){
  if(busy||sending)return
  const next={...chats}
  delete next[id]
  if(activeId===id)setActiveId(null)
  await persist({...db,chats:next})
 }

 async function sendText(raw){
  const text=raw.trim()
  if(!text||sending||busy)return
  const fromComposer=raw===input
  setErr('')
  setSending(true)
  setProgress({activeTool:null,doneTools:[],hasThought:false})
  setPendingUser(text)
  if(fromComposer)setInput('')
  const now=Date.now()
  const convId=active?.id||uid()
  const nextMessages=[...messages,{role:'user',text,at:now}]
  let workingDb=structuredClone(db)
  const ctrl=new AbortController()
  abortRef.current=ctrl
  try{
   const system=buildChatPrompt({db:workingDb,week,day,now})
   const reply=await askChat({
    system,
    messages:nextMessages,
    toolSpecs,
    executeTool:(name,args)=>executeChatTool(name,args,{db:workingDb,week,day,now,updateDb:next=>{workingDb=next}}),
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
   const finalMessages=[...nextMessages,{role:'model',text:reply.text,tools:reply.usedTools,...(reply.hasThought?{thought:true}:{}),at:Date.now()}]
   const title=active?.title||(text.length>44?text.slice(0,44)+'…':text)
   const conv={id:convId,title,createdAt:active?.createdAt||now,updatedAt:Date.now(),messages:finalMessages}
   await persist({...workingDb,chats:{...(workingDb.chats||{}),[convId]:conv}})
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
    <h1>گفت‌وگو با مربی</h1>
    <small dir="auto">{providerLabel(cfg)}</small>
   </div>
   <div className="chatActions">
    <button type="button" className="record" onClick={startNew} disabled={sending}><MessageSquarePlus size={17}/>گفت‌وگوی جدید</button>
    <button type="button" className="record" aria-pressed={showHistory} onClick={()=>setShowHistory(v=>!v)}><History size={17}/>تاریخچه{list.length>0&&' ('+fa(list.length)+')'}</button>
    <button type="button" className="record" aria-label="تنظیمات هوش مصنوعی" onClick={openSettings}><Settings2 size={17}/></button>
   </div>
  </div>

  {needsSetup&&<div className="chatNotice">
   <span>{cfg.provider==='manual'?'برای گفت‌وگوی زنده، یک سرویس آنلاین یا مدل روی دستگاه را انتخاب کن.':'کلید Google AI Studio را برای شروع گفت‌وگو وارد کن.'}</span>
   <button type="button" className="primary" onClick={openSettings}>تنظیمات هوش مصنوعی</button>
  </div>}

  {showHistory?<div className="chatHistory">
   <h2>تاریخچهٔ گفت‌وگوها</h2>
   {!list.length?<p>هنوز گفت‌وگویی ذخیره نشده است. اولین پرسش خودت را بپرس.</p>:list.map(c=><div className={'chatHistoryRow'+(c.id===activeId?' current':'')} key={c.id}>
    <button type="button" className="chatHistoryOpen" onClick={()=>{setActiveId(c.id);setShowHistory(false);setErr('')}}>
     <strong>{c.title}</strong>
     <small>{new Date(c.updatedAt).toLocaleString('fa-IR',{dateStyle:'medium',timeStyle:'short'})} · {fa(c.messages.length)} پیام</small>
    </button>
    <button type="button" className="chatDelete" aria-label={'حذف گفت‌وگو '+c.title} disabled={busy||sending} onClick={()=>removeChat(c.id)}><Trash2 size={17}/></button>
   </div>)}
  </div>:<>
   <div className="chatThread" ref={threadRef} role="log" aria-live="polite">
    {!messages.length&&!pendingUser&&<div className="chatWelcome">
     <strong>دربارهٔ برنامه، وزنه‌ها و پیشرفتت بپرس</strong>
     <p>مربی به پروفایل{contextTags.length?' ('+contextTags.join('، ')+')':''}، برنامهٔ هفتگی، سوابق تمرین‌ها و کتابخانهٔ حرکات دسترسی دارد.</p>
     <div className="chatStarters">
      {starters.map(q=><button type="button" key={q} disabled={sending||busy} onClick={()=>sendText(q)}>{q}</button>)}
     </div>
    </div>}

    {messages.map((m,i)=><div className={'chatBubble '+m.role} key={i}>
     {m.role==='model'&&m.thought&&<div className="chatMetaRow"><span className="chatTools" title="همراه با تفکر مدل" aria-label="همراه با تفکر مدل"><Brain size={14}/></span></div>}
     {m.role==='model'?<Markdown text={m.text}/>:<div className="chatText">{m.text}</div>}
     {m.at&&<small className="chatTime">{new Date(m.at).toLocaleTimeString('fa-IR',{hour:'2-digit',minute:'2-digit'})}</small>}
    </div>)}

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

   <form className="chatForm" onSubmit={e=>{e.preventDefault();sendText(input)}}>
    <div className="chatComposer">
     <textarea ref={inputRef} rows={1} dir="auto" enterKeyHint="send" maxLength={1500} aria-label="پیام به مربی هوشمند" placeholder="سؤالت را دربارهٔ برنامه، وزنه یا تمرین‌ها بنویس…" value={input} disabled={sending||busy} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendText(input)}}}/>
     {sending?<button type="button" className="record chatStop" aria-label="توقف پاسخ" title="توقف" onClick={()=>abortRef.current?.abort()}><Square size={15} fill="currentColor"/></button>:<button type="submit" className="primary chatSend" aria-label="ارسال پیام" disabled={busy||!input.trim()}><Send size={18}/></button>}
    </div>
    {input.length>1200&&<small className="chatCount">{fa(input.length)} / {fa(1500)}</small>}
   </form>
  </>}
 </section>
}
