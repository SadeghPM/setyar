// Optional SINGLE-OWNER deployment. Protect the entire hostname with Cloudflare Access.
// The token check also prevents accidentally enabling anonymous access.
export default {
 async fetch(req,env){
  const u=new URL(req.url)
  if(u.pathname!=='/api/journal')return env.ASSETS.fetch(req)
  if(!env.JOURNAL_SECRET||req.headers.get('X-Setyar-Secret')!==env.JOURNAL_SECRET)
   return new Response('Access denied',{status:403})
  const headers={'Cache-Control':'private, no-store'}
  if(req.method==='GET'){
   const row=await env.DB.prepare('SELECT version,data FROM journal WHERE id=1').first()
   return Response.json(row||{version:0,data:null},{headers})
  }
  if(req.method!=='POST'||req.headers.get('content-type')!=='application/json')return new Response(null,{status:405})
  try{
   const {version,data}=await req.json()
   const doc=JSON.parse(data)
   if(!Number.isInteger(version)||!Array.isArray(doc.plan)||doc.plan.length!==3||!doc.weeks)throw Error()
   const result=await env.DB.prepare('INSERT INTO journal(id,version,data) VALUES(1,1,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data, version=journal.version+1 WHERE journal.version=?').bind(data,version).run()
   return Response.json({ok:!!result.meta.changes},{status:result.meta.changes?200:409,headers})
  }catch{return new Response(null,{status:400})}
 }
}
