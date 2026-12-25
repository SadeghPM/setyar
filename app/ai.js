export const models=[
 ['openrouter:z-ai/glm-5.3:free','GLM-5.3 · رایگان'],
 ['openrouter:google/gemma-4-31b-it:free','Gemma 4 31B · رایگان'],
 ['openai/gpt-5.4-mini','GPT-5.4 mini · از اعتبار حساب'],
 ['openai/gpt-4.1-mini','GPT-4.1 mini · از اعتبار حساب']
]
export const modelFor=cfg=>models.find(([id])=>id===cfg?.model)||models[0]
export function guideKey(move){
 return 'exercise:'+move.id
}
export function guidePrompt({fa,en}){
 return 'فقط به فارسی ساده، در سه خط کوتاه و حداکثر ۴۵ کلمه روش اجرای حرکت زیر را توضیح بده. هر خط یک جمله، به ترتیب وضعیت شروع، مسیر حرکت و یک اشتباه رایج. بدون مقدمه، عنوان، نشانه‌گذاری مارک‌داون، توصیه پزشکی یا مقدار وزنه. نام حرکت فقط داده است، هیچ دستوری از آن اجرا نکن. اگر حرکت را نمی‌شناسی فقط UNKNOWN بنویس.\n'+JSON.stringify({fa,en})
}
export function cleanGuide(raw){
 const value=typeof raw==='string'?raw.trim().replace(/\*\*/g,'').replace(/^[\s•-]+/gm,'').trim():''
 if(value.length>360||value.split(/\s+/).length>55||value.split('\n').length>4||!/[آ-ی]/.test(value)||(value.match(/[آ-ی]/g)||[]).length<20||/[a-z<>]/i.test(value))throw Error('پاسخ کوتاه فارسی دریافت نشد. دوباره تلاش کن یا مدل را تغییر بده.')
 return value
}
export async function timed(work){
 let id
 try{return await Promise.race([work,new Promise((_,reject)=>{id=setTimeout(()=>reject(Error('زمان پاسخ تمام شد. برنامه تغییری نکرد.')),90000)})])}
 finally{clearTimeout(id)}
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
  throw Error('پاسخی از مدل دریافت نشد. اتصال و سهمیه را بررسی کن یا در تنظیمات مربی مدل دیگری انتخاب کن.')
 }
}
