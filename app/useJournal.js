import {privateSync} from './config.js'
import {useEffect,useRef,useState} from 'react'
import {read,write,sync,localState} from './journal'
export function useJournal(locked){
 const [db,set]=useState(null),[error,E]=useState(''),[status,S]=useState('در حال اتصال'),[ready,Q]=useState('در حال آماده‌سازی'),[conflict,C]=useState(null)
 const active=useRef(false),pending=useRef(false),lock=useRef(false),rev=useRef(-1)
 lock.current=locked
 function show(s,force=false){
  if(s&&s.rev>=rev.current&&(force||!lock.current||rev.current===-1)){
   rev.current=s.rev;set(s.current);E('')
  }
 }
 async function refresh(choice){
  if(active.current){pending.current=true;return}
  active.current=true
  try{
   if(!privateSync){
    show(await localState());S('روی دستگاه');return
   }
   const stored=await read()
   show(stored)
   if(!navigator.onLine)throw Error()
   if(stored?.dirty)S('در حال ارسال')
   const result=await sync(choice,conflict?.version)
   show(result.state)
   C(result.conflict||null)
   S(result.conflict?'تداخل تغییرات':'همگام شد')
  }catch{
   const cached=await read().catch(()=>null)
   show(cached)
   if(!cached)E('دسترسی به حافظهٔ دستگاه را بررسی کن.')
   S(cached?.dirty?'در انتظار ارسال':'آفلاین')
  }finally{
   active.current=false
   if(pending.current){pending.current=false;refresh()}
  }
 }
 useEffect(()=>{
  let alive=true
  const retry=()=>{if(alive&&document.visibilityState!=='hidden')refresh()}
  const init=async()=>{
   try{
    if(!navigator.serviceWorker)throw Error()
    const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
    if(reg.installing)reg.installing.addEventListener('statechange',e=>{if(e.target.state==='redundant'&&!reg.active)Q('آماده‌سازی ناموفق')})
    await navigator.serviceWorker.ready
    if(alive)Q('آمادهٔ استفاده آفلاین')
   }catch{Q('باز شدن آفلاین فعال نیست')}
  }
  init();refresh()
  const timer=setInterval(retry,45000)
  const events=['online','offline','focus','pageshow']
  events.forEach(e=>window.addEventListener(e,retry))
  document.addEventListener('visibilitychange',retry)
  navigator.serviceWorker?.addEventListener('message',retry)
  return ()=>{alive=false;clearInterval(timer);events.forEach(e=>window.removeEventListener(e,retry));document.removeEventListener('visibilitychange',retry);navigator.serviceWorker?.removeEventListener('message',retry)}
 },[])
 async function saveDevice(data,replace=false){
  const state=await write(db,data,replace)
  show(state,true)
  if(!privateSync){S('روی دستگاه');return}
  S('در انتظار ارسال')
  navigator.serviceWorker?.ready.then(reg=>reg.sync?.register('setyar-journal')).catch(()=>{})
  refresh()
 }
 return {db,status,ready,conflict,refresh,saveDevice,error,E}
}
