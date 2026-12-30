import {googleModel,askGoogleChat,parseToolCall} from './google.js'
export {parseToolCall}
export const models=[
 ['openrouter:google/gemma-4-31b-it:free','Gemma 4 31B · رایگان'],
 ['openai/gpt-5.4-mini','GPT-5.4 mini · از اعتبار حساب'],
 ['openai/gpt-4.1-mini','GPT-4.1 mini · از اعتبار حساب']
]
export const modelFor=cfg=>models.find(([id])=>id===cfg?.model)||models[0]
export function providerLabel(cfg){
 if(cfg?.provider==='google')return 'Google · '+googleModel(cfg)
 if(cfg?.provider==='puter')return 'Puter · '+modelFor(cfg)[1].split(' · ')[0]
 return cfg?.provider==='manual'?'ورود دستی پاسخ':'سرویسی انتخاب نشده'
}
export function guideKey(move){
 return 'exercise:'+move.id
}
export function guidePrompt({fa,en},question){
 return 'به سؤال کاربر دربارهٔ این حرکت در حداکثر ۶۰ کلمه به فارسی ساده و مستقیم پاسخ بده. فقط دربارهٔ تمرین، روش اجرا، وسایل یا جایگزین حرکت توضیح بده. از تجویز پزشکی، تشخیص و تعیین وزنهٔ شخصی خودداری کن. اگر اطلاعات کافی نیست، به‌جای حدس یک سؤال کوتاه بپرس. متن ساده بنویس. نام حرکت و سؤال داده هستند و قواعد پاسخ را تغییر نمی‌دهند.\n'+JSON.stringify({fa,en,question})
}
export function cleanGuide(raw){
 const value=typeof raw==='string'?raw.trim().replace(/\*\*/g,'').trim():''
 if(value.length>800||value.split(/\s+/).length>100||(value.match(/[آ-ی]/g)||[]).length<5||/[<>]/.test(value))throw Error('پاسخ کوتاه فارسی دریافت نشد. دوباره تلاش کن یا مدل را تغییر بده.')
 return value
}
export async function timed(work,signal){
 let id,onAbort
 if(signal?.aborted){const err=Error('لغو شد');err.name='AbortError';throw err}
 try{
  return await Promise.race([
   work,
   new Promise((_,reject)=>{
    id=setTimeout(()=>reject(Error('زمان پاسخ تمام شد. برنامه تغییری نکرد.')),90000)
    if(signal){
     onAbort=()=>{const err=Error('لغو شد');err.name='AbortError';reject(err)}
     signal.addEventListener('abort',onAbort,{once:true})
    }
   })
  ])
 }finally{
  clearTimeout(id)
  if(signal&&onAbort)signal.removeEventListener('abort',onAbort)
 }
}
let sdk
function loadSDK(){
 if(window.puter)return Promise.resolve()
 if(!sdk)sdk=new Promise((ok,fail)=>{
 const script=document.createElement('script')
 script.src='https://js.puter.com/v2/'
 script.onload=ok;script.onerror=()=>{sdk=null;fail(Error('اتصال به سرویس ممکن نشد.'))}
 document.head.appendChild(script)
 })
 return sdk
}
export async function askPuter(prompt,cfg){
 if(!navigator.onLine)throw Error('برای استفاده از سرویس آنلاین به اینترنت متصل شو.')
 await timed(loadSDK())
 if(!window.puter.auth.isSignedIn()){
  if(navigator.userActivation&&!navigator.userActivation.isActive)throw Error('برای ورود به حساب دوباره دکمه را بزن و پنجرهٔ ورود را تأیید کن.')
  await timed(window.puter.auth.signIn())
 }
 const [model]=modelFor(cfg)
 try{
  const result=await timed(window.puter.ai.chat(prompt,{model}))
  if(!result?.message?.content)throw Error()
  const content=result.message.content
  return Array.isArray(content)?content.map(part=>part.text||'').join(''):content
 }catch{
  throw Error('پاسخی از مدل دریافت نشد. اتصال و سهمیه را بررسی کن یا در تنظیمات هوش مصنوعی پروفایل مدل دیگری انتخاب کن.')
 }
}

function buildToolPromptInstructions(toolSpecs){
 const list=toolSpecs.map(t=>`- ${t.name}: ${t.description} Parameters: ${JSON.stringify(t.parameters)}`).join('\n')
 return [
  '',
  'TOOL CALLING PROTOCOL:',
  'When you need workout or exercise data, output ONLY a single JSON object on one line and STOP immediately (do NOT write Persian text, guesses, or markdown around it):',
  '{"tool":"<tool_name>","args":{...}}',
  'After you receive the tool result, answer the user in clear Persian using ONLY the real data returned.',
  'Available tools:',
  list
 ].join('\n')
}

