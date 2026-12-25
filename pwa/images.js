// A separate cache survives shell updates. Image query strings contain content hashes.
export function exerciseImage(request,scope){
 const url=new URL(request.url),root=new URL(scope)
 if(request.method!=='GET'||url.origin!==root.origin||!url.pathname.startsWith(root.pathname))return
 if(!/^exercises\/\d+\.webp$/.test(url.pathname.slice(root.pathname.length)))return
 return serve(request,'setyar-images:'+root.pathname)
}
async function serve(request,name){
 let cache
 try{
  cache=await caches.open(name)
  const hit=await cache.match(request)
  if(hit)return hit
 }catch{}
 const response=await fetch(request)
 if(cache&&response.ok&&!response.redirected&&response.headers.get('content-type')?.split(';')[0]==='image/webp'){
  try{await cache.put(request,response.clone())}catch{}
 }
 return response
}
