import {test} from "node:test"
import assert from "node:assert/strict"
import {catalog,keys,initial,money} from "./catalog.ts"
import {solve} from "./solver.ts"
test("Build, repair, then trade a main component for a saving",()=>{
 const quotes=keys.flatMap(catalog)
 const original=solve(quotes,initial).options[0]
 assert.equal(original.total,9000)
 const unavailable=quotes.map(i=>i.id==="PC-AD-01"?{...i,stock:0,version:2}:i)
 const fixed=solve(unavailable,initial,original)
 assert.deepEqual(fixed.options.map(p=>[p.total,p.score.toFixed(3)]),[[9500,"1.025"],[10000,"4.050"]])
 assert.equal(solve(unavailable,{...initial,budget:9400},original).shortfall,100)
 const sale=unavailable.map(i=>i.id==="PC-PJ-03"?{...i,fee:5800,version:2}:i)
 const cheapest=solve(sale,{...initial,priority:"price"},original).options[0]
 assert.equal(cheapest.total,9300)
 console.log([original,fixed.options[0],cheapest].map(p=>money(p.total)+" "+p.key).join("\n"))
})