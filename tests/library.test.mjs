import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {build} from 'esbuild'
import {exerciseImage} from '../pwa/images.js'
const out=await build({stdin:{contents:"export * from './app/catalog';export * from './app/planner'",resolveDir:process.cwd()},platform:'node',bundle:true,format:'esm',write:false})
const {catalog,muscleLabels,searchMoves,fits,promptFor,parsePlan}=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].contents).toString('base64'))
const cat=catalog(),items=cat.items(),plan=[0,2,4].map(day=>({day,list:[]}))
test('every reviewed row has working names, Persian tip and a small versioned WebP',()=>{
 const rows=readFileSync('scripts/review.tsv','utf8').trim().split('\n').slice(1).map(l=>l.split('\t'))
 assert.equal(rows.length,items.length)
 assert.equal(new Set(rows.map(r=>r[1]).filter(Boolean)).size,105)
 assert.equal(readdirSync('exercises').length,items.length)
 for(const m of items){
  assert.match(rows[m.id].at(-1),/^(review|approved)$/)
  assert.match(m.fa,/[آ-ی]/)
  assert.match(m.tip,/[آ-ی]/)
  for(const name of [m.en,m.fa,...m.aliases])assert.equal(cat.lookup(name).id,m.id)
  const [file,version]=m.image.split('?v=')
  const data=readFileSync(file)
  assert.equal(data.subarray(8,12).toString(),'WEBP')
  assert.ok(m.targets.length>0)
  for(const muscle of m.targets)assert.match(muscleLabels[muscle],/[آ-ی]/)
  assert.equal(data.subarray(12,16).toString(),'VP8 ')
  assert.equal(data.readUInt16LE(26),900)
  assert.equal(data.readUInt16LE(28),450)
  assert.ok(data.length<30000)
  assert.equal(createHash('sha256').update(data).digest('hex').slice(0,10),version)
 }
})
test('multilingual search and intersecting filters',()=>{
 assert.equal(searchMoves(items,'پرس سينه دمبل','chest','d')[0].id,27)
 assert.ok(searchMoves(items,'medium grip','chest','b').some(x=>x.id===0))
 assert.equal(searchMoves(items,'medium grip','legs','b').length,0)
 assert.ok(searchMoves(items,'goblet','','d').length)
})
test('bounded prompt respects location, equipment and compound requirements',()=>{
 const home={place:'خانه'}
 const prompt=profile=>promptFor({profile},plan)
 assert.doesNotMatch(prompt(home),/dumbbell|barbell|cable|lat pulldown|machine chest/i)
 assert.match(prompt(home),/bodyweight squat/)
 const db={...home,equipment:['d']}
 assert.ok(fits(cat.get(8),db))
 assert.ok(!fits(cat.get(27),db))
 assert.ok(fits(cat.get(27),{...home,equipment:['bench','d']}))
 assert.ok(!fits(cat.get(10),{place:'باشگاه',equipment:['d']}))
 assert.ok(!fits(cat.get(0),{place:'فضای باز'}))
 const gym=prompt({place:'باشگاه'})
 assert.ok(gym.match(/\d+=/g).length<=36)
 assert.doesNotMatch(gym,/\.webp|میله را به‌آرامی/)
 const raw=JSON.stringify({sessions:[[[0,2,8],[3,2,10]],[[5,2,8],[8,2,10]],[[10,2,8],[12,2,10]]]})
 assert.throws(()=>parsePlan(raw,plan,home),/وسایل/)
})
test('first-view WebP cache is scoped, versioned and survives offline reads',async t=>{
 const scope='https://example.org/setyar/',store=new Map()
 globalThis.caches={open:async()=>({match:async r=>store.get(r.url)?.clone(),put:async(r,v)=>store.set(r.url,v)})}
 t.after(()=>delete globalThis.caches)
 let online=true
 const network=t.mock.method(globalThis,'fetch',async()=>{if(!online)throw Error('offline');return new Response('ok',{headers:{'Content-Type':'image/webp'}})})
 assert.equal(exerciseImage(new Request('https://example.org/exercises/0.webp'),scope),undefined)
 assert.equal(network.mock.callCount(),0)
 const req=new Request(scope+items[0].image)
 await exerciseImage(req,scope)
 online=false
 assert.equal(await (await exerciseImage(req,scope)).text(),'ok')
 assert.equal(network.mock.callCount(),1)
 await assert.rejects(exerciseImage(new Request(scope+items[1].image),scope),/offline/)
 assert.equal(store.size,1)
 assert.doesNotMatch(readFileSync('pwa/worker.js','utf8').split("self.addEventListener('activate'")[0],/exercises\//)
})
test('offline Persian steps and full source instructions stay outside planner prompts',()=>{
 const prompt=promptFor({},plan)
 assert.equal(items.filter(m=>m.instructions.length).length,105)
 for(const m of items){
  assert.equal(m.steps.length,3)
  assert.ok(m.steps.every(s=>/[آ-ی]/.test(s)))
  assert.ok(!prompt.includes(m.steps[0]))
  if(m.instructions.length)assert.ok(!prompt.includes(m.instructions[0]))
 }
})
