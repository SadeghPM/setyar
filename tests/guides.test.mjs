import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {askPuter,cleanGuide,guidePrompt,guideKey,modelFor,models} from '../app/ai.js'
const move={id:0,fa:'پرس سینه',en:'bench press',notes:'private'}
const cue='پاها را روی زمین ثابت نگه دار.\nمیله را آرام پایین بیاور.\nکمر را بیش از حد قوس نده.'
test('guide prompt uses names only and rejects long or English responses',()=>{
 assert.doesNotMatch(guidePrompt(move),/private/)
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
 await assert.rejects(askPuter('test',{model:models[1][0]}))
 assert.deepEqual(calls,models.slice(0,2).map(([id])=>id))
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
 assert.doesNotMatch(html,/<button/)
 assert.match(render({move:{...move,id:2},db}),/<button/)
})
