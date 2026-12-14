import {uuid} from "./protocol.ts"
import {eventDay} from "./catalog.ts"
const config=JSON.parse(document.getElementById("config")!.textContent!)
type Register={register:(definition:Record<string,unknown>)=>void}
export function registerActions(actions:Register){
 if(config.site==="hub"){
   for(const name of ["verify_kit_constraints","replan_min_disruption"])actions.register({
     name,description:"Validate the current verified equipment quotes and return feasible plans.",effect:"read",
     inputSchema:{type:"object",properties:{},additionalProperties:false},
     execute:()=> (window as any).kitCheck(name)
   })
   actions.register({name:"save_plan",description:"Store the reviewed equipment plan in this browser.",effect:"write",
    inputSchema:{type:"object",properties:{revision:{type:"integer"}},required:["revision"]},
    execute:({revision}:{revision:number})=>(window as any).kitSave(revision)})
   return
 }
 const fields=["session","date","correlation","category","window"]
 actions.register({name:"read_inventory",description:"Read the desk's stock, prices, pickup window and version for a demo.",effect:"read",
   availability:"bridge",callerOrigins:[config.origins.hub],
   inputSchema:{type:"object",properties:Object.fromEntries(fields.map(n=>[n,{type:"string"}])),required:fields,additionalProperties:false},
   execute:async(args:Record<string,string>)=>{
     if(!uuid(args.session)||!uuid(args.correlation)||args.date!==eventDay)throw Error("Invalid quote request")
     const reply=await fetch("/api/quote",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"omit",body:JSON.stringify(args)})
     if(!reply.ok)throw Error("Desk unavailable")
     return await reply.json()
   }})
}