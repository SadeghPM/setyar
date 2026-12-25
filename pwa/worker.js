import {exerciseImage} from './images.js'
import {sync,read} from '../app/journal.js'
const root=new URL(self.registration.scope).pathname,prefix='setyar:'+root+':'
const cacheName=prefix+BUILD
const files=['/index.html','/app.js','/app.css','/0.webp','/1.webp','/2.webp','/Dastkhat-Variable.woff2','/favicon.svg','/manifest.webmanifest','/icon-192.png','/icon-512.png','/icon-180.png'].map(x=>root+x.slice(1))
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName)
 await Promise.all(files.map(async path=>{
  const response=await fetch(path,{cache:'reload'})
  if(!response.ok||response.redirected||(!path.endsWith('.html')&&response.headers.get('content-type')?.includes('text/html')))throw Error(path)
  await cache.put(path,response)
 }))
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
const cached=async path=>(await (await caches.open(cacheName)).match(path))||fetch(path)
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url)
 if(req.method!=='GET'||u.origin!==location.origin)return
 const image=exerciseImage(req,self.registration.scope)
 if(image){event.respondWith(image);return}
 if(req.mode==='navigate'&&(u.pathname===root||u.pathname===root+'index.html')){
  event.respondWith((async()=>{
   try{
    const r=await Promise.race([fetch(req),new Promise((_,reject)=>setTimeout(reject,3500))])
    if(r.status<500)return r
   }catch{}
   return cached(root+'index.html')
  })())
 }else if(files.includes(u.pathname))event.respondWith(cached(u.pathname))
})
self.addEventListener('sync',event=>{
 if(event.tag==='setyar-journal')event.waitUntil((async()=>{
  if(!(await read())?.dirty)return
  await sync()
  for(const client of await self.clients.matchAll())client.postMessage('journal-updated')
 })())
})
