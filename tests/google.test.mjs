import {test} from 'node:test'
import assert from 'node:assert/strict'
import {askGoogle,googleModels,setGoogleKey,hasGoogleKey} from '../app/google.js'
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
 assert.equal(calls.length,2)
 for(const [i,{url,opts}] of calls.entries()){
  assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/'+googleModels[i]+':generateContent')
  assert.equal(opts.headers['x-goog-api-key'],secret)
  assert.ok(!opts.body.includes(secret))
  assert.equal(JSON.parse(opts.body).generationConfig?.responseMimeType,i?undefined:'application/json')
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
