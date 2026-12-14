import {useEffect,useState} from "react"
import {CheckCircle2,Library,MapPin,Clock3,ArrowRight} from "lucide-react"
import {config,post} from "./browser.ts"
import type {Order,Receipt} from "./protocol.ts"
import {matches,uuid} from "./protocol.ts"
import {sites,clock,money,catalog} from "./catalog.ts"
import type {Item,Site} from "./catalog.ts"
import {Header,Modal,Gear,NetworkLinks} from "./components.tsx"
export type Access={session:string,key:string,order?:Order,lookup?:Order}
export function Desk(){
 const site=config.site as Site,s=sites[site]
 const [access,setAccess]=useState<Access|undefined>(()=>JSON.parse(sessionStorage.getItem("kit-desk")||"null"))
 const [items,show]=useState<Item[]>([]), [msg,say]=useState(""), [receipt,confirm]=useState<Receipt>(), [kind,edit]=useState(""),[busy,wait]=useState(false)
 const send=(type:string,data={})=>window.opener?.postMessage({type,site,...data},config.origins.hub)
 const refresh=async(a:Access)=>{
   const q=await post("/api/quote",{session:a.session})
   show(q.items)
 }
 const check=async(a:Access,o:Order)=>{
   const {receipt:r}=await post("/api/lookup",{session:a.session,request:o.request})
   if(!r||!matches(o,r)){say("No matching receipt yet. Check again before doing anything else.");send("uncertain");return}
   confirm(r);send("receipt",{receipt:r});say("")
 }
 useEffect(()=>{
   function connect(e:MessageEvent){
    if(e.source!==window.opener||e.origin!==config.origins.hub||e.data?.type!=="connect"||e.data.site!==site)return
    const a=e.data.access
    if(!uuid(a?.session)||!a.key)return
    sessionStorage.setItem("kit-desk",JSON.stringify(a))
    setAccess(a)
   }
   addEventListener("message",connect)
   send("ready")
   return ()=>removeEventListener("message",connect)
 },[])
 useEffect(()=>{
   if(!access)return
   refresh(access).catch(e=>say(String(e)))
   if(access.lookup)check(access,access.lookup).catch(e=>say(String(e)))
 },[access])
 const order=access?.order
 async function change(){
   if(!access||busy)return
   const i=items.find(x=>x.id===(kind==="loan"?"PC-AD-01":"PC-PJ-03"))!
   wait(true)
   try{
    await post("/api/change",{session:access.session,key:access.key,version:i.version,kind})
    await refresh(access)
    say("Inventory updated. Return to KitRelay and recheck availability.")
    send("changed")
   }catch(e){say(String(e))}finally{wait(false);edit("")}
 }
 async function book(){
  if(!access||!order||busy)return
  wait(true);send("writing",{request:order.request})
  const a={...access,order:undefined,lookup:order}
  sessionStorage.setItem("kit-desk",JSON.stringify(a))
  try{
   const {receipt:r}=await post("/api/reserve",{session:access.session,key:access.key,order},4500)
   if(!matches(order,r))throw Error("Receipt mismatch")
   await check(a,order)
   await refresh(a)
  }catch(e){
   if(String(e).includes("Expired quote")){say("Expired quote. Return to KitRelay to recheck.");send("stale");sessionStorage.removeItem("kit-desk");setAccess(undefined)}
   else{say("Result unknown. Check the original request.");send("uncertain");setAccess({...a,lookup:undefined})}
  }finally{wait(false)}
 }
 const current=items.length?items:!access?catalog(site):[]
 const offered=order?.parts.map(p=>items.find(i=>p.id===i.id&&p.version===i.version&&p.fee===i.fee&&i.stock))
 const promo=current.find(i=>i.id==="PC-PJ-03")?.fee===5800
 return <><Header/><section className="desk">
  <div className="row"><h1>{s.name}</h1><span className="tile"><Library/></span></div>
  <p className="sub"><MapPin/>{s.place} · {s.categories}</p>
  <p><Clock3/>Jan 15 · Pickup {clock(s.pickup)} · Return {clock(s.drop)}</p>
  {!access&&<p className="notice">Read-only sample catalog. Open this desk from an approved KitRelay session to check live availability.</p>}
  {msg&&<div role="status" className="notice">{msg}{msg.startsWith("Inventory updated")&&<div><button className="link" onClick={()=>window.close()}>Return to KitRelay <ArrowRight/></button></div>}</div>}
  {receipt?<section className="box receipt"><h2><CheckCircle2/>Confirmed · {money(receipt.total)}</h2>
   <p>Demo receipt <b>{receipt.number}</b></p>
   {receipt.items.map(i=><p key={i.id}>{i.name} · {money(i.fee)}</p>)}
   <small>{new Date(receipt.at).toLocaleString("en-GB")} · Revision {receipt.revision}</small>
   <button className="primary" onClick={()=>window.close()}>Return to KitRelay <ArrowRight/></button></section>:
   order&&<section className="box"><h2>Review this reservation</h2><p>Revision {order.revision} · {order.date} · {clock(order.pickup)} – {clock(order.drop)}</p>
    {order.parts.map(i=><p key={i.id}>{i.id} · v{i.version} · {money(i.fee)}</p>)}
    <p>Confirming takes all listed items out of this demo inventory together.</p>
    {offered?.every(Boolean)?<button className="primary" disabled={busy} onClick={book}>Confirm {money(order.total)} at {s.name}</button>:<p>Checking versions. If these are out of date, close this desk and recheck.</p>}
    <button className="link" disabled={busy} onClick={()=>{send("declined");sessionStorage.removeItem("kit-desk");window.close()}}>Decline</button></section>}
  {access&&site==="photo"&&!order&&!access.lookup&&<div className="box"><h3>Change this demo</h3><p>Only the current session is affected.</p><div className="actions">
    <button className="primary" disabled={!items.find(i=>i.id==="PC-AD-01")?.stock} onClick={()=>edit("loan")}>Simulate walk-in loan</button>
    <button className="secondary" disabled={!items.find(i=>i.id==="PC-PJ-03")?.stock} onClick={()=>edit("discount")}>{promo?"Restore ¥65 price":"Discount projector to ¥58"}</button>
   </div></div>}
  {kind&&<Modal title={kind==="loan"?"Lend the HDMI adapter?":"Update the projector price?"} close={()=>edit("")}>
    <p>{kind==="loan"?"PC-AD-01 · 1 available → 0. Any earlier quote becomes invalid.":"PC-PJ-03 · "+(promo?"¥58 → ¥65":"¥65 → ¥58")+". The price version will change."}</p>
    <button className="primary" disabled={busy} onClick={change}>Confirm change</button></Modal>}
  <section className="box"><div className="row"><h2>Inventory</h2>{access&&<button className="link" onClick={()=>refresh(access).catch(e=>say(String(e)))}>Refresh</button>}</div>
   {current.map(i=><Gear key={i.id} item={i} extra={<small className={i.stock?"":"error"}>{i.stock+" available · v"+i.version+" · "+(i.readAt?new Date(i.readAt).toLocaleTimeString("en-GB"):"Sample")}</small>}/>)}
  </section>
  {access&&<small>Session {access.session.slice(0,8)} · No deposit · Demo only</small>}
  <NetworkLinks site={site}/>
 </section></>
}