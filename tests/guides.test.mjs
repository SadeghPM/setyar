import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {askPuter,cleanGuide,guidePrompt,guideKey,modelFor,models} from '../app/ai.js'
const move={id:0,fa:'پرس سینه',en:'bench press',notes:'private'}
const cue='پاها را روی زمین ثابت نگه دار.\nمیله را آرام پایین بیاور.\nکمر را بیش از حد قوس نده.'
test('guide prompt uses names and current question only and rejects long or English responses',()=>{
 assert.doesNotMatch(guidePrompt(move,'سؤال'),/private/)
 assert.match(guidePrompt(move,'سؤال'),/سؤال/)
 assert.equal(cleanGuide(cue),cue)
 for(const raw of ['UNKNOWN',cue.repeat(15),'English',null])assert.throws(()=>cleanGuide(raw))
})
test('Puter sends the selected free route and makes no paid retry',async t=>{
 const calls=[]
 const puter={auth:{isSignedIn:()=>true},ai:{chat:async(_,opts)=>{calls.push(opts.model);if(calls.length>1)throw Error();return {message:{content:cue}}}}}
 const original=Object.getOwnPropertyDescriptor(globalThis,'navigator')
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}})
 globalThis.window={puter}
 t.after(()=>{delete globalThis.window;if(original)Object.defineProperty(globalThis,'navigator',original);else delete globalThis.navigator})
 assert.equal(await askPuter('test'),cue)
 await assert.rejects(askPuter('test',{model:models[0][0]}))
 assert.deepEqual(calls,[models[0][0],models[0][0]])
 assert.ok(calls.every(id=>id.endsWith(':free')))
 assert.equal(modelFor({model:'unrecognized'}),models[0])
})
test('offline guide renders from restored journal for same ID without Puter or network',async()=>{
 const bundle=await build({stdin:{contents:"import Guide from './app/SmartGuide';import {renderToStaticMarkup} from 'react-dom/server';export default props=>renderToStaticMarkup(<Guide {...props}/>)",loader:'jsx',resolveDir:process.cwd()},jsx:'automatic',platform:'node',bundle:true,format:'cjs',write:false})
 const {createRequire}=await import('node:module')
 const mod={exports:{}}
 new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url))
 const db=JSON.parse(JSON.stringify({guides:{[guideKey(move)]:cue}}))
 const render=mod.exports.default
 const html=render({move:{...move,fa:'نام دیگر'},db})
 assert.ok(html.includes(cue))
 assert.match(html,/<details class="exerciseQA">/)
 assert.doesNotMatch(html,/<details open/)
 const qa=render({move,db:{...db,questions:{[guideKey(move)]:[{q:'پرسش قبلی',answer:'پاسخ قبلی'}]}}})
 assert.match(qa,/پاسخ قبلی/)
 assert.match(render({move:{...move,id:2},db}),/پروفایل/)
})
test('coach and questions show only the active provider and model, with no key controls',async()=>{
 const bundle=await build({stdin:{contents:`import Chat from './app/Chat'
 import Guide from './app/SmartGuide'
 import {renderToStaticMarkup as render} from 'react-dom/server'
 export default coach=>{
  const db={coach,weeks:{}}
  return [render(<Chat planning db={{...db,plan:[]}} week={100}/>),render(<Guide db={db} move={{id:1}}/>)]
 }`,loader:'jsx',resolveDir:process.cwd()},jsx:'automatic',platform:'node',bundle:true,format:'cjs',write:false})
 const {createRequire}=await import('node:module')
 const mod={exports:{}}
 new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url))
 const render=mod.exports.default
 for(const [provider,label] of [['google','Google · gemini-helium'],['puter','Puter · Gemma 4 31B']]){
  for(const html of render({provider,googleModel:'gemini-helium'})){
   assert.ok(html.includes(label))
   assert.doesNotMatch(html,/type="password"|googleKey|aiShortcut|تنظیمات هوش مصنوعی|ذخیره کلید|سرویس تولید برنامه|رایگان/)
  }
 }
 for(const provider of ['manual','local'])assert.doesNotMatch(render({provider})[1],/Puter|مدل روی دستگاه/)
})
