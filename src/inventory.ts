import {DatabaseSync} from "node:sqlite"
import {catalog,sites,eventDay} from "./catalog.ts"
import {uuid,batch} from "./protocol.ts"
import type {Item,Site} from "./catalog.ts"
import type {Order,Receipt} from "./protocol.ts"
export type Stock={items:Item[],receipts:Receipt[]}
export const must=(ok:unknown,message="Invalid request")=>{if(!ok)throw Error(message)}
export function openStore(site:Site,path:string){
 const db=new DatabaseSync(path)
 db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY, updated INTEGER, payload TEXT NOT NULL)")
 function tx<T>(session:string,edit:(s:Stock)=>T,write=false):T{
  must(uuid(session))
  db.exec(write?"BEGIN IMMEDIATE":"BEGIN")
  try{
   const row=db.prepare("SELECT payload FROM rooms WHERE id=?").get(session)
   const state:Stock=row?JSON.parse(String(row.payload)):{items:catalog(site),receipts:[]}
   const result=edit(state)
   if(write)db.prepare("INSERT OR REPLACE INTO rooms VALUES(?,?,?)").run(session,Date.now(),JSON.stringify(state))
   db.exec("COMMIT")
   return result
  }catch(e){db.exec("ROLLBACK");throw e}
 }
 return {
  close:()=>db.close(),
  quote:(session:string)=>tx(session,s=>s.items.map(i=>({...i,readAt:Date.now()}))),
  lookup:(session:string,request:string)=>tx(session,s=>s.receipts.find(r=>r.request===request)??null),
  change:(session:string,kind:string,version:number)=>tx(session,s=>{
    must(site==="photo"&&["loan","discount"].includes(kind))
    const item=s.items.find(i=>i.id===(kind==="loan"?"PC-AD-01":"PC-PJ-03"))!
    must(item.stock&&item.version===version,"Quote changed. Refresh this desk.")
    if(kind==="loan")item.stock=0
    else item.fee=item.fee===6500?5800:6500
    item.version++
    return item
  },true),
  reserve:(o:Order)=>tx(o.session,s=>{
   must(o.site===site&&uuid(o.request)&&uuid(o.plan)&&Number.isSafeInteger(o.revision)&&o.revision>0&&o.date===eventDay&&o.pickup===sites[site].pickup&&o.drop===sites[site].drop)
   must(Array.isArray(o.parts)&&o.parts.length>0&&o.parts.length<=3&&new Set(o.parts.map(x=>x.id)).size===o.parts.length)
   const found=s.receipts.find(r=>r.request===o.request)
   if(found){
    must(["site","plan","revision","total","parts","date","pickup","drop"].every(k=>JSON.stringify(found[k as keyof Order])===JSON.stringify(o[k as keyof Order])),"Conflicting request ID")
    return found
   }
   const items=o.parts.map(p=>{
    const i=s.items.find(x=>x.id===p.id)
    if(!i||!i.stock||p.fee!==i.fee||p.version!==i.version||i.start>o.pickup||i.end<o.drop||o.drop-o.pickup>i.maxMinutes)
      throw Error("Expired quote. Recheck availability.")
    return i
   })
   must(o.total===items.reduce((a,i)=>a+i.fee,0)&&new Set(items.map(i=>i.role)).size===items.length)
   const receipt:Receipt={session:o.session,site,request:o.request,plan:o.plan,revision:o.revision,parts:batch(items),total:o.total,date:o.date,pickup:o.pickup,drop:o.drop,
    number:sites[site].prefix+"-"+crypto.randomUUID().slice(0,8).toUpperCase(),at:Date.now(),status:"confirmed",items:structuredClone(items)}
   for(const i of items){i.stock--;i.version++}
   s.receipts.push(receipt)
   return receipt
  },true)
 }
}