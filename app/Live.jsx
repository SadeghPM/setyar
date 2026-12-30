import {useEffect,useRef,useState} from 'react'
import {currentSet} from './live.mjs'
import {formatClock} from './chatTools'
import {units} from './catalog'
import {targetOf} from './intensity'

export function readLive(){
 try{return JSON.parse(localStorage.getItem('setyar.live'))}catch{return null}
}
export function remember(value){
 try{if(value)localStorage.setItem('setyar.live',JSON.stringify(value))
 else localStorage.removeItem('setyar.live')}catch{}
}

function useScreen(enabled){
 const [active,set]=useState(false)
 useEffect(()=>{
  let lock,closed=false
  async function request(){
   if(!enabled||document.hidden||!navigator.wakeLock)return
   try{
    const token=await navigator.wakeLock.request('screen')
    if(closed){await token.release();return}
    lock=token
    set(true)
    token.addEventListener('release',()=>{if(lock===token)set(false)})
   }catch{if(!closed)set(false)}
  }
  set(false)
  request()
  document.addEventListener('visibilitychange',request)
  return()=>{closed=true;document.removeEventListener('visibilitychange',request);lock?.release().catch(()=>{})}
 },[enabled])
 return active
}

export default function Live({session,week,day,idx,select,submit,elapsedSec,time,H,autoRest,setAutoRest,restSec,setRestSec,busy,error,close,manual,advice,previous,Field,fa,figure}){
 const {list,startedAt}=session,item=list[idx]
 const {work,number,pending,complete}=currentSet(item)
 const key=JSON.stringify([week,day,startedAt,idx,item.name,item.log])
 const [draft,update]=useState(readLive)
 const prior=previous[number-1]
 const values=draft?.key===key?draft:{
  key,w:String(pending?.w??work.at(-1)?.w??item.targetKg??advice.kg??prior?.w??''),
  r:pending?.r??item.reps,effort:item.effort||''}
 const {w,r,effort}=values
 const [awake,toggle]=useState(()=>{try{return localStorage.getItem('setyar.screen')!=='off'}catch{return true}})
 const active=useScreen(awake)
 const dialog=useRef(null)
 useEffect(()=>{dialog.current.showModal()},[])
 useEffect(()=>{dialog.current.scrollTop=0},[idx])
 useEffect(()=>{
  remember({...values,week,day,startedAt,idx,awake,autoRest,restSec,until:time?Date.now()+time*1000:0})
 },[key,w,r,effort,awake,autoRest,restSec,time])
 const change=patch=>update({...values,...patch})
 const next=list.find((x,i)=>i!==idx&&!x.done)
 const last=complete||(!pending?.warmup&&number>=item.sets)
 function step(label,field,value,delta,min){
  const bump=sign=>change({[field]:String(Math.min(field==='w'?9999:999,Math.max(min,(+value||0)+sign*delta)))})
  return <div><small>{label}</small><div className="steps" dir="ltr">
   <button aria-label={'کاهش '+label} onClick={()=>bump(-1)}>−</button>
   <Field value={value} decimal={field==='w'} label={label} onChange={v=>change({[field]:v})}/>
   <button aria-label={'افزایش '+label} onClick={()=>bump(1)}>+</button>
  </div></div>
 }
 return <dialog ref={dialog} aria-label="اجرای تمرین" className="live" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
 <div className="liveWrap">
 <div className="flex"><button disabled={busy} onClick={close}>بازگشت به برنامه</button><b dir="ltr">{formatClock(elapsedSec)}</b></div>
 <div className="flex"><div><small>حرکت {fa(idx+1)} از {fa(list.length)} · شدت {fa(targetOf(item))} از ۱۰</small><h2>{item.name}</h2></div>
 <div className="thumb">{figure}</div></div>
 <div className="liveMarks">{Array.from({length:+item.sets},(_,i)=><span key={i} style={{background:i<work.length?'var(--mint)':i===work.length?'var(--info)':'var(--border-strong)'}}/>)}</div>
 <div className="flex" aria-live="polite"><strong>{complete?'ست‌ها ثبت شدند':pending?.warmup?'گرم‌کردن':'ست '+fa(number)+' از '+fa(item.sets)}</strong>
 {time>0&&<button onClick={()=>H(0)}>استراحت {formatClock(time)} · رد کردن</button>}</div>
 {!complete&&<>
 <small>هدف {fa(item.reps)} تکرار · {units[advice.unit]} {prior&&' · جلسه قبل '+fa(prior.w)+' کیلو × '+fa(prior.r)}</small>
 {step('وزنه (کیلو)','w',w,2.5,0)}
 {step('تکرار','r',r,1,1)}
 </>}
 {last&&<label>شدت واقعی (اختیاری) <select value={effort} onChange={e=>change({effort:e.target.value})}><option value="">انتخاب کن</option>{[6,7,8,9,10].map(n=><option key={n} value={'rpe'+n}>{fa(n)}</option>)}</select></label>}
 <footer>
 {error&&<p role="alert">{error}</p>}
 <button className="primary" disabled={busy||(!complete&&(w===''||!Number.isFinite(+w)||+r<1))} onClick={()=>submit(w,r,effort)}>
 {busy?'ذخیره…':complete?'تکمیل حرکت':w===''?'وزنه را وارد کن':'ثبت ست'+(last?next?' و حرکت بعدی':' و پایان تمرین':'')}</button>
 <small>{next?'حرکت بعدی · '+next.name:'آخرین حرکت جلسه'}</small>
 </footer>
 <button onClick={manual} disabled={busy}>جزئیات، گرم‌کردن و ویرایش ست‌ها</button>
 <details><summary>حرکات جلسه و تنظیمات</summary>
 {list.map((x,i)=><button key={i} disabled={busy||x.done||i===idx} onClick={()=>select(i)}>{x.done?'✓ ':''}{x.name}</button>)}
 <label><input type="checkbox" checked={awake} onChange={e=>{toggle(e.target.checked);try{localStorage.setItem('setyar.screen',e.target.checked?'on':'off')}catch{}}}/> روشن نگه داشتن صفحه {awake&&(active?'· فعال':'· در دسترس نیست')}</label>
 <label><input type="checkbox" checked={autoRest} onChange={e=>setAutoRest(e.target.checked)}/> استراحت خودکار</label>
 <select aria-label="مدت استراحت" value={restSec} onChange={e=>setRestSec(+e.target.value)}>{[60,90,120,180].map(n=><option key={n} value={n}>{fa(n)} ثانیه</option>)}</select>
 </details></div></dialog>
}
