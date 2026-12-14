export const sites = {
  library: { name:"Library Media", network:"library_media", place:"Main Library · 2F", pickup:1050, drop:1350, categories:"Projectors & cables", prefix:"LIB" },
  union: { name:"Student Union", network:"union_av", place:"Student Center · 108", pickup:1060, drop:1340, categories:"Speakers & docks", prefix:"SU" },
  photo: { name:"Photo Club", network:"photo_gear", place:"Arts Building · B204", pickup:1070, drop:1330, categories:"Adapters & projectors", prefix:"PC" }
} as const
export type Site = keyof typeof sites
export const keys=Object.keys(sites) as Site[]
export type Role="projector"|"speaker"|"adapter"
export const eventDay="2027-01-15"
export const clock=(min:number)=>String(Math.floor(min/60)%24).padStart(2,"0")+":"+String(min%60).padStart(2,"0")
export const money=(cents:number)=>"¥"+(cents%100?(cents/100).toFixed(2):cents/100)
export type Item={
 site:Site, id:string, name:string, role:Role, fee:number, stock:number, version:number, start:number, end:number,
 inputs:string[], outputs:string[], cable:string, seats:number, power:number, maxMinutes:number, readAt:number
}
export type Need={people:number, budget:number, video:boolean, audio:boolean, locks:string[], priority:"change"|"price",date:string,zone:string,show:[number,number],setup:[number,number]}
export const initial:Need={people:30,budget:10000,video:true,audio:true,locks:[],priority:"change",date:eventDay,zone:"Asia/Shanghai",show:[1140,1260], setup:[1080,1320]}
export function catalog(site:Site):Item[]{
 const [start,end]={library:[1020,2100],union:[990,2160],photo:[1050,2070]}[site]
 function item(id:string,name:string,role:Role,fee:number,inputs:string[],outputs:string[],cable:string,seats=0,power=0,maxMinutes=end-start):Item{
   return {site,id,name,role,fee:fee*100,stock:1,version:1,inputs,outputs,cable,seats,power,start,end,maxMinutes,readAt:0}
 }
 if(site==="library") return [
   item("LIB-PJ-01","Classroom projector","projector",45,["HDMI","VGA"],[],"5 m HDMI included",50,3600),
   item("LIB-PJ-02","Pocket projector","projector",25,["USB-C","HDMI"],[],"USB-C video",12,800)]
 if(site==="union") return [
   item("SU-SP-01","Powered speaker","speaker",35,["3.5 mm","Bluetooth 5.0"],[],"3.5 mm cable included",45,40),
   item("SU-SP-02","Auditorium speaker","speaker",70,["XLR","6.35 mm"],[],"XLR input",150,200),
   item("SU-AD-02","USB-C multiport dock","adapter",15,["USB-C"],["HDMI","3.5 mm"],"4K / 60 Hz")]
 return [
   item("PC-AD-01","USB-C to HDMI","adapter",10,["USB-C"],["HDMI"],"4K / 30 Hz"),
   item("PC-AD-02","Mini-DP to VGA","adapter",5,["Mini-DP"],["VGA"],"1080p"),
   item("PC-PJ-03","Short-throw projector","projector",65,["USB-C","HDMI"],[],"USB-C video cable included",40,3200),
   item("PC-AD-03","Short-loan adapter","adapter",6,["USB-C"],["HDMI"],"4-hour limit",0,0,240)]
}