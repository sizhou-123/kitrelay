import {launch,base} from "../test/launch.mjs"
import {spawn} from "node:child_process"
import {once} from "node:events"
import {mkdirSync} from "node:fs"
import {setTimeout as sleep} from "node:timers/promises"
mkdirSync("demo",{recursive:true})
const browser=await launch()
const ctx=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:1600,height:900},reducedMotion:"reduce"})
ctx.setDefaultTimeout(13000)
await ctx.addInitScript(()=>{
 addEventListener("DOMContentLoaded",()=>{
  document.body.style.zoom="0.9"
  const cursor=document.createElement("div")
  cursor.style.cssText="position:fixed;z-index:99999;width:28px;height:28px;background:#ffc53773;border:2px solid #ed9a00;border-radius:50%;pointer-events:none;left:-80px;top:-80px"
  document.body.append(cursor)
  addEventListener("pointermove",e=>{cursor.style.left=e.clientX/.9-14+"px";cursor.style.top=e.clientY/.9-14+"px"})
  addEventListener("pointerdown",()=>{cursor.style.background="#ff9b22de";setTimeout(()=>cursor.style.background="#ffc53773",380)})
 })
})
const page=await ctx.newPage()
let visible=page,frame=0,start=0,err
const button=(name,p=page)=>p.getByRole("button",{name,exact:typeof name==="string"})
const focus=async p=>{visible=p;await p.bringToFront()}
const at=async s=>{if(err)throw err;await sleep(Math.max(0,start+s*1000-performance.now()))}
async function click(locator){
 await locator.scrollIntoViewIfNeeded()
 await locator.hover()
 await sleep(450)
 await locator.click()
}
async function desk(label){
 const next=ctx.waitForEvent("page")
 await click(button(label))
 const p=await next
 await p.setViewportSize({width:1600,height:900})
 await p.waitForLoadState("domcontentloaded")
 await focus(p)
 return p
}
const top=async(p=page)=>p.evaluate(()=>scrollTo(0,0))
const capture=async()=>{
 let last
 for(;frame<880;frame++){
   await sleep(Math.max(0,start+frame*125-performance.now()))
   try{last=await visible.screenshot({type:"jpeg",quality:91,timeout:2000})}catch(e){if(!last)throw e}
   if(!ff.stdin.write(last))await once(ff.stdin,"drain")
 }
}
const ff=spawn("ffmpeg.exe",["-hide_banner","-loglevel","error","-y","-f","image2pipe","-framerate","8","-vcodec","mjpeg","-i","pipe:0","-an","-vf","fps=24,scale=1600:900:in_range=full:out_range=tv,format=yuv420p","-c:v","libx264","-threads","4","-preset","veryfast","-crf","17","-movflags","+faststart","demo/KitRelay-110s.mp4"],{stdio:["pipe","ignore","inherit"],windowsHide:true})
ff.stdin.on("error",e=>{err=e})
try{
 await page.goto(base)
 await button("Try a 30-person screening").waitFor()
 start=performance.now()
 const recording=capture().catch(e=>{err=e})
 await at(5);await click(button("Try a 30-person screening"))
 await at(12);await click(button("Allow & find my kit"))
 await page.locator('[data-testid=price]').waitFor()
 await at(20);await click(page.getByText("How it worked",{exact:true}))
 await page.evaluate(()=>scrollTo(0,document.body.scrollHeight))
 await at(27);await click(page.getByText("How it worked",{exact:true}));await top()
 await at(31);await click(page.getByText(/Excluded items/))
 await page.evaluate(()=>scrollTo(0,document.body.scrollHeight))
 await at(35);await click(button(/Short-loan adapter/));await page.evaluate(()=>scrollTo(0,document.body.scrollHeight))
 await at(40);await click(page.getByText(/Excluded items/));await top()
 await at(45);let d=await desk("Open Photo Club")
 await at(48);await click(button("Simulate walk-in loan",d))
 await at(51);await click(button("Confirm change",d))
 await d.getByText(/Inventory updated/).waitFor()
 await at(54);await focus(page)
 await click(button("Recheck availability"))
 await page.getByText(/The HDMI adapter is out on loan/).waitFor()
 await top()
 await at(64);await focus(d)
 await click(button("Discount projector to ¥58",d))
 await at(67);await click(button("Confirm change",d));await d.locator("dialog").waitFor({state:"detached"})
 await at(69);await focus(page);await click(button("Recheck availability"))
 await page.getByText("¥93",{exact:true}).first().waitFor()
 await at(73);await page.getByLabel("Sort options").hover();await page.getByLabel("Sort options").selectOption("price")
 await at(77);await page.getByLabel("Sort options").selectOption("change")
 await at(80);await click(button("Review reservations"))
 await button("Review at Library Media").waitFor()
 await at(84);d=await desk("Review at Library Media")
 await at(87);await click(button("Confirm ¥45 at Library Media",d))
 await d.getByText("Confirmed · ¥45",{exact:true}).waitFor()
 await at(90);await focus(page)
 await at(92);d=await desk("Review at Student Union")
 await at(95);await click(button("Confirm ¥50 at Student Union",d))
 await d.getByText("Confirmed · ¥50",{exact:true}).waitFor()
 await at(99);await focus(page)
 await page.getByText("Your kit is confirmed",{exact:true}).waitFor()
 await top()
 await at(104);await page.mouse.move(1375,585)
 await recording
 if(err)throw err
 console.log("Recorded",frame,"frames",Math.round(performance.now()-start),"ms")
}finally{
 ff.stdin.end()
 const [code]=await once(ff,"close")
 await browser.close()
 if(code)process.exitCode=code
}