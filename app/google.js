// Never put the key in journal data, URLs, React props or prompts.
const storageName='setyar.google.apiKey.v1'
let sessionKey=''
function savedKey(){
 try{return window.localStorage.getItem(storageName)||''}catch{return ''}
}
export const remembersGoogleKey=()=>!!savedKey()
export const hasGoogleKey=()=>!!(sessionKey||savedKey())
export function setGoogleKey(value){
 const next=value.trim()
 if(!next&&remembersGoogleKey())window.localStorage.removeItem(storageName)
 sessionKey=next
}
export function rememberGoogleKey(enabled){
 const value=sessionKey||savedKey()
 if(enabled){
  if(!value)throw Error('Missing key')
  window.localStorage.setItem(storageName,value)
  sessionKey=''
 }else{
  window.localStorage.removeItem(storageName)
  sessionKey=value
 }
}
export const googleModels=['gemini-flash-latest','gemini-flash-lite-latest','gemini-helium']
export function googleModel(cfg){
 const id=cfg?.googleModel
 if(id==='gemini-3.5-flash-lite')return 'gemini-flash-lite-latest'
 return googleModels.includes(id)?id:'gemini-flash-latest'
}

async function callGoogle(body,cfg,signal){
 const key=sessionKey||savedKey()
 if(!key)throw Error('کلید گوگل را در پروفایل، بخش «تنظیمات هوش مصنوعی» وارد کن.')
 if(globalThis.navigator?.onLine===false)throw Error('برای استفاده از گوگل به اینترنت وصل شو.')
 const controller=new AbortController()
 let timedOut=false
 const onAbort=()=>controller.abort()
 if(signal){
  if(signal.aborted){const err=Error('لغو شد');err.name='AbortError';throw err}
  signal.addEventListener('abort',onAbort,{once:true})
 }
 const timer=setTimeout(()=>{timedOut=true;controller.abort()},90000)
 let response,data
 try{
  response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+googleModel(cfg)+':generateContent',{
   method:'POST',credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal,
   headers:{'Content-Type':'application/json','x-goog-api-key':key},
   body:JSON.stringify(body)
  })
  data=await response.json().catch(()=>null)
 }catch{
  if(signal?.aborted){const err=Error('لغو شد');err.name='AbortError';throw err}
  throw Error(timedOut?'زمان پاسخ گوگل تمام شد. دوباره تلاش کن.':'اتصال به گوگل برقرار نشد. اینترنت و دسترسی به سرویس را بررسی کن.')
 }finally{
  clearTimeout(timer)
  signal?.removeEventListener('abort',onAbort)
 }
 if(!response.ok){
  if([401,403].includes(response.status)||data?.error?.details?.some?.(x=>x.reason==='API_KEY_INVALID'))throw Error('کلید یا مجوز دسترسی به Gemini را در Google AI Studio بررسی کن.')
  if(response.status===429)throw Error('سهمیه یا محدودیت درخواست گوگل پر شده است. بعداً تلاش کن.')
  if(response.status===404)throw Error('این مدل در دسترس نیست. مدل دیگری را در تنظیمات هوش مصنوعی پروفایل انتخاب کن.')
  throw Error('گوگل درخواست را نپذیرفت. کلید و مدل را بررسی کن یا بعداً تلاش کن.')
 }
 return data
}

export async function askGoogle(prompt,cfg,json=false){
 const data=await callGoogle({contents:[{role:'user',parts:[{text:prompt}]}],...(json?{generationConfig:{responseMimeType:'application/json'}}:{})},cfg)
 const candidate=data?.candidates?.[0]
 const answer=candidate?.content?.parts?.filter(p=>!p.thought&&typeof p.text==='string').map(p=>p.text).join('').trim()
 if(!answer||(candidate.finishReason&&candidate.finishReason!=='STOP'))throw Error('پاسخ کامل از گوگل دریافت نشد. درخواست را بررسی کن.')
 return answer
}

