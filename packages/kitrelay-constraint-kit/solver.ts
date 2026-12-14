import {keys, sites, eventDay} from "./catalog.ts"
import type {Need, Item,Site} from "./catalog.ts"
export type Plan={items:Item[],total:number,stops:Site[],score:number,changed:number,kept:number,video:string[],audio:string[],key:string}
const strings=(a:unknown)=>Array.isArray(a)&&a.every(s=>typeof s==="string"&&s.length>0&&s.length<65)
export function valid(i:Item,site:Site){
 return i&&keys.includes(site)&&i.site===site&&typeof i.id==="string"&&i.id.startsWith(sites[site].prefix+"-")&&/^[A-Z0-9-]{3,32}$/.test(i.id)&&
 ["projector","speaker","adapter"].includes(i.role)&&typeof i.name==="string"&&i.name.length>0&&i.name.length<100&&typeof i.cable==="string"&&
 strings(i.inputs)&&strings(i.outputs)&&i.inputs.length>0&&(i.role!=="adapter"||i.outputs.length>0)&&
 [i.fee,i.version,i.stock,i.power,i.seats,i.start,i.end,i.maxMinutes,i.readAt].every(n=>Number.isSafeInteger(n)&&n>=0)&&i.version>0&&i.fee<=1e8&&i.stock<=1&&i.start<i.end
}
export function conflicts(i:Item,n:Need){
 if(!valid(i,i.site))return ["Incomplete quote · needs verification"]
 const {pickup,drop}=sites[i.site], issues:string[]=[]
 if(!i.stock)issues.push("Out on loan")
 if(i.start>pickup||i.end<drop)issues.push("Outside pickup or return window")
 if(drop-pickup>i.maxMinutes)issues.push((drop-pickup)+" min needed · "+(drop-pickup-i.maxMinutes)+" min over limit")
 if(i.role!=="adapter"&&i.seats<n.people)issues.push("Seats "+i.seats+" of "+n.people)
 if(i.role==="projector"&&i.power<3000)issues.push(i.power+" ANSI lm · needs 3000")
 if(i.role==="speaker"&&i.power<30)issues.push(i.power+" W · needs 30 W")
 if(i.role==="speaker"&&(!n.audio||!i.inputs.includes("3.5 mm")))issues.push("No matching 3.5 mm audio path")
 if(i.role==="adapter"&&!i.inputs.includes("USB-C"))issues.push("Requires "+i.inputs.join(" / ")+" output")
 if(i.role!=="speaker"&&!n.video)issues.push("USB-C video output required")
 return issues
}
export function solve(quotes:Item[], n:Need, previous?:Plan, confirmed:Item[]=[]){
 if(!Number.isSafeInteger(n.budget)||n.budget<0||!Number.isInteger(n.people)||n.people<1||n.date!==eventDay||n.zone!=="Asia/Shanghai"||
 n.setup.join()!=="1080,1320"||n.show.join()!=="1140,1260")throw Error("Check audience, budget and fixed demo schedule.")
 const pool=[...quotes.filter(i=>!confirmed.some(x=>x.site===i.site&&x.id===i.id)),...confirmed.map(i=>({...i,stock:1}))]
 const rejected:{item:Item,reasons:string[]}[]=[], good:Item[]=[], plans:Plan[]=[]
 for(const item of pool){
  const reasons=conflicts(item,n)
  if(reasons.length)rejected.push({item,reasons})
  else good.push(item)
 }
 const locks=[...n.locks,...confirmed.map(i=>i.id)]
 for(const p of good.filter(i=>i.role==="projector"))
 for(const s of good.filter(i=>i.role==="speaker"))
 for(const a of [undefined,...good.filter(i=>i.role==="adapter")]){
   const direct=p.inputs.includes("USB-C")
   if(direct?!!a:!a||!a.outputs.includes("HDMI")||!p.inputs.includes("HDMI")) continue
   const items=a?[p,s,a]:[p,s]
   if(!locks.every(id=>items.some(i=>i.id===id)))continue
   const total=items.reduce((sum,i)=>sum+i.fee,0), stops=keys.filter(k=>items.some(i=>i.site===k))
   const kept=previous?+ (previous.items[0].id===p.id)+ +(previous.items[1].id===s.id):0
   const swap=previous?+(previous.items[2]?.id!==a?.id):0
   const changed=previous?2-kept+swap:0
   const score=previous?3*(2-kept)+swap+0.8*stops.filter(k=>!previous.stops.includes(k)).length+
   (n.budget?0.5*Math.max(0,total-previous.total)/n.budget:0):0
   plans.push({items,stops,total,kept,changed,score,key:items.map(i=>i.id).join("/"),
     video:a?["USB-C",a.name,"HDMI",p.name]:["USB-C",p.name],audio:["3.5 mm",s.name]})
 }
 plans.sort((a,b)=>((!previous||n.priority==="price")?a.total-b.total:0)||a.score-b.score||a.changed-b.changed||
   a.stops.length-b.stops.length||a.total-b.total||a.key.localeCompare(b.key,"en"))
 const minimum=plans.length?Math.min(...plans.map(p=>p.total)):null
 return {options:plans.filter(p=>p.total<=n.budget),minimum,shortfall:minimum===null?null:Math.max(0,minimum-n.budget),rejected,
   blocked:locks.filter(id=>!good.some(i=>i.id===id))}
}