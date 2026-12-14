import {useEffect,useRef,useState} from "react"
import {createRoot} from "react-dom/client"
import {ArrowRight,ArrowUpRight,CheckCircle2,ShieldCheck,CircleAlert,RefreshCw,Save,Sparkles,ChevronRight,LoaderCircle,Video,Library,AudioLines,Camera,ExternalLink,ArrowLeft,SlidersHorizontal,MapPin} from "lucide-react"
import {Header,Modal,Gear,Schedule,Calendar,Flow,DeskLink,NetworkLinks} from "./components.tsx"
import {Illustration} from "./illustration.tsx"
import {Desk} from "./desk.tsx"
import {config,search,interpret,post,saveChecked} from "./browser.ts"
import type {Report,Room} from "./browser.ts"
import {keys,sites,money,initial,clock} from "./catalog.ts"
import type {Need,Site} from "./catalog.ts"
import {solve} from "./solver.ts"
import type {Plan} from "./solver.ts"
import {matches,order} from "./protocol.ts"
import type {Order} from "./protocol.ts"

const icons={library:Library,union:AudioLines,photo:Camera}
const storage="kitrelay-demo-v1"
const sample="Plan a Friday screening for 30 people with a maximum budget of ¥100. My laptop supports USB-C video and has a headphone jack."
const identity=(p?:Plan)=>p?.items.map(i=>[i.id,i.version,i.fee].join(":")).join("/")
const initialRoom=():Room|undefined=>JSON.parse(localStorage.getItem(storage)||"null")||undefined
function Hub(){
 const [room,set]=useState<Room|undefined>(initialRoom), [report,display]=useState<Report>(),[busy,wait]=useState(""),[message,say]=useState(""),[dialog,ask]=useState("")
 const [form,input]=useState(""),[privateNote,note]=useState(""),[stale,invalidate]=useState(false),[reviewing,review]=useState(false),[approved,consent]=useState(false)
 const [active,choose]=useState(""),[deskOpen,mark]=useState(false)
 const target=useRef<HTMLHeadingElement>(null)
 const roomRef=useRef(room)
 function commit(next:Room){
  roomRef.current=next;localStorage.setItem(storage,JSON.stringify(next));set(next)
 }
 function patch(update:Partial<Room>){if(roomRef.current)commit({...roomRef.current,...update})}
 useEffect(()=>{function sync(e:StorageEvent){if(e.key===storage&&e.newValue){
   const value=JSON.parse(e.newValue)
   if(value.session===roomRef.current?.session){roomRef.current=value;set(value);display(undefined);review(false);consent(false);say("This demo changed in another window. Recheck the current quotes.")}
 }}addEventListener("storage",sync);return()=>removeEventListener("storage",sync)},[])
 async function begin(text=""){
  if(busy)return
  wait(text?"Reading your request":"Preparing your demo");say("")
  try{
   const parsed=text?await interpret(text):undefined
   const r:Room={...await post("/api/new",{}),plan:crypto.randomUUID(),revision:0,allowed:[...keys],receipts:[],need:parsed?{...initial,people:parsed.people,budget:parsed.budget,video:parsed.video,audio:parsed.audio}:initial}
   commit(r);if(parsed?.missing)say(parsed.missing)
  }catch(e){say(String(e))}finally{wait("")}
 }
 function reset(){
  localStorage.removeItem(storage);roomRef.current=undefined;set(undefined);display(undefined);invalidate(false);choose("");say("");note("");ask("");review(false);consent(false);input("")
 }
 const home=<><Header/><div className="wide landing">
   <div className="hero"><div className="copy">
    <span className="eyebrow"><Video/>Campus screening planner</span>
    <h1>One screening.<br/>A kit that works.</h1>
    <p>Find a projector, speaker and adapter across three campus desks. If a piece goes missing, see what you can keep and what it costs to switch.</p>
    <button className="primary big" disabled={!!busy} onClick={()=>begin()}>Try a 30-person screening <ArrowRight/></button>
    <small>¥100 budget · Jan 15 demo · No sign-in</small>
   </div><div className="scene"><Illustration/></div></div>
   <div className="prompt box"><label htmlFor="prompt"><Sparkles/>Plan your own screening</label>
    <div className="compose"><textarea id="prompt" maxLength={800} placeholder={sample} value={form} onChange={e=>input(e.target.value)}/>
    <button className="primary" disabled={!form.trim()||!!busy} onClick={()=>begin(form)}>Review details <ArrowRight/></button></div>
    <small>Only your request goes to local Qwen. Review details and choose desks before any inventory search.</small>
   </div>
   {(busy||message)&&<p role="status" className="notice">{busy||message}</p>}
  </div></>
 if(!room)return home
 const {need,receipts,allowed,selected,pending}=room
 const held=receipts.flatMap(r=>r.items)
 const current=report?solve(report.quotes,need,selected,held):undefined
 const valid=current?.options||[],pick=valid.find(p=>p.key===active)||valid[0]
 const fixed=(k:Site)=>receipts.some(r=>r.site===k)
 const finished=!!selected&&selected.items.every(i=>held.some(h=>i.id===h.id))
 const blocked=!!busy||deskOpen||!!pending||finished
 const changed=!!selected&&!!report&&!valid.some(p=>identity(p)===identity(selected))
 const broken=!!selected?.items[2]&&report?.quotes.some(i=>i.id===selected.items[2].id&&!i.stock)&&!held.some(i=>i.id===selected.items[2].id)
 function adjust(change:Partial<Need>){
   review(false);choose("");say("");patch({need:{...need,...change}})
 }
 async function run(preflight=false){
   if(!room||blocked||!allowed.length)return
   const snapshot=preflight?pick:(active&&pick?.key===active&&active!==selected?.key?pick:selected)
   wait("Opening approved desks");say("");review(false);consent(true);invalidate(true)
   try{
     const next=await search({...room,selected:snapshot},s=>wait(s.replaceAll("_"," ")))
     if(roomRef.current!==room)throw Error("Session changed. Check again.")
     const list=solve(next.quotes,need,snapshot,held).options
     const same=snapshot&&list.find(p=>identity(p)===identity(snapshot))
     const chosen=same||list[0]
     patch({revision:room.revision+1,selected:snapshot||chosen})
     choose(same?.key||"");display(next);invalidate(false)
     if(preflight&&same)review(true)
     else if(preflight)say("The quote changed. Review the latest options before continuing.")
     else if(!chosen&&!next.quotes.length)say("No verified offers. Check the approved desks and try again.")
     window.setTimeout(()=>target.current?.focus(),70)
   }catch(e){say(String(e));display(undefined)}
   finally{wait("")}
 }
 function open(k:Site,mode:"show"|"book"|"lookup"="show",existing?:Order){
   if(!room||!allowed.includes(k)||deskOpen)return
   const o=existing||(mode==="book"&&selected?order(k,selected.items.filter(i=>!held.some(h=>h.id===i.id)),room.session,room.plan,room.revision):undefined)
   const w=window.open(config.origins[k]+"/","_blank","popup,width=670,height=825")
   if(!w){say("Allow pop-ups for this planner, then try again.");return}
   mark(mode!=="show");say("")
   let started=false
   function finish(){
     removeEventListener("message",onMessage);clearInterval(poll);if(mode!=="show")mark(false)
   }
   function onMessage(e:MessageEvent){
     if(!room||roomRef.current?.session!==room.session||!roomRef.current?.allowed.includes(k)||e.source!==w||e.origin!==config.origins[k]||e.data?.site!==k)return
     const {type,receipt:r}=e.data
     if(type==="ready"){
       w?.postMessage({type:"connect",site:k,access:{session:room.session,key:room.keys[k],order:mode==="book"?o:undefined,lookup:mode==="lookup"?o:undefined}},config.origins[k])
     }else if(type==="changed"){
       invalidate(true);review(false);say("Inventory changed. Recheck availability before continuing.")
     }else if(type==="writing"&&o&&e.data.request===o.request){
       started=true;patch({pending:o});say("Waiting for "+sites[k].name+" to confirm…")
     }else if(type==="receipt"&&o&&matches(o,r)){
       const old=roomRef.current!.receipts
       if(!old.some(a=>a.request===o.request))patch({receipts:[...old,r],pending:undefined})
       say(sites[k].name+" verified · "+r.number);finish()
     }else if(type==="uncertain"){
       say("Result unknown. Check the original request before continuing.");finish()
     }else if(type==="stale"){
       patch({pending:undefined});invalidate(true);review(false);say("Quote expired. Recheck availability.");finish()
     }else if(type==="declined"){say(sites[k].name+" declined. Existing receipts are unchanged.");finish()}
   }
   addEventListener("message",onMessage)
   const poll=setInterval(()=>{if(w.closed){
     finish()
     if(started&&roomRef.current?.pending)say("Result unknown. Check the original request.")
     else if(mode==="book"&&!started)say("Desk closed. No confirmation received.")
   }},350)
 }
 const canRun=allowed.length>0&&Number.isInteger(need.people)&&need.people>0&&Number.isSafeInteger(need.budget)&&need.budget>=0
 const nextDesk=selected?.stops.find(k=>selected.items.some(i=>i.site===k&&!held.some(h=>h.id===i.id)))
 const selectedPrice=selected?.total??0
 const showing=finished?selected:pick
 const title=finished?"Your kit is confirmed":pending?"Check the last request":reviewing?"Review reservations":changed?"Your kit needs a change":report?"Your screening kit":"Plan your screening"
 const selectDesk=(k:Site)=>{patch({allowed:allowed.includes(k)?allowed.filter(x=>x!==k):keys.filter(x=>allowed.includes(x)||x===k)});review(false);display(undefined);consent(false)}
 const noteText=receipts.length?finished?"All desks confirmed":receipts.length+" of "+(selected?.stops.length||"?")+" desks confirmed · Kit incomplete":room.saved&&identity(pick??selected)===identity(room.saved)?"Saved · Not reserved":"Not reserved"
 return <><Header reset={()=>ask("reset")}/><div className="wide planner">
  <div className="heading"><div><h1 ref={target} tabIndex={-1}>{title}</h1><span>Friday screening · Demo {room.session.slice(0,6)}</span></div><div className={"status "+(finished?"success":"")}>{finished?<CheckCircle2/>:<CircleAlert/>}{noteText}</div></div>
  {(message||busy||deskOpen)&&<div className="notice" role="status">{busy?<><LoaderCircle className="spin"/>Checking · {busy}</>:message||"Your desk is open. Return after review."}</div>}
  <div className="work">
   <aside className="box controls">
    <h2><SlidersHorizontal/>Requirements</h2><Calendar/>
    <fieldset disabled={blocked||reviewing}><div className="pair">
      <label>People<input type="number" min="1" max="999" value={need.people||""} onChange={e=>adjust({people:+e.target.value})}/></label>
      <label>Budget (¥)<input type="number" min="0" step="0.01" value={need.budget<0?"":need.budget/100} onChange={e=>adjust({budget:e.target.value===""?-1:Math.round(+e.target.value*100)})}/></label>
    </div><h3>Laptop outputs</h3>
    <label className="check"><input type="checkbox" checked={need.video} onChange={e=>adjust({video:e.target.checked})}/>USB-C video</label>
    <label className="check"><input type="checkbox" checked={need.audio} onChange={e=>adjust({audio:e.target.checked})}/>3.5 mm headphone jack</label>
    <label className="private">Private note<input value={privateNote} maxLength={150} onChange={e=>note(e.target.value)} placeholder="This tab only"/></label>
    {need.locks.map(id=><button className="link" key={id} onClick={()=>adjust({locks:need.locks.filter(x=>x!==id)})}>Unlock {id}</button>)}
    </fieldset>
    {report&&<><hr/><h3>Approved desks</h3>{allowed.map(k=><DeskLink key={k} site={k} open={()=>open(k)}/>)}
    {!blocked&&!reviewing&&<button className="link" onClick={()=>{display(undefined);consent(false)}}>Change permissions <ChevronRight/></button>}</>}
   </aside>
   <section className="center">
   {!report&&!finished&&!pending?<section className="box">
    {room.saved&&<p className="notice">Saved plan · {money(room.saved.total)} · {room.saved.items.map(i=>i.name).join(" / ")}. Check the current quotes to continue.</p>} 
    <h2>Choose your equipment desks</h2>
    <p>Allow read-only checks for Jan 15. Each desk receives its time window, equipment category and random demo IDs. No private notes or payment details are sent.</p>
    {keys.map(k=>{const s=sites[k],Icon=icons[k];return <label key={k} className={"grant "+(allowed.includes(k)?"enabled":"")}>
      <span className="tile"><Icon/></span><span><b>{s.name}</b><small>{s.categories} · {clock(s.pickup)} – {clock(s.drop)}</small><small>{config.origins[k]}</small></span>
      <input type="checkbox" checked={allowed.includes(k)} disabled={blocked||fixed(k)} onChange={()=>selectDesk(k)}/></label>})}
    <button className="primary full" onClick={()=>run()} disabled={!canRun||blocked}>{approved||selected?"Recheck availability":"Allow & find my kit"}<ArrowRight/></button>
    <small>Reading a quote never reserves equipment.</small>
   </section>:<>
    {changed&&selected&&!finished&&<section className="box before">
      <h3>Previous kit · {money(selectedPrice)}</h3>
      <p>{broken?"The HDMI adapter is out on loan. Audio still works.":"Your previous selection no longer fits the verified quotes or requirements."}</p>
      {broken&&<Flow p={selected} broken/>}
    </section>}
    {stale&&report&&!busy&&!finished&&<p className="notice">These quotes need a new check. The old kit cannot be reserved.</p>}
    {report?.unknown.length&&!finished?<p className="notice">No verified offers from {report.unknown.map(k=>sites[k].name).join(", ")}. Results cover available desks only.</p>:null}
    {changed&&valid.length>0&&!reviewing&&!finished&&<section className="box compare">
     <div className="row"><h2>Compare options</h2><select aria-label="Sort options" value={need.priority} disabled={blocked} onChange={e=>adjust({priority:e.target.value as Need["priority"]})}><option value="change">Fewest changes</option><option value="price">Lowest price</option></select></div>
     <div className="choices">{valid.map(p=><button key={p.key} aria-pressed={p.key===pick?.key} onClick={()=>{choose(p.key);target.current?.focus()}}>
       <strong>{p.kept===2?"Keep both main items":p.items[2]?"Change equipment":"Switch to USB-C"}</strong>
       <b>{money(p.total)}</b><small>{p.stops.length} stops · Score {p.score.toFixed(3)}</small>
       <small>{p.items.map(i=>i.id).join(" · ")}</small>
     </button>)}</div></section>}
    {showing?<section className="box kit">
     <div className="row"><h2>{finished?"Confirmed items":"Equipment list"}</h2><b>{showing.stops.length} stops</b></div>
     <Flow p={showing}/>
     {showing.items.map(i=><Gear key={i.id} item={i} lock={need.locks.includes(i.id)}
       toggle={i.role!=="adapter"&&!blocked&&!reviewing&&!held.some(h=>h.id===i.id)?()=>adjust({locks:need.locks.includes(i.id)?need.locks.filter(x=>x!==i.id):[...need.locks,i.id]}):undefined}
       extra={held.some(h=>h.id===i.id)?<small className="ok">Confirmed</small>:null}/>)}
     <Schedule stops={showing.stops}/>
    </section>:!pending&&<section className="box"><h2>No complete kit yet</h2>
     {current?.shortfall?<p>The lowest compatible kit costs {money(current.minimum!)}. You are {money(current.shortfall)} short.</p>:<p>No compatible kit in the approved inventory. Check the desk permissions, locks and laptop outputs.</p>}
     {!need.video&&<p className="error">The video path needs USB-C video output.</p>}
     {!need.audio&&<p className="error">A 3.5 mm audio connection is required.</p>}
     {need.locks.length>0&&<p>Locked equipment is required. Unlock it manually to consider other options.</p>}
     {report?.quotes.map(i=><Gear key={i.id} item={i}/>)}</section>}
    {current&&<details className="box"><summary>Excluded items ({current.rejected.length})</summary>{current.rejected.map(({item,reasons})=><Gear key={item.id} item={item} extra={<small className="error">{reasons.join(" · ")}</small>}/>)}</details>}
   </>}
   </section>
   <aside className="right">
    <section className="box summary">
    {showing?<><div className="row"><h2>{finished?"Confirmed total":"Kit total"}</h2><span className="tag"><MapPin/>{showing.stops.length} stops</span></div>
     <div className="price" data-testid="price">{money(showing.total)} <span>/ {money(need.budget)}</span></div>
     <div className="meter"><i style={{width:(need.budget?Math.min(100,showing.total/need.budget*100):0)+"%"}}/></div>
     <p>{money(need.budget-showing.total)} remaining · No deposit</p>
     {changed&&selected&&!finished&&<div className="delta"><b>{showing.total>=selectedPrice?"+":"−"}{money(Math.abs(showing.total-selectedPrice))} · {showing.kept} of 2 main items kept</b>
      <p>Remove {selected.items.filter(i=>!showing.items.some(j=>i.id===j.id)).map(i=>i.name).join(", ")||"nothing"}.</p>
      <p>Add {showing.items.filter(i=>!selected.items.some(j=>i.id===j.id)).map(i=>i.name).join(", ")||"nothing"}.</p>
      <small>{selected.stops.length} → {showing.stops.length} stops · {showing.stops.map(k=>clock(sites[k].pickup)).join(" / ")}</small></div>}
     {reviewing&&!finished&&selected?.stops.map(k=><p key={k}>{sites[k].name} · {money(selected.items.filter(i=>i.site===k).reduce((s,i)=>s+i.fee,0))}{fixed(k)?" ✓":""}</p>)}
    </>:<><h2><ShieldCheck/>Before you borrow</h2><p>Check brightness, audio ports and the entire pickup window. Save a plan here, then confirm each reservation at its own desk.</p></>}
    {receipts.map(r=><div key={r.number} className="ticket"><b><CheckCircle2/>{sites[r.site].name} · {money(r.total)}</b><button className="link" disabled={deskOpen} onClick={()=>open(r.site,"lookup",orderFrom(r))}>{r.number}<ExternalLink/></button></div>)}
    {pending?<><p>Check the original request. No automatic retries.</p><button className="primary full" disabled={deskOpen} onClick={()=>open(pending.site,"lookup",pending)}>Check receipt</button></>:finished?<p className="ok">All items verified. Use the receipt links to check each desk.</p>:
     reviewing&&nextDesk?<><button className="primary full" disabled={blocked} onClick={()=>open(nextDesk,"book")}>Review at {sites[nextDesk].name}<ArrowUpRight/></button><button className="link" disabled={blocked} onClick={()=>review(false)}><ArrowLeft/>Back to plan</button></>:
     report?<><button className="primary full" disabled={!pick||blocked||stale} onClick={()=>run(true)}>Review reservations <ArrowRight/></button>
      <button className="secondary full" disabled={blocked||!canRun} onClick={()=>run()}><RefreshCw/>Recheck availability</button>
      {!receipts.length&&<button className="link" disabled={!pick||blocked||stale} onClick={()=>ask("save")}><Save/>Save plan</button>}
     </>:null}
    </section>
    {report&&allowed.includes("photo")&&!finished&&!pending&&!reviewing&&<div className="box demo"><h3>Try a stock change</h3><p>Lend the adapter or lower the backup projector price. Then recheck the kit here.</p><button className="link" disabled={blocked} onClick={()=>open("photo")}>Open Photo Club <ExternalLink/></button></div>}
    {report&&<details className="box how"><summary>How it worked</summary>
      <p>{report.duration} ms · {report.calls} model calls · {report.tokens} tokens</p><p>{report.advice}</p>
      <strong>Desk suggestions</strong>{report.hints.map(t=><small key={t}>{t}</small>)}<hr/><strong>Browser activity</strong>{report.trace.map((t,i)=><code key={i}>{t}</code>)}
      <NetworkLinks site="hub"/>{allowed.map(k=><NetworkLinks key={k} site={k}/>)}
      <small>Local Qwen ranks desk suggestions. Verified quotes and deterministic checks decide the kit.</small>
    </details>}
   </aside>
  </div>
  {dialog==="reset"&&<Modal title="Start a new demo?" close={()=>ask("")}><p>This clears the planner on this device. Existing desk reservations will stay in the original demo. Keep any receipt numbers you need.</p><button className="primary" disabled={deskOpen||!!busy} onClick={reset}>Start new demo</button></Modal>}
  {dialog==="save"&&pick&&<Modal title="Save this plan on this device?" close={()=>ask("")}>
   <p>{money(pick.total)} · Revision {room.revision}. No reservation will be made.</p>
   {pick.items.map(i=><p key={i.id}>{i.name} · v{i.version} · {money(i.fee)}</p>)}
   <button className="primary" onClick={async()=>{try{await saveChecked(room.revision,()=>patch({saved:pick,selected:pick}));say("Saved locally. Reopen this tab to recheck the plan.")}catch(e){say(String(e))}ask("")}}>Confirm save</button></Modal>}
 </div></>
}
function orderFrom(r:Order):Order{
 const {session,site,request,plan,revision,parts,total,date,pickup,drop}=r
 return {session,site,request,plan,revision,parts,total,date,pickup,drop}
}
createRoot(document.getElementById("root")!).render(config.site==="hub"?<Hub/>:<Desk/>)
