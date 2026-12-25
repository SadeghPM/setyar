import {test} from 'node:test'
import assert from 'node:assert/strict'
import {askGoogle,googleModel,googleModels,setGoogleKey,hasGoogleKey} from '../app/google.js'
import {modelFor,models} from '../app/ai.js'
test('retired or missing model defaults to free Gemma',()=>{
 assert.match(modelFor({model:'retired'})[0],/gemma.*:free$/)
 assert.equal(models.length,3)
})
test('key is required and goes only in the Google header, plans use JSON and guides use text',async t=>{
 const secret='test-value-only'
 const calls=[]
 t.after(()=>setGoogleKey(''))
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  calls.push({url,opts})
  return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'skip'},{text:'ok'}]}}]})
 })
 await assert.rejects(askGoogle('test'),/کلید/)
 setGoogleKey(' '+secret+' ')
 assert.equal(await askGoogle('plan',{},true),'ok')
 assert.equal(await askGoogle('guide',{googleModel:googleModels[1]}),'ok')
 assert.equal(await askGoogle('plan',{googleModel:'gemini-helium'},true),'ok')
 assert.equal(calls.length,3)
 for(const [i,{url,opts}] of calls.entries()){
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/'+googleModels[i]+':generateContent')
  assert.equal(opts.headers['x-goog-api-key'],secret)
  assert.ok(!opts.body.includes(secret))
  assert.equal(JSON.parse(opts.body).generationConfig?.responseMimeType,i===1?undefined:'application/json')
 }
 setGoogleKey('')
 assert.equal(hasGoogleKey(),false)
 await assert.rejects(askGoogle('again'),/کلید/)
})
test('quota, invalid key, blocked and partial responses fail without retries or leaking API messages',async t=>{
 setGoogleKey('test-secret')
 t.after(()=>setGoogleKey(''))
 const errors=[429,403,200,200]
 const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({error:{message:'test-secret'},candidates:errors.length===1?[{finishReason:'MAX_TOKENS',content:{parts:[{text:'partial'}]}}]:[]},{status:errors.shift()}))
 for(const re of [/سهمیه/,/کلید/,/پاسخ کامل/,/پاسخ کامل/])await assert.rejects(askGoogle('test'),e=>re.test(e.message)&&!e.message.includes('test-secret'))
 assert.equal(mock.mock.callCount(),4)
})
test('AI settings expose the right controls for each provider without showing the key',async()=>{
 const {build}=await import('esbuild')
 const {createRequire}=await import('node:module')
 const bundle=await build({stdin:{contents:"import Settings from './app/AISettings';import {setGoogleKey} from './app/google';import {renderToStaticMarkup} from 'react-dom/server';export default (provider,key='')=>{setGoogleKey(key);return renderToStaticMarkup(<Settings db={{coach:{provider}}}/>)}",loader:'jsx',resolveDir:process.cwd()},jsx:'automatic',platform:'node',bundle:true,format:'cjs',write:false})
 const mod={exports:{}}
 new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url))
 const render=mod.exports.default
 assert.match(render('google'),/type="password"/)
 for(const id of googleModels)assert.ok(render('google').includes('>'+id+'</option>'))
 assert.doesNotMatch(render('google','private-example'),/private-example/)
 assert.match(render('puter'),/Gemma 4/)
 assert.doesNotMatch(render('puter'),/type="password"/)
 assert.doesNotMatch(render('manual'),/type="password"/)
})
test('remembering a key is opt-in and reversible across reloads',async t=>{
 const store=new Map()
 globalThis.window={localStorage:store}
 t.after(()=>{delete globalThis.window})
 store.getItem=k=>store.get(k)
 store.setItem=(k,v)=>store.set(k,v)
 store.removeItem=k=>store.delete(k)
 const first=await import('../app/google.js?first')
 first.setGoogleKey('test-only')
 assert.equal(store.size,0)
 first.rememberGoogleKey(true)
 const next=await import('../app/google.js?reload')
 assert.ok(next.hasGoogleKey()&&next.remembersGoogleKey())
 next.rememberGoogleKey(false)
 assert.equal(store.size,0)
 assert.ok(next.hasGoogleKey())
 assert.ok(!first.hasGoogleKey())
 next.rememberGoogleKey(true)
 next.setGoogleKey('')
 assert.equal(store.size,0)
 assert.ok(!next.hasGoogleKey())
 store.setItem=()=>{throw Error('blocked')}
 next.setGoogleKey('new-test')
 assert.throws(()=>next.rememberGoogleKey(true))
 assert.ok(next.hasGoogleKey()&&!next.remembersGoogleKey())
})

test('Google model IDs and existing Flash preferences',()=>{
 assert.deepEqual(googleModels,['gemini-flash-latest','gemini-flash-lite-latest','gemini-helium'])
 assert.equal(googleModel({googleModel:'gemini-3.5-flash-lite'}),'gemini-flash-lite-latest')
 assert.equal(googleModel({googleModel:'gemini-3.8-flash'}),'gemini-flash-latest')
 for(const id of googleModels)assert.equal(googleModel({googleModel:id}),id)
})
