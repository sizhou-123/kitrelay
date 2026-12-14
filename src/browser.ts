import {keys,sites,clock,eventDay} from "./catalog.ts"
import type {Need,Item,Site} from "./catalog.ts"
import {solve,valid,conflicts} from "./solver.ts"
import type {Plan} from "./solver.ts"
import type {Context,Order,Receipt} from "./protocol.ts"
// The upstream browser engine and both action registries stay unmodified.
// @ts-ignore browser-only ESM asset
import {Engine} from "/runtime/engine.js"
export const config:Context=JSON.parse(document.getElementById("config")!.textContent!)
export async function post(url:string,body:unknown,ms=6000){
 const res=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},credentials:"omit",body:JSON.stringify(body),signal:AbortSignal.timeout(ms)})
 const data=await res.json()
 if(!res.ok)throw Error(data.error||"Service unavailable")
 return data
}
export type Room={session:string,keys:Record<Site,string>,plan:string,revision:number,need:Need,allowed:Site[],selected?:Plan,receipts:Receipt[],pending?:Order,saved?:Plan}
export type Report={quotes:Item[],unknown:Site[],hints:string[],trace:string[],duration:number,calls:number,tokens:number,advice:string}
const property=(values:string[])=>({type:"string",enum:values})
async function ask(system:string,input:string,fields:Record<string,unknown>){
 const data=await post("/inference/chat/completions",{messages:[{role:"system",content:system+" Reply in JSON. /no_think"},{role:"user",content:input}],
 response_format:{type:"json_schema",json_schema:{name:"answer",strict:true,schema:{type:"object",properties:fields,required:Object.keys(fields),additionalProperties:false}}}},22000)
 const result=JSON.parse(data.choices[0].message.content.replace(/<think>[\s\S]*?<\/think>/g,"").trim())
 return {result,tokens:data.usage.total_tokens as number}
}
export async function interpret(text:string){
 const {result}=await ask("Extract the audience size and maximum spend in yuan for a film screening. Use 0 if unknown.",text.slice(0,800),
 {people:{type:"integer",minimum:0,maximum:999},yuan:{type:"integer",minimum:0,maximum:100000}})
 const audience=text.match(/(\d+)\s*(?:people|guests|persons?|students?|人)/i)
 const max=text.match(/(?:budget(?: of| is)?|at most|up to|under|maximum(?: of)?|不超过|预算|上限)\s*[¥￥]?\s*(\d+(?:\.\d{1,2})?)/i)
 const video=/(?:usb[ -]?c.{0,16}(?:video|display|视频)|dp alt mode)/i.test(text)&&!/(no|not|without|不支持|不能).{0,18}(?:video|display|视频)/i.test(text)
 const audio=/(?:headphone|3\.5|耳机)/i.test(text)&&!/(no|without|没有).{0,10}(?:headphone|3\.5|耳机)/i.test(text)
 return {people:Number(audience?.[1]??result.people)||0,budget:max?Math.round(Number(max[1])*100):0,video,audio,
  missing:[!audience&&"Confirm attendance",!max&&"Set a firm spending limit",!video&&"Does USB-C support video?",!audio&&"Is there a headphone jack?"].filter(Boolean).join(" · ")}
}
type Chat={tools:{function:{name:string}}[],messages:{role:string,name?:string,content:string}[]}
function action(name:string,args:unknown){
 return {id:"call_"+crypto.randomUUID(),type:"function",function:{name,arguments:JSON.stringify(args)}}
}
const answer=(content:string)=>({content,toolCalls:[]})
const peers=Object.fromEntries(keys.map(s=>[sites[s].network,s])) as Record<string,Site>
export async function search(room:Room,progress:(s:string)=>void):Promise<Report>{
 const start=performance.now(), engine=new Engine(), {origins}=config
 const {allowed,need,session,selected}=room
 const report:Report={quotes:[],unknown:[],hints:[],trace:[],duration:0,calls:0,tokens:0,advice:""}
 let audited=false,calls=0,closed=false,modelError=""
 const until=Date.now()+45000
 const check=()=>{if(closed||Date.now()>until)throw Error("Search timed out. No reservation was sent.")}
 const count=(name:string)=>{check();if(++calls>12)throw Error("12-call limit reached");report.trace.push(name)}
 const tick=(name:string)=>{count(name);progress(name)}
 const trusted=allowed.filter(s=>keys.includes(s))
 if(!trusted.length)throw Error("Allow at least one desk to check stock.")
 async function recommend(prompt:string,lines:string[]){
  check()
  try{
   const {result,tokens}=await ask(prompt,lines.map((x,i)=>String(i+1)+". "+x).join("\n"),{choice:property(lines.map((_,i)=>String(i+1)))})
   check()
   const choice=lines[Number(result.choice)-1]
   if(!choice)throw Error("Invalid model choice")
   report.tokens+=tokens;report.calls++
   return choice
  }catch(e){modelError=String(e);throw e}
 }
 engine.onConsent=async({peerOrigin}:any)=>trusted.some(s=>new URL(origins[s]).host===peerOrigin)?"allow":"decline"
 await engine.loadTop()
 const top=engine.top
 if(top.network.name!=="kitrelay_hub"||top.llm.baseUrl!==origins.hub+"/inference")throw Error("Unexpected hub network or model route")
 const calculate=()=>{
    const result=solve(report.quotes,need,selected,room.receipts.flatMap(r=>r.items))
    audited=true
    return {projectors:report.quotes.filter(i=>i.role==="projector"&&!conflicts(i,need).length).map(i=>i.id),plans:result.options.map(p=>p.key),minimum:result.minimum}
 }
 ;(window as any).kitCheck=(name:string)=>{count(name);return calculate()}
 const resolve=engine.resolveRemote.bind(engine)
 const seen=new Set<Site>()
 engine.resolveRemote=async(url:string,chain:string[],...rest:any[])=>{
    check()
    const site=trusted.find(k=>url===origins[k]+"/"+sites[k].network)
    if(!site||chain.length!==1||seen.has(site))throw Error("Unapproved, nested or repeated desk")
    seen.add(site)
    try{
     const remote=await resolve(url,chain,...rest)
     if(remote.network.name!==sites[site].network||remote.llm.baseUrl!==top.llm.baseUrl||remote.bundleUrl)throw Error("Unexpected peer definition")
     const id=url+"#read_inventory",entry=engine.actions.entries.get(id)
     if(entry?.effect!=="read"||entry.availability!=="bridge")throw Error("No public read action")
     const execute=entry.execute
     const correlation=crypto.randomUUID()
     const spec=sites[site]
     const args={session,correlation,date:eventDay,category:spec.categories,window:clock(spec.pickup)+"–"+clock(spec.drop)+" UTC+8"}
     let items:Item[]=[]
     entry.execute=async(a:unknown,ctx:unknown)=>{
       count(spec.network+".read_inventory")
       const result=await execute(a,ctx)
       check()
       if(result?.site!==site||result.session!==session||result.correlation!==correlation||!Array.isArray(result.items)||
       !result.items.length||result.items.length>32||!result.items.every((i:Item)=>valid(i,site)&&Math.abs(Date.now()-i.readAt)<60000)||
       new Set(result.items.map((i:Item)=>i.id)).size!==result.items.length)throw Error("Invalid quote")
       items=result.items
       return result
     }
     remote.llm.chat=async({tools,messages}:Chat)=>{
       check()
       if(!messages.some(m=>m.role==="tool")){
         tick(spec.network)
         if(!tools.some(t=>t.function.name==="website_read_inventory"))throw Error("Unavailable desk action")
         return {content:"",toolCalls:[action("website_read_inventory",args)]}
       }
       if(!items.length)return answer("No verified stock")
       const available=items.filter(i=>i.stock&&conflicts(i,need).length===0)
       const suggestion=available.length?await recommend("Recommend the most useful single item for a screening. Need HDMI video from USB-C or 3.5 mm audio. Prefer a classroom projector, a powered speaker, or an HDMI adapter available for more than four hours.",
         available.map(i=>i.id+" "+i.name+" · "+i.cable+(i.seats?" · "+i.seats+" seats":""))):"No matching item for this setup"
       report.hints.push(spec.name+" · "+suggestion)
       report.quotes.push(...items)
       return answer(suggestion)
     }
     return remote
    }catch(e){report.trace.push(site+" · "+String(e));throw e}
 }
 // Constrain the small model to evidence-backed recommendations. The browser
 // owns tool order, arguments and the user's list of permitted origins.
 top.llm.chat=async({tools,messages}:Chat)=>{
   check()
   const names=tools.map(t=>t.function.name),results=messages.filter(m=>m.role==="tool")
   const call=(name:string,args:object)=>{
     if(!names.includes(name))throw Error("Network missing "+name+" in "+names.join(", "))
     return action(name,args)
   }
   const issue=(...toolCalls:unknown[])=>({toolCalls,content:""})
   if(names.includes("cross_site_scout")){
    if(!results.length){tick("kit_concierge");return issue(call("cross_site_scout",{request:"Check approved equipment desks for "+eventDay}))}
    if(results.length===1)return issue(call("compatibility_budget_auditor",{request:selected?"Review revised offers":"Validate proposed equipment"}))
    if(!audited)throw Error("No verified audit. "+results.at(-1)?.content.slice(0,220))
    const {options,rejected,shortfall}=solve(report.quotes,need,selected,room.receipts.flatMap(r=>r.items))
    const tips=options.length?[
     "Check the video path before pickup. "+options[0].video.join(" → "),
     "Keep audio on a separate cable. "+options[0].audio.join(" → "),
     "Collect in this order. "+options[0].stops.map(s=>sites[s].name).join(" → ")]:[
     ...(shortfall?["The cheapest compatible kit exceeds the budget."]:[]),...rejected.map(r=>r.item.id+" · "+r.reasons.join(", ")),
     "Check all required equipment desks and laptop outputs."]
    report.advice=await recommend("Pick the most useful fact to explain this screening plan. Prioritize "+(selected?"any broken connection or cost issue.":"the connection path."),tips)
    return answer(report.advice)
   }
   if(names.includes("website_verify_kit_constraints")){
    if(results.length)return answer("Audit complete")
    tick("compatibility_budget_auditor")
    return issue(call(selected?"website_replan_min_disruption":"website_verify_kit_constraints",{}))
   }
   if(results.length){
    for(const r of results)if(!report.quotes.some(q=>q.site===peers[r.name!]))report.trace.push((r.name||"desk")+" · "+r.content.slice(0,170))
    return answer("Only verified offers are attached.")
   }
   tick("cross_site_scout")
   let order=trusted
   if(trusted.length>1){
    const priority=await recommend("Which desk should we check first to find "+(selected?"a replacement for a USB-C video adapter?":"a classroom projector for a screening?"),
       trusted.map(k=>sites[k].network+" · "+sites[k].categories))
    const first=trusted.find(k=>priority.startsWith(sites[k].network))!
    order=[first,...trusted.filter(k=>k!==first)]
    report.trace.push("Scout priority · "+sites[first].name)
   }
   return issue(...order.map(k=>{
     const s=sites[k]
     if(top.network.getLink(s.network)!==origins[k]+"/"+s.network)throw Error("Invalid link for "+k)
     return call(s.network,{request:eventDay+" · "+clock(s.pickup)+"–"+clock(s.drop)+" UTC+8 · "+s.categories})
   }))
 }
 let timer=0
 try{
   await Promise.race([engine.runTurn("Check approved desks and validate this screening."),new Promise((_,reject)=>{timer=window.setTimeout(()=>reject(Error("45 second search limit")),45000)})])
   if(modelError)throw Error(modelError)
   if(!audited||!report.calls)throw Error("No verified result")
   report.unknown=keys.filter(k=>!report.quotes.some(i=>i.site===k))
   report.duration=Math.round(performance.now()-start)
   return report
 }finally{closed=true;clearTimeout(timer)}
}
export async function saveChecked(revision:number,save:()=>void){
 const engine=new Engine()
 await engine.loadTop()
 ;(window as any).kitSave=(rev:number)=>{if(rev!==revision)throw Error("Revision changed");save();return {revision,booked:false}}
 const plan=engine.actions.prepare({kind:"action",action:location.origin+"/kitrelay_hub#save_plan",arguments:{revision}})
 const response=await engine.actions.execute(plan,async()=>true,crypto.randomUUID())
 if(response?.[0]?.status!=="succeeded")throw Error("Could not save on this device")
}