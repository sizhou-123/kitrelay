import http from "node:http"
import https from "node:https"
import fs from "node:fs"
import {randomBytes,createHmac} from "node:crypto"
import {keys,sites} from "./src/catalog.ts"
import {publication,uuid} from "./src/protocol.ts"
import {openStore,must} from "./src/inventory.ts"
fs.mkdirSync(".local",{recursive:true})
const secure=process.argv.includes("--tls"),proto=secure?"https":"http"
const port=Number(process.env.PORT||(secure?8440:4170))
const hosts=["hub",...keys]
const origins=Object.fromEntries(hosts.map((s,i)=>[s,proto+"://127.0.0.1:"+(port+i)]))
const file=".local/secret"
if(!fs.existsSync(file))fs.writeFileSync(file,randomBytes(32),{flag:"wx"})
const secret=fs.readFileSync(file)
const proof=(site,id)=>createHmac("sha256",secret).update(site+"|"+id).digest("base64url")
const html=(context,bridge)=>'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><link rel="icon" href="data:,"><title>KitRelay · '+(context.site==="hub"?"Screening planner":sites[context.site].name)+'</title><link rel="stylesheet" href="/styles.css"></head><body><main id="root"></main><script type="application/json" id="config">'+JSON.stringify(context)+'</script><script type="module" src="'+(bridge?"/runtime/action-bridge.js":"/app.js")+'"></script></body></html>'
for(const [j,site] of hosts.entries()){
 const ctx={site,origins}, d=publication(ctx), db=j?openStore(site,".local/"+site+".sqlite"):null
 const published=new Map([["/agent-manifest.json",d.manifest],["/"+d.name+".network.json",d.network],["/"+d.name+".hocon",d.network],["/links.json",d.links]])
 async function handle(req,res){
  const reply=(data,code=200,type="application/json")=>{res.writeHead(code,{"Content-Type":type+"; charset=utf-8"});res.end(type==="application/json"?JSON.stringify(data):data)}
  res.setHeader("Cache-Control","no-store")
  res.setHeader("X-Content-Type-Options","nosniff")
  res.setHeader("Referrer-Policy","no-referrer")
  const self=origins[site], peers=keys.map(k=>origins[k]).join(" ")
  res.setHeader("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' "+(j?"":peers)+"; frame-src 'self' "+(j?"":peers)+"; frame-ancestors "+(j?origins.hub:"'none'")+"; base-uri 'none'; form-action 'self'")
  try{
   must(req.headers.host===new URL(self).host)
   const u=new URL(req.url,self), route=u.pathname
   if(req.method==="GET"){
    if(published.has(route)){res.setHeader("Access-Control-Allow-Origin","*");return reply(published.get(route))}
    if(route==="/"||route==="/index.html"||route==="/action-bridge.html")return reply(html(ctx,route.includes("bridge")),200,"text/html")
    if(/^\/runtime\/(generated\/)?[\w.-]+\.(js|mjs|txt)$/.test(route)||["/app.js","/styles.css","/site-actions.js"].includes(route)){
      const p=(route.startsWith("/runtime/")?"public":"dist")+route
      if(fs.existsSync(p))return reply(fs.readFileSync(p),200,route.endsWith("css")?"text/css":route.endsWith("txt")?"text/plain":"text/javascript")
    }
    return reply({error:"Not found"},404)
   }
   must(req.method==="POST"&&req.headers.origin===self&&req.headers["content-type"]==="application/json","Same-origin request required")
   let data=""
   for await(const c of req){data+=c;must(data.length<32768)}
   const body=JSON.parse(data)
   if(!j&&route==="/api/new"){
    const session=crypto.randomUUID()
    return reply({session,keys:Object.fromEntries(keys.map(k=>[k,proof(k,session)]))})
   }
   if(!j&&route==="/inference/chat/completions"){
    const {messages,response_format}=body
    must(Array.isArray(messages)&&messages.length===2&&messages.every(m=>typeof m.content==="string"&&m.content.length<2400))
    const schema=response_format?.json_schema?.schema
    must(schema?.type==="object"&&Object.keys(schema.properties).length<=6)
    try{
     const r=await fetch("http://127.0.0.1:18449/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({messages,response_format,model:"qwen3-0.6b",temperature:0,max_tokens:110,stream:false,chat_template_kwargs:{enable_thinking:false}}),signal:AbortSignal.timeout(20000)})
     if(!r.ok)throw Error()
     const v=await r.json()
     return reply({choices:v.choices,usage:v.usage,model:"qwen3-0.6b"})
    }catch{return reply({error:"Local Qwen is unavailable. Start the model and try again."},503)}
   }
   must(db&&uuid(body.session))
   const {session,request,correlation}=body
   if(route==="/api/quote")return reply({session,site,correlation,items:db.quote(session)})
   if(route==="/api/lookup"){must(uuid(request));return reply({receipt:db.lookup(session,request)})}
   must(body.key===proof(site,session),"Open this desk from your planner to make a change.")
   if(route==="/api/change")return reply(db.change(session,body.kind,body.version))
   if(route==="/api/reserve"){
    must(body.order?.session===session)
    const receipt=db.reserve(body.order)
    return reply({receipt})
   }
   reply({error:"Not found"},404)
  }catch(e){reply({error:e.message},409)}
 }
 const srv=secure?https.createServer({cert:fs.readFileSync(".local/cert.pem"),key:fs.readFileSync(".local/key.pem")},handle):http.createServer(handle)
 srv.listen(port+j,"127.0.0.1",()=>console.log(site,origins[site]))
}