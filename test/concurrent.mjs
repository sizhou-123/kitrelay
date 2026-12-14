import assert from "node:assert/strict"
import {writeFileSync} from "node:fs"
import {base} from "./launch.mjs"
import {order,matches} from "../src/protocol.ts"
const hub=new URL(base)
if(hub.hostname!=="127.0.0.1"||hub.protocol!=="http:") throw Error("Use the local HTTP demo.")
async function call(i,name,data){
 const addr=new URL(base)
 addr.port=String(+addr.port+i)
 const reply=await fetch(new URL("/api/"+name,addr),{method:"POST",body:JSON.stringify(data),headers:{origin:addr.origin,"Content-Type":"application/json"}})
 return {code:reply.status,...await reply.json()}
}
const [a,b]=await Promise.all([call(0,"new",{}),call(0,"new",{})])
const quote=async(i,room)=>(await call(i,"quote",{session:room.session})).items
const photo=await quote(3,a)
assert.equal((await call(3,"change",{session:a.session,kind:"loan",version:1})).code,409)
const modify=await call(3,"change",{session:a.session,key:a.keys.photo,kind:"loan",version:1})
assert.equal(modify.stock,0)
const [q1,q2]=await Promise.all([quote(3,a),quote(3,b)])
assert.equal(q1[0].stock,0);assert.equal(q2[0].stock,1)
const stale=order("photo",[photo[0]],a.session,crypto.randomUUID(),1)
assert.equal((await call(3,"reserve",{session:a.session,key:a.keys.photo,order:stale})).code,409)
const items=(await quote(2,b)).filter(i=>i.id!=="SU-SP-02")
const first=order("union",items,b.session,crypto.randomUUID(),1)
const send=o=>call(2,"reserve",{session:b.session,key:b.keys.union,order:o})
const replies=await Promise.all([first,first,{...first,request:crypto.randomUUID()}].map(send))
const confirmed=replies.filter(x=>x.code===200)
assert.equal(new Set(confirmed.map(r=>r.receipt.number)).size,1)
assert(replies.some(r=>r.code===409))
const winner=confirmed[0].receipt
const {receipt:result}=await call(2,"lookup",{session:b.session,request:winner.request})
assert(matches({...first,request:winner.request},result))
const replay=await send({...first,request:winner.request})
assert.deepEqual(replay.receipt,winner)
const units=(await quote(2,b)).map(i=>i.stock)
assert.deepEqual(units,[0,1,0])
const log={time:new Date().toISOString(),sessionIsolation:[q1[0].stock,q2[0].stock],stale:409,missingCapability:409,concurrent:replies.map(r=>r.code),receiptCount:1,replay:"same receipt",units}
writeFileSync("evidence/concurrent.json",JSON.stringify(log,null,2))
console.log(log)