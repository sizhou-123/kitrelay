import {useState,useEffect,useRef} from "react"
import type {ReactNode} from "react"
import {Cable,CheckCircle2,RotateCcw,LockKeyhole,LockKeyholeOpen,Projector,Speaker,ChevronDown,ArrowRight,CalendarDays,Clock3,Boxes,ExternalLink,MapPin,X} from "lucide-react"
import {sites,clock,money} from "./catalog.ts"
import type {Item,Site} from "./catalog.ts"
import type {Plan} from "./solver.ts"
import {config} from "./browser.ts"
export function Header({reset}:{reset?:()=>void}){
 return <header><div className="wide bar">
  <div className="brand"><span className="mark"><Cable size={23}/></span>KitRelay</div>
  <div className="tag"><i/>Demo inventory · No real booking</div>
  {reset?<button className="link" onClick={reset}><RotateCcw/>New demo</button>:<span/>}
 </div></header>
}
export function Modal({title,children,close}:{title:string,children:ReactNode,close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{ref.current?.showModal()},[])
 return <dialog ref={ref} onCancel={close}><div className="row"><h2>{title}</h2><button className="icon" onClick={close} aria-label="Close"><X/></button></div>{children}</dialog>
}
export function Gear({item,lock,toggle,extra}:{item:Item,lock?:boolean,toggle?:()=>void,extra?:ReactNode}){
 const Icon={projector:Projector,adapter:Cable,speaker:Speaker}[item.role]
 const [expanded,set]=useState(false)
 const spec=sites[item.site]
 return <div className="gear">
  <div className="row">
   <button className="gearbutton" onClick={()=>set(!expanded)} aria-expanded={expanded}>
    <span className={"tile "+item.role}><Icon size={21}/></span><span><strong>{item.name}</strong><small>{spec.name} · {item.id}</small></span><ChevronDown className={expanded?"turned":""}/></button>
   {toggle&&<button className="icon" aria-label={(lock?"Unlock ":"Lock ")+item.name} title={lock?"Unlock":"Lock"} onClick={toggle}>{lock?<LockKeyhole color="#2350cf"/>:<LockKeyholeOpen/>}</button>}<b>{money(item.fee)}</b>
  </div>
  {expanded&&<div className="spec">
   <strong>{item.stock?"In stock · "+item.stock:"Out on loan"} · v{item.version}</strong> · {item.readAt?new Date(item.readAt).toLocaleTimeString("en-GB"):"Demo quote"}<br/>
   {item.role!=="adapter"&&<>{item.power} {item.role==="projector"?"ANSI lm":"W"} · Up to {item.seats} people<br/></>}
   {item.inputs.join(" / ")} {item.outputs.length?" → "+item.outputs.join(" / "):""} · {item.cable}<br/>
   Fri {clock(item.start)} – Sat {clock(item.end)} · Max {item.maxMinutes} min<br/>
   <MapPin/>{spec.place} · {clock(spec.pickup)} → {clock(spec.drop)}
  </div>}{extra}
 </div>
}
export function Schedule({stops}:{stops:Site[]}){
 return <div className="schedule"><h3>Pickup &amp; return</h3>
 <div className="times title"><span>Location</span><span>Pick up</span><span>Return</span></div>
 {stops.map(k=><div className="times" key={k}><div>{sites[k].name}<small>{sites[k].place}</small></div><span>{clock(sites[k].pickup)}</span><span>{clock(sites[k].drop)}</span></div>)}
 <small>Return in reverse order from 22:00. Allow 10 minutes per stop.</small></div>
}
export function Calendar(){
 return <div className="calendar"><p><CalendarDays/>Fri, Jan 15, 2027</p><p><Clock3/>19:00 – 21:00 · UTC+8</p><small>Demo date · Setup 18:00 · Pack up by 22:00</small></div>
}
export function Flow({p,broken=false}:{p:Plan,broken?:boolean}){
 return <div className={"flow "+(broken?"broken":"")}>
  {[p.video,p.audio].map((path,i)=><div key={i}><span className="signal">{i?"Audio":"Video"}</span>
    {path.map((a,j)=><span className={"node "+(!i&&broken&&j===1?"lost":"")} key={j}>{!!j&&<ArrowRight/>}{a}</span>)}
    {i||!broken?<CheckCircle2/>:<X/>}</div>)}
 </div>
}
export function DeskLink({site,open}:{site:Site,open:()=>void}){
 return <button className="link" onClick={open}><Boxes/>{sites[site].name}<ExternalLink/></button>
}
export function NetworkLinks({site}:{site:Site|"hub"}){
 return <p><a target="_blank" rel="noreferrer" href={config.origins[site]+"/agent-manifest.json"}>{site==="hub"?"KitRelay":sites[site].name} manifest ↗</a></p>
}