export function parseToolCall(raw,toolSpecs){
 if(typeof raw!=='string'||!toolSpecs?.length)return null
 const match=raw.match(/(\{\s*)?"?tool"\s*:\s*"([a-z0-9_]+)"/i)
 if(!match)return null
 const start=match.index
 let candidate=raw.slice(start)
 if(!candidate.startsWith('{')){
  candidate='{'+(candidate.startsWith('"')?candidate:'"'+candidate)
 }
 let depth=0,inStr=false,esc=false,end=-1
 for(let i=0;i<candidate.length;i++){
  const ch=candidate[i]
  if(inStr){
   if(esc)esc=false
   else if(ch==='\\')esc=true
   else if(ch==='"')inStr=false
   continue
  }
  if(ch==='"'){inStr=true;continue}
  if(ch==='{')depth++
  else if(ch==='}'){
   depth--
   if(depth===0){end=i+1;break}
  }
 }
 if(end<0)return null
 try{
  const obj=JSON.parse(candidate.slice(0,end))
  const args=obj?.args??obj?.arguments
  if(obj&&typeof obj.tool==='string'&&toolSpecs.some(t=>t.name===obj.tool)){
   return {tool:obj.tool,args:args&&typeof args==='object'&&!Array.isArray(args)?args:{},rawLength:end,rawStart:start}
  }
 }catch{}
 return null
}

export async function askGoogleChat({system,messages,tools,executeTool,cfg,signal,onProgress}){
 const contents=[]
 for(const m of messages){
  if(!m?.text?.trim())continue
  const role=m.role==='user'?'user':'model'
  if(contents.at(-1)?.role===role)contents.at(-1).parts.push({text:m.text})
  else contents.push({role,parts:[{text:m.text}]})
 }
 const declarations=tools?.map(({name,description,parameters})=>({name,description,parameters}))
 const usedTools=[]
 let hasThought=false
 for(let step=0;step<6;step++){
  onProgress?.({phase:'thinking',hasThought})
  const data=await callGoogle({
   systemInstruction:{parts:[{text:system}]},
   contents,
   ...(declarations?.length?{tools:[{functionDeclarations:declarations}]}:{})
  },cfg,signal)
  const candidate=data?.candidates?.[0]
  const parts=candidate?.content?.parts||[]
  if(parts.some(p=>p.thought)){
   hasThought=true
   onProgress?.({phase:'thinking',hasThought})
  }
  const calls=parts.filter(p=>p.functionCall)
  if(calls.length){
   contents.push({role:'model',parts})
   const responses=[]
   for(const {functionCall} of calls){
    usedTools.push(functionCall.name)
    onProgress?.({phase:'tool',tool:functionCall.name,active:true,hasThought})
    const result=await executeTool(functionCall.name,functionCall.args||{})
    onProgress?.({phase:'tool',tool:functionCall.name,active:false,hasThought})
    responses.push({functionResponse:{name:functionCall.name,response:{result}}})
   }
   contents.push({role:'user',parts:responses})
   continue
  }
  const answer=parts.filter(p=>!p.thought&&typeof p.text==='string').map(p=>p.text).join('').trim()
  const textCall=parseToolCall(answer,tools)
  if(textCall){
   usedTools.push(textCall.tool)
   onProgress?.({phase:'tool',tool:textCall.tool,active:true,hasThought})
   const result=await executeTool(textCall.tool,textCall.args)
   onProgress?.({phase:'tool',tool:textCall.tool,active:false,hasThought})
   contents.push({role:'model',parts:[{text:JSON.stringify({tool:textCall.tool,args:textCall.args})}]})
   contents.push({role:'user',parts:[{text:'Tool result ('+textCall.tool+'): '+JSON.stringify(result)+'\nAnswer the user in clear Persian using this result.'}]})
   continue
  }
  if(!answer||(candidate?.finishReason&&candidate.finishReason!=='STOP'))throw Error('پاسخ کامل از گوگل دریافت نشد. درخواست را بررسی کن.')
  return {text:answer,usedTools:[...new Set(usedTools)],hasThought}
 }
 throw Error('تعداد فراخوانی ابزارها بیش از حد شد. دوباره تلاش کن.')
}
