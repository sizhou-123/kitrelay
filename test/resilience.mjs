import {base,launch,inspect} from "./launch.mjs"
import assert from "node:assert/strict"
import fs from "node:fs"
const browser=await launch()
const context=await browser.newContext({ignoreHTTPSErrors:true})
context.setDefaultTimeout(12000)
const results=[],save=s=>{results.push(s);console.log(s)}
const page=await context.newPage()
const requests=[]
page.on("request",r=>requests.push(r.url()))
const click=name=>page.getByRole("button",{name,exact:true}).click()
const selected=async(p)=>p.locator('[data-testid=price]').filter({hasText:"¥95 /"}).waitFor()
try{
 await page.goto(base)
 await page.locator("textarea").fill("Plan a Friday screening for 30 people with a maximum budget of ¥100. My laptop supports USB-C video and has a headphone jack.")
 await click("Review details")
 await page.getByText("Choose your equipment desks").waitFor()
 assert.equal(await page.getByLabel("Budget (¥)",{exact:true}).inputValue(),"100")
 assert.equal(await page.getByLabel("People",{exact:true}).inputValue(),"30")
 assert(await page.getByLabel("USB-C video").isChecked())
 save("Sample request parsed and shown for review")
 const checks=await page.evaluate(async()=>{
   const {RemoteRegistry}=await import("/runtime/remote.js")
   const {consumeAgentBudget}=await import("/runtime/runner.js")
   const url=location.origin,name="kitrelay_hub",r=new RemoteRegistry({})
   let cycle=""
   try{r.checkCycle([RemoteRegistry.keyOf(url,name)],url,name)}catch(e){cycle=String(e)}
   const policy={deadline:Date.now()+10000,maxAgentCalls:12,agentCalls:0}
   for(let i=0;i<12;i++)if(consumeAgentBudget(policy))throw Error("Early limit")
   return {cycle,over:consumeAgentBudget(policy)}
 })
 assert(checks.cycle&&checks.over)
 save("T08 · reference runtime stops cycle and thirteenth call")
 const photo=new URL(base);photo.port=String(+photo.port+3)
 const lib=new URL(base);lib.port=String(+lib.port+1)
 await page.route(lib.origin+"/agent-manifest.json",async route=>{
   const response=await route.fetch(),body=await response.json()
   body.llm_router.base_url=photo.origin+"/not-the-router"
   await route.fulfill({response,json:body})
 })
 await page.route(photo.origin+"/agent-manifest.json",async route=>{
  const response=await route.fetch(),body=await response.json()
  body.networks[0].name="wrong_network"
  await route.fulfill({response,json:body})
 })
 await click("Allow & find my kit")
 await selected(page)
 await page.getByText(/No verified offers from Photo Club/).waitFor()
 assert(!requests.some(r=>r.includes("not-the-router")||r===photo.origin+"/api/quote"))
 save("T08/T13 · refused wrong network and ignored peer router override")
 await page.unrouteAll({behavior:"wait"})
 await page.route(photo.origin+"/**",r=>r.abort())
 await click("Recheck availability")
 await page.getByRole("status").waitFor({state:"hidden"})
 await page.getByText(/No verified offers from Photo Club/).waitFor()
 await selected(page)
 save("T14 · offline desk marked unknown, other two desks available")
 await page.unrouteAll({behavior:"wait"})
 await page.route("**/inference/chat/completions",r=>r.fulfill({status:503,json:{error:"Test outage"}}))
 await click("Recheck availability")
 await page.getByText(/Test outage/).waitFor()
 assert.equal(await page.locator('[data-testid=price]').count(),0)
 assert(!requests.some(r=>r.endsWith("/api/reserve")))
 save("T14 · unavailable model stops booking")
 await page.unrouteAll({behavior:"wait"})
 await click("New demo");await click("Start new demo")
 await page.locator("textarea").fill("A screening for 30 people, USB-C, about 100 yuan.")
 await click("Review details")
 await page.getByText(/Set a firm spending limit/).waitFor()
 assert(!(await page.getByLabel("USB-C video").isChecked()))
 save("Ambiguous spend and USB-C ask for clarification")
 fs.writeFileSync("evidence/resilience.json",JSON.stringify({base,browser:browser.version(),time:new Date().toISOString(),results},null,2))
}catch(e){
 console.log(e.message.slice(0,400),e.stack?.split("\n").slice(-2))
 console.log((await page.locator("body").innerText()).slice(0,490).replaceAll("\n"," "))
 process.exitCode=1
}finally{await browser.close()}