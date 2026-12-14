import test from "node:test"
import assert from "node:assert/strict"
import {writeFileSync} from "node:fs"
import {initial,keys,catalog} from "../src/catalog.ts"
import {solve} from "../src/solver.ts"
import {order,matches} from "../src/protocol.ts"
import {openStore} from "../src/inventory.ts"
const all=keys.flatMap(catalog)
const previous=solve(all,initial).options[0]
const missing=all.map(i=>i.id==="PC-AD-01"?{...i,stock:0,version:2}:i)
const sale=missing.map(i=>i.id==="PC-PJ-03"?{...i,fee:5800,version:2}:i)
const record=[]
const replan=(quotes,overrides={})=>solve(quotes,{...initial,...overrides},previous)
function verify(id,scenario,expected,actual){
 test(id+" "+scenario,()=>{
  assert.deepEqual(actual,expected)
  record.push({id,scenario,expected,actual})
 })
}
verify("T01","¥100 standard screening",["LIB-PJ-01/SU-SP-01/PC-AD-01",9000,3,"3.5 mm","USB-C"],[previous.key,previous.total,previous.stops.length,previous.audio[0],previous.video[0]])
const reasons=solve(all,initial).rejected
verify("T02","Short loan, incompatible video, weak image and audio jack",[true,true,true,true],["20 min over","Mini-DP","800 ANSI","3.5 mm"].map((r,i)=>reasons.some(row=>row.item.id===["PC-AD-03","PC-AD-02","LIB-PJ-02","SU-SP-02"][i]&&row.reasons.join().includes(r))))
const rank=(r)=>r.options.map(p=>[p.total,p.kept,p.score.toFixed(3)])
verify("T03","Walk-in loan",[[9500,2,"1.025"],[10000,1,"4.050"]],rank(replan(missing)))
verify("T04","Discount and sorting",[[[9500,2,"1.025"],[9300,1,"4.015"]],9300],[rank(replan(sale)),replan(sale,{priority:"price"}).options[0].total])
verify("T05","Budget 94, 95 and 100",[[0,100],[1,0],[2,0]],[9400,9500,10000].map(budget=>{const r=replan(missing,{budget});return [r.options.length,r.shortfall]}))
verify("T06","Lock, unlock and remove USB-C",[0,9300,0],[replan(sale,{budget:9400,locks:["LIB-PJ-01"]}).options.length,replan(sale,{budget:9400}).options[0].total,replan(sale,{video:false}).options.length])
test("Stable order, no negative budgets, free kit, missing spec",()=>{
 for(let i=0;i<30;i++)assert.deepEqual(rank(replan([...sale].reverse())),rank(replan(sale)))
 assert.throws(()=>replan(all,{budget:-1}))
 assert.equal(replan(all.map(i=>({...i,fee:0})),{budget:0}).options[0].score,0)
 assert(!solve(all.map(i=>i.id==="SU-SP-01"?{...i,fee:undefined}:i),initial).options.length)
})
test("T09 / T10 / T11 · atomic reservation, idempotency and recovery",()=>{
 const [lib,su]=["library","union"].map(k=>openStore(k,":memory:"))
 const session=crypto.randomUUID(),plan=crypto.randomUUID(),repair=replan(missing).options[0]
 const a=order("library",repair.items,session,plan,2), b=order("union",repair.items,session,plan,2)
 assert.equal(lib.lookup(session,a.request),null)
 assert.throws(()=>lib.reserve({...a,total:99}))
 const receipt=lib.reserve(a)
 assert(matches(a,receipt))
 assert.deepEqual(receipt,lib.reserve(a))
 assert.deepEqual(lib.lookup(session,a.request),receipt)
 assert.throws(()=>lib.reserve({...a,request:crypto.randomUUID()}))
 assert.equal(lib.quote(session)[0].stock,0)
 assert.equal(su.lookup(session,b.request),null)
 const partial=solve([...lib.quote(session),...su.quote(session)],initial,repair,receipt.items)
 assert.equal(partial.options[0].total,9500)
 const invalid=structuredClone(b)
 invalid.parts[1].version++
 assert.throws(()=>su.reserve(invalid))
 assert.equal(su.quote(session)[0].stock,1)
 assert(matches(b,su.reserve(b)))
 assert.deepEqual(su.quote(session).map(i=>i.stock),[0,1,0])
 assert.throws(()=>su.reserve({...b,total:0}))
 lib.close();su.close()
})
test("T12 · different sessions retain independent loan and price changes",()=>{
 const pc=openStore("photo",":memory:"),a=crypto.randomUUID(),b=crypto.randomUUID()
 pc.change(a,"loan",1)
 pc.change(a,"discount",1)
 assert.deepEqual(pc.quote(a).map(i=>i.stock),[0,1,1,1])
 assert.deepEqual(pc.quote(b).map(i=>i.stock),[1,1,1,1])
 assert.equal(pc.quote(b)[2].fee,6500)
 assert.equal(pc.quote(a)[2].fee,5800)
 assert.throws(()=>pc.change(a,"loan",1))
 pc.close()
})
test("T15 · replacement catalog price changes the optimum",()=>{
 const replaced=all.map(i=>i.id==="PC-AD-01"?{...i,fee:1900,version:2}:i)
 assert.equal(solve(replaced,initial).options[0].total,9500)
})
test.after(()=>{writeFileSync("evidence/solver.json",JSON.stringify({time:new Date().toISOString(),node:process.version,record},null,2))})