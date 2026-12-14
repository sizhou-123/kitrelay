import {launch,base,inspect} from "./launch.mjs"
import {initial} from "../src/catalog.ts"
import {build} from "esbuild"
import {writeFileSync} from "node:fs"
import assert from "node:assert/strict"
const code=await build({entryPoints:["src/browser.ts"],bundle:true,format:"esm",external:["/runtime/*"],write:false})
const browser=await launch()
try{
 const runs=[]
 for(let i=0;i<Number(process.env.REPEATS||1);i++){
  const ctx=await browser.newContext({ignoreHTTPSErrors:true})
  const page=await ctx.newPage(), requests=[]
  inspect(page)
  page.on("request",r=>requests.push(r.url()))
  await page.route("**/app.js",r=>r.fulfill({contentType:"text/javascript",body:code.outputFiles[0].text}))
  await page.goto(base)
  const allowed=(process.env.DESKS||"library").split(",")
  const report=await page.evaluate(async({initial,allowed})=>{
    const api=await import("/app.js")
    const room={...await api.post("/api/new",{}),need:initial,allowed,receipts:[]}
    return api.search(room,()=>{})
  },{initial,allowed})
  const record={browser:browser.version(),time:new Date().toISOString(),duration:report.duration,modelCalls:report.calls,tokens:report.tokens,trace:report.trace,ids:report.quotes.map(i=>i.id),hints:report.hints,requests:requests.filter(u=>!u.includes("/runtime/"))}
  console.log(JSON.stringify({...record,requests:record.requests.filter(u=>u.endsWith("/api/quote"))}).slice(0,1250))
  assert(report.quotes.some(i=>i.id==="LIB-PJ-01"))
  assert(report.trace.includes("verify_kit_constraints"))
  if(!allowed.includes("photo"))assert(!requests.some(u=>u.includes(":8443")))
  runs.push(record)
  await ctx.close()
 }
 writeFileSync("evidence/engine-"+(process.env.DESKS?"multi":"library")+".json",JSON.stringify(runs,null,2))
}finally{await browser.close()}