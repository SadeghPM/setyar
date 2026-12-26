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

async function callGoogle(body,cfg){
 const key=sessionKey||savedKey()
 if(!key)throw Error('کلید گوگل را در پروفایل، بخش «تنظیمات هوش مصنوعی» وارد کن.')
 if(globalThis.navigator?.onLine===false)throw Error('برای استفاده از گوگل به اینترنت وصل شو.')
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),90000)
 let response,data
 try{
  response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+googleModel(cfg)+':generateContent',{
   method:'POST',credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal,
   headers:{'Content-Type':'application/json','x-goog-api-key':key},
   body:JSON.stringify(body)
  })
  data=await response.json().catch(()=>null)
 }catch{
  throw Error(controller.signal.aborted?'زمان پاسخ گوگل تمام شد. دوباره تلاش کن.':'اتصال به گوگل برقرار نشد. اینترنت و دسترسی به سرویس را بررسی کن.')
 }finally{clearTimeout(timer)}
 if(!response.ok){
  if([401,403].includes(response.status)||data?.error?.details?.some?.(x=>x.reason==='API_KEY_INVALID'))throw Error('کلید یا مجوز دسترسی به Gemini را در Google AI Studio بررسی کن.')
  if(response.status===429)throw Error('سهمیه یا محدودیت درخواست گوگل پر شده است. بعداً تلاش کن.')
  if(response.status===404)throw Error('این مدل در دسترس نیست. مدل دیگری را در تنظیمات مربی انتخاب کن.')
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

export async function askGoogleChat({system,messages,tools,executeTool,cfg}){
 const contents=messages.map(m=>({role:m.role==='user'?'user':'model',parts:[{text:m.text}]}))
 const declarations=tools?.map(({name,description,parameters})=>({name,description,parameters}))
 const usedTools=[]
 for(let step=0;step<6;step++){
  const data=await callGoogle({
   systemInstruction:{parts:[{text:system}]},
   contents,
   ...(declarations?.length?{tools:[{functionDeclarations:declarations}]}:{})
  },cfg)
  const candidate=data?.candidates?.[0]
  const parts=candidate?.content?.parts||[]
  const calls=parts.filter(p=>p.functionCall)
  if(calls.length){
   contents.push({role:'model',parts})
   const responses=[]
   for(const {functionCall} of calls){
    usedTools.push(functionCall.name)
    const result=await executeTool(functionCall.name,functionCall.args||{})
    responses.push({functionResponse:{name:functionCall.name,response:{result}}})
   }
   contents.push({role:'user',parts:responses})
   continue
  }
  const answer=parts.filter(p=>!p.thought&&typeof p.text==='string').map(p=>p.text).join('').trim()
  if(!answer||(candidate?.finishReason&&candidate.finishReason!=='STOP'))throw Error('پاسخ کامل از گوگل دریافت نشد. درخواست را بررسی کن.')
  return {text:answer,usedTools:[...new Set(usedTools)]}
 }
 throw Error('تعداد فراخوانی ابزارها بیش از حد شد. دوباره تلاش کن.')
}