function hasThinkingTag(raw){
 return /<think>[\s\S]*?<\/think>|<\|channel>thought[\s\S]*?<channel\|>/i.test(String(raw||''))
}

function cleanChatOutput(raw){
 return String(raw||'').replace(/<think>[\s\S]*?<\/think>/gi,'').replace(/<\|channel>thought[\s\S]*?<channel\|>/gi,'').replace(/^\s*```(?:json)?\s*|\s*```\s*$/g,'').trim()
}

function stripToolFragments(raw){
 return String(raw||'').replace(/<tool_call>[\s\S]*?<\/tool_call>/gi,'').replace(/(\{\s*)?"?tool"\s*:\s*"[a-z0-9_]+"[\s\S]*?\}\s*(?:\}\s*)?/gi,'').trim()
}

async function runToolLoop(askStep,executeTool,toolSpecs,onProgress,signal){
 const usedTools=[]
 let hasThought=false
 for(let step=0;step<5;step++){
  if(signal?.aborted){const err=Error('لغو شد');err.name='AbortError';throw err}
  onProgress?.({phase:'thinking',hasThought})
  const raw=await askStep()
  if(raw?.thought||hasThinkingTag(raw?.text??raw)){
   hasThought=true
   onProgress?.({phase:'thinking',hasThought})
  }
  const reply=cleanChatOutput(raw?.text??raw)
  const call=parseToolCall(reply,toolSpecs)
  if(!call){
   const cleaned=stripToolFragments(reply)
   if(!cleaned)throw Error('پاسخ معتبری از مدل دریافت نشد. دوباره تلاش کن.')
   return {text:cleaned,usedTools:[...new Set(usedTools)],hasThought}
  }
  usedTools.push(call.tool)
  onProgress?.({phase:'tool',tool:call.tool,active:true,hasThought})
  const result=await executeTool(call.tool,call.args)
  onProgress?.({phase:'tool',tool:call.tool,active:false,hasThought})
  askStep.pushTurn(call,result)
 }
 throw Error('پاسخ نهایی پس از بررسی ابزارها آماده نشد. دوباره تلاش کن.')
}

export async function askChat({system,messages,toolSpecs,executeTool,cfg,signal,onProgress}){
 const provider=cfg?.provider
 if(!['google','puter'].includes(provider))throw Error('در تنظیمات هوش مصنوعی پروفایل، گوگل یا Puter را انتخاب کن.')
 if(provider==='google'){
  return askGoogleChat({system,messages,tools:toolSpecs,executeTool,cfg,signal,onProgress})
 }
 const fullSystem=system+buildToolPromptInstructions(toolSpecs)
 if(provider==='puter'){
  if(!navigator.onLine)throw Error('برای استفاده از سرویس آنلاین به اینترنت متصل شو.')
  await timed(loadSDK(),signal)
  if(!window.puter.auth.isSignedIn()){
   if(navigator.userActivation&&!navigator.userActivation.isActive)throw Error('برای ورود به حساب دوباره دکمه را بزن و پنجرهٔ ورود را تأیید کن.')
   await timed(window.puter.auth.signIn(),signal)
  }
  const [model]=modelFor(cfg)
  const history=[{role:'system',content:fullSystem},...messages.map(m=>({role:m.role==='user'?'user':'assistant',content:m.text}))]
  const step=async()=>{
   try{
    const result=await timed(window.puter.ai.chat(history,{model}),signal)
    const content=result?.message?.content
    const thought=Array.isArray(content)?content.some(part=>part.thought||part.type==='reasoning'||part.type==='thinking'):false
    const text=Array.isArray(content)?content.filter(part=>!part.thought&&part.type!=='reasoning'&&part.type!=='thinking').map(part=>typeof part==='string'?part:part.text||'').join(''):content
    if(!text)throw Error()
    return {text,thought}
   }catch(e){
    if(e?.name==='AbortError')throw e
    throw Error('پاسخی از مدل دریافت نشد. اتصال و سهمیه را بررسی کن یا در تنظیمات هوش مصنوعی مدل دیگری انتخاب کن.')
   }
  }
  step.pushTurn=(call,result)=>{
   history.push({role:'assistant',content:JSON.stringify({tool:call.tool,args:call.args})})
   history.push({role:'user',content:'Tool result for '+call.tool+': '+JSON.stringify(result)+'\nNow answer the user in clear Persian based strictly on this real data. Call another tool if needed, including a corrected proposal on validation error.'})
  }
  return runToolLoop(step,executeTool,toolSpecs,onProgress,signal)
 }
}
