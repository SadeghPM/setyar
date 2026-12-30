import {useEffect,useRef} from 'react'
import {ArrowUp,ArrowDown,BookOpen,ChevronDown,Plus,Save,Trash2} from 'lucide-react'
import {targetOf,targets,titles,describe} from './intensity'
import {names} from './poses'

export default function SessionEditor({draft,session,plan,days,Field,fa,busy,commit,activeRow,expand,repeatEdit,setRepeatEdit,msg,update,canRepeat,error,library}){
 const current=useRef(null)
 useEffect(()=>{
  if(activeRow>=0)current.current?.scrollIntoView({block:'nearest'})
 },[activeRow])
 const {list}=draft
 function patch(values){error('');update({...draft,...values})}
 function change(i,fields){patch({list:list.map((x,j)=>j===i?{...x,...fields}:x)})}
 function move(i,to){
  const next=list.slice()
  next.splice(to,0,...next.splice(i,1))
  patch({list:next});expand(to)
 }
 async function picture(file,i){
  if(!file)return
  try{
   const image=await createImageBitmap(file)
   const canvas=document.createElement('canvas'),scale=Math.min(1,450/Math.max(image.width,image.height))
   canvas.width=image.width*scale;canvas.height=image.height*scale
   canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
   image.close()
   const pic=canvas.toDataURL('image/webp',.65)
   update(prev=>prev.list[i]===list[i]?{...prev,list:prev.list.map((x,j)=>j===i?{...x,pic}:x)}:prev)
  }catch{error('تصویر قابل خواندن نیست')}
 }
 return <>
  <div className="sessionFields">
   <label>عنوان جلسه<input value={draft.title} maxLength={60} onChange={e=>patch({title:e.target.value})}/></label>
   <label>روز تمرین<select value={draft.day} onChange={e=>patch({day:+e.target.value})}>{days.map((d,i)=><option value={i} key={i}>{d}</option>)}</select></label>
  </div>
  {draft.day!==session.day&&plan.some(s=>s.day===draft.day)&&<small>روز این جلسه با جلسهٔ {days[draft.day]} جابه‌جا می‌شود.</small>}
  <div className="flex editListTitle"><strong>حرکات جلسه</strong><small>{fa(list.length)} حرکت · {fa(list.reduce((n,x)=>n+Number(x.sets),0))} ست</small></div>
  {list.map((x,i)=>{
   const open=activeRow===i
   return <section className="moveEdit" key={i} ref={open?current:null}>
    <button className="moveTitle" aria-expanded={open} onClick={()=>expand(open?-1:i)}>
     <b>{fa(i+1)}</b><span><strong>{x.name||'حرکت دلخواه'}</strong>
     <small>{fa(x.sets)} ست × {fa(x.reps)} تکرار · شدت {fa(targetOf(x))}</small></span><ChevronDown size={18}/>
    </button>
    {open&&<div className="moveBody">
     <div className="fields">{[['sets','ست'],['reps','تکرار']].map(([key,label])=><label key={key}>{label}<Field label={label} value={x[key]} onChange={v=>change(i,{[key]:v})}/></label>)}</div>
     <label>شدت هدف ست آخر</label>
     <div className="intensityChoices">{targets.map(n=><button key={n} aria-pressed={targetOf(x)===n} onClick={()=>change(i,{rpe:n})}>{fa(n)} · {titles[n]}</button>)}</div>
     <small>{describe(targetOf(x))}</small>
     <div className="moveTools">
      <button onClick={()=>library(i)}>جایگزینی</button>
      <button disabled={!i} aria-label="انتقال به بالا" onClick={()=>move(i,i-1)}><ArrowUp size={18}/></button>
      <button disabled={i===list.length-1} aria-label="انتقال به پایین" onClick={()=>move(i,i+1)}><ArrowDown size={18}/></button>
      <button aria-label="حذف حرکت" onClick={()=>{patch({list:list.filter((_,j)=>i!==j)});expand(-1)}}><Trash2 size={18}/></button>
     </div>
     <details open={!session.list.some(y=>y.name===x.name)||undefined}>
      <summary>نام و تصویر حرکت</summary>
      <label>نام حرکت<input value={x.name} onChange={e=>change(i,{name:e.target.value,pic:null,targetKg:null,done:false,log:null,effort:null,loggedTarget:null})}/></label>
      {!names.includes(x.name)&&<label>{x.pic?'تغییر تصویر':'تصویر حرکت'}<input type="file" accept="image/*" onChange={e=>picture(e.target.files[0],i)}/></label>}
     </details>
    </div>}
   </section>
  })}
  <div className="moveAdd">
   <button onClick={()=>library(-1)}><BookOpen size={17}/>افزودن از کتابخانه</button>
   <button onClick={()=>{patch({list:[...list,{name:'',sets:3,reps:10,rpe:7}]});expand(list.length)}}><Plus size={17}/>حرکت دلخواه</button>
  </div>
  <div className="logFooter">
   {msg&&<aside role="alert">{msg}</aside>}
   {canRepeat&&<label className="repeatEdit"><input type="checkbox" checked={repeatEdit} onChange={e=>setRepeatEdit(e.target.checked)}/>برای هفته‌های جدید هم اعمال شود</label>}
   <button className="primary" disabled={busy} onClick={commit}><Save/>{repeatEdit?'ذخیره جلسه و الگو':'ذخیره همین جلسه'}</button>
  </div>
 </>
}
