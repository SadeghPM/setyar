import {privateSync} from './config.js'
import {names} from './poses.jsx'
function serialize(data){
 const photos=[],ids=new Map()
 const records=JSON.stringify(data,(key,v)=>{
 if(key!=='pic'||!v)return v
 if(!ids.has(v)){ids.set(v,photos.length);photos.push(v)}
 return ids.get(v)
 })
 return JSON.stringify({...JSON.parse(records),photos})
}
function deserialize(json){
 if(!json)return initial
 const {photos=[],...rest}=JSON.parse(json)
 return JSON.parse(JSON.stringify(rest),(k,v)=>k==='pic'&&typeof v==='number'?photos[v]:v)
}
const initial={plan:['سینه و پشت بازو','زیربغل و جلو بازو','پا و سرشانه'].map((title,i)=>({title,day:i*2,list:Array.from({length:5},(_,j)=>({name:names[i*5+j],sets:[4,3,3,3,3][j],reps:[10,10,12,12,15][j],rpe:[7,7,7,7,6][j]}))})),weeks:{}}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
export function merge(base,local,remote,choice){
 const problems=[]
 function walk(old,l,r,key='',title=''){
  if(same(l,r)||same(old,r))return l
  if(same(old,l))return r
  if(key==='weeks'){
   const out={}
   for(const k of new Set([...Object.keys(l),...Object.keys(r)]))
    out[k]=walk(old[k]||base.plan,l[k]||old[k]||base.plan,r[k]||old[k]||base.plan,'week')
   return out
  }
  if(object(l)&&object(r)&&(!old||object(old))){
   const out={}
   for(const k of new Set([...Object.keys(l),...Object.keys(r)])){
    let val=walk(old?.[k],l[k],r[k],k,l.name||l.title||title)
    if(val!==undefined)out[k]=val
   }
   return out
  }
  if(['plan','week','list'].includes(key)&&Array.isArray(old)&&old.length===l.length&&l.length===r.length&&
    (key!=='list'||old.every((x,i)=>x.name===l[i].name&&x.name===r[i].name))){
   let arr=l.map((v,i)=>walk(old[i],v,r[i],'',title))
   if(key==='list'||new Set(arr.map(x=>x.day)).size===arr.length)return arr
  }
  problems.push(title||'پروفایل یا برنامه')
  return choice==='server'?r:l
 }
 const current=walk(base,local,remote)
 return {current,problems:[...new Set(problems)]}
}
let connection
function store(fn){
 if(!connection)connection=new Promise((resolve,reject)=>{
  const req=indexedDB.open('setyar-offline-'+new URL('./',location.href).pathname,1)
  req.onupgradeneeded=()=>req.result.createObjectStore('journal')
  req.onsuccess=()=>resolve(req.result)
  req.onerror=()=>reject(req.error)
 })
 return connection.then(db=>new Promise((resolve,reject)=>{
  const tx=db.transaction('journal',fn?'readwrite':'readonly')
  const table=tx.objectStore('journal'),req=table.get('state')
  let result
  req.onsuccess=()=>{
   result=req.result
   if(fn){
    const next=fn(result)
    if(next){
     result={...next,rev:(result?.rev||0)+1}
     table.put(result,'state')
    }
   }
  }
  tx.oncomplete=()=>resolve(result)
  tx.onabort=()=>reject(tx.error)
 }))
}
export const read=()=>store()
const isPlain=x=>Boolean(x)&&typeof x==='object'&&!Array.isArray(x)
function validSession(s){
 return isPlain(s)&&typeof s.title==='string'&&s.title.trim().length>0&&Number.isInteger(s.day)&&s.day>=0&&s.day<=6&&Array.isArray(s.list)&&
  s.list.every(x=>isPlain(x)&&typeof x.name==='string'&&x.name.trim().length>0&&Number.isFinite(+x.sets)&&+x.sets>=1&&Number.isFinite(+x.reps)&&+x.reps>=1)
}
export function parseBackup(raw){
 let data
 try{data=typeof raw==='string'?JSON.parse(raw):raw}catch{throw Error('فایل پشتیبان JSON معتبر نیست.')}
 if(!isPlain(data))throw Error('ساختار فایل پشتیبان معتبر نیست.')
 if(!Array.isArray(data.plan)||data.plan.length!==3||!data.plan.every(validSession))throw Error('برنامهٔ پایه در فایل پشتیبان معتبر نیست.')
 if(!isPlain(data.weeks))throw Error('بخش هفته‌ها در فایل پشتیبان معتبر نیست.')
 for(const wk of Object.values(data.weeks)){
  if(!Array.isArray(wk)||wk.length!==3||!wk.every(validSession))throw Error('یکی از هفته‌های فایل پشتیبان ساختار درستی ندارد.')
 }
  const optionalKeys=['profile','coach','moves','planHistory','previousPlans','hiddenPlanWeeks','guides','questions','chats','foodGuide']
 const out={plan:structuredClone(data.plan),weeks:structuredClone(data.weeks)}
 for(const k of optionalKeys){
  if(data[k]!==undefined){
   if(!isPlain(data[k]))throw Error('بخش «'+k+'» در فایل پشتیبان معتبر نیست.')
   out[k]=structuredClone(data[k])
  }
 }
 const weeksCount=Object.keys(out.weeks).length
 const sessionsDone=Object.values(out.weeks).flat().filter(s=>s.list.some(x=>x.done||x.log?.length)||s.durationSec).length
 const chatsCount=Object.keys(out.chats||{}).length
 return {db:out,summary:{weeksCount,sessionsDone,chatsCount}}
}
export async function write(before,after,replace=false){
 let conflict=false
 const state=await store(s=>{
  if(replace){
   if(!same(before,s.current)){conflict=true;return}
   return {...s,current:after,dirty:true}
  }
  const m=merge(before,after,s.current)
  if(m.problems.length){conflict=true;return}
  return {...s,current:m.current,dirty:true}
 })
 if(conflict)throw Error('stale')
 return state
}
async function request(payload){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000)
 try{
  const res=await fetch('/api/journal',{signal:ctrl.signal,credentials:'same-origin',cache:'no-store',...(payload?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}:{})})
  if(res.status===409&&payload)return null
  if(res.redirected||!res.ok||!res.headers.get('content-type')?.includes('application/json'))throw Error('unavailable')
  const data=await res.json()
  if(payload?data.ok!==true:!Number.isInteger(data.version))throw Error('invalid')
  return data
 }finally{clearTimeout(timer)}
}
export async function localState(){
 return store(old=>old?null:{current:initial,base:initial,version:0,dirty:false})
}
async function exchange(choice,expected){
 if(!privateSync)return {state:await localState()}
 for(let attempt=0;attempt<4;attempt++){
  const remote=await request()
  const server=deserialize(remote.data)
  if(!server?.plan?.length||!server.weeks)throw Error('invalid')
  let conflict
  const s=await store(old=>{
   if(old?.version>remote.version)return
   if(old?.version===remote.version)return
   let current=server
   if(old?.dirty){
    const pick=expected===remote.version?choice:null
    const m=merge(old.base,old.current,server,pick)
    if(m.problems.length&&!pick){conflict={problems:m.problems,version:remote.version};return}
    current=m.current
   }
   return {current,base:server,version:remote.version,dirty:!same(current,server)}
  })
  if(conflict)return {state:s,conflict}
  if(!s.dirty)return {state:s}
  if(!await request({version:s.version,data:serialize(s.current)}))continue
  const result=await store(latest=>{
   if(latest.version!==s.version)return
   return {...latest,base:s.current,version:s.version+1,dirty:latest.rev!==s.rev}
  })
  if(!result.dirty)return {state:result}
 }
 throw Error('retry')
}
export function sync(choice,expected){
 const task=()=>exchange(choice,expected)
 return navigator.locks?navigator.locks.request('setyar-upload',task):task()
}
