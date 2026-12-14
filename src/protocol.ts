import {keys,sites,eventDay} from "./catalog.ts"
import type {Item,Site} from "./catalog.ts"
export type OriginMap=Record<Site|"hub",string>
export type Context={site:Site|"hub",origins:OriginMap}
export type Part={id:string,fee:number,version:number}
export type Order={session:string,site:Site,request:string,plan:string,revision:number,parts:Part[],total:number,date:string,pickup:number,drop:number}
export type Receipt=Order&{number:string,at:number,status:"confirmed",items:Item[]}
export const uuid=(s:unknown)=>typeof s==="string"&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(s)
export const batch=(items:Item[])=>items.map(({id,fee,version})=>({id,fee,version}))
export function matches(o:Order,r:Receipt){
 return r?.status==="confirmed"&&r.number?.startsWith(sites[o.site].prefix+"-")&&Number.isFinite(r.at)&&r.items?.every(i=>i.site===o.site)&&
  Object.keys(o).every(k=>JSON.stringify(o[k as keyof Order])===JSON.stringify(r[k as keyof Order]))&&
  JSON.stringify(batch(r.items))===JSON.stringify(o.parts)&&r.total===r.items.reduce((s,i)=>s+i.fee,0)
}
export function order(site:Site,all:Item[],session:string,plan:string,revision:number):Order{
 const parts=batch(all.filter(i=>i.site===site))
 return {session,site,request:crypto.randomUUID(),plan,revision,parts,total:parts.reduce((s,i)=>s+i.fee,0),date:eventDay,pickup:sites[site].pickup,drop:sites[site].drop}
}
export function publication({site,origins}:Context){
 const hub=site==="hub"
 const name=hub?"kitrelay_hub":sites[site].network
 const front=hub?"kit_concierge":name+"_desk"
 const actions=hub?["verify_kit_constraints","replan_min_disruption"]:["read_inventory"]
 const links:Record<string,string>=hub?Object.fromEntries(keys.map(k=>[sites[k].network,origins[k]+"/"+sites[k].network])):{}
 const agent=(name:string,description:string,tools:string[])=>({name,function:{description,parameters:{type:"object",properties:{request:{type:"string",description:"Public screening request only"}},required:["request"]}},instructions:description,tools})
 const agents=hub?[
   agent(front,"Coordinate an equipment search. Ask the scout for approved offers, then have the auditor verify them. Never make reservations.",["cross_site_scout","compatibility_budget_auditor"]),
   agent("cross_site_scout","Read quotes only from the desks approved for this turn. Forward only the demonstration schedule and category.",Object.keys(links)),
   agent("compatibility_budget_auditor","Check a new kit or recalculate the previous kit from signed-off read results. Never invent prices.",actions.map(n=>"website_"+n))
 ]:[agent(front,"Read the published inventory first. Recommend a relevant available item using its ID.",["website_read_inventory"])]
 const network={metadata:{description:agents[0].instructions,sample_queries:["Check the Friday screening equipment."]},
  llm_config:{model_name:"qwen3-0.6b"},max_steps:6,link_slots:Object.fromEntries(Object.keys(links).map(n=>[n,{description:"Read "+n}])),
  tools:[...agents,...actions.map(a=>({name:"website_"+a,toolbox:"website_"+a}))]}
 const manifest={brand:hub?"KitRelay":sites[site].name,networks:[{name,front_man:front,hocon:"./"+name+".network.json",description:agents[0].instructions}],
  llm_router:{base_url:origins.hub+"/inference",publisher_funded:true,mock:false},allowed_peers:hub?keys.map(k=>origins[k]):[],
  deployment:{mode:"static"},peer_policy:{mode:"closed",deny_origins:[]},linking:{protocol:"nsdeploy-link/v1",exports:[{network:name,front_man:front,aliases:[name],url:name}],imports:Object.keys(links).map(reference=>({reference})),link_updates:{mode:"browser-local"}},
  actions:{version:1,module:"./site-actions.js",bridge:"./action-bridge.html",agentTools:actions}}
 return {name,manifest,network,links:{version:1,networks:{[name]:links}}}
}

