import fs from "node:fs"
import path from "node:path"
import {fileURLToPath} from "node:url"
import {spawn} from "node:child_process"
import {createHash} from "node:crypto"
import {setTimeout as delay} from "node:timers/promises"
process.chdir(fileURLToPath(new URL("../",import.meta.url)))
for(const dir of [".cache",".local"])fs.mkdirSync(dir,{recursive:true})
process.env.TMP=process.env.TEMP=path.resolve(".cache")
process.env.LLAMA_CACHE=path.resolve(".local")
await import("./build.mjs")
async function hash(file,expected){
 const digester=createHash("sha256")
 for await(const chunk of fs.createReadStream(file))digester.update(chunk)
 if(digester.digest("hex")!==expected)throw Error("Checksum mismatch in "+file)
}
function run(name,cmd,args){
 const fds=["out","err"].map(x=>fs.openSync(".local/"+name+"."+x,"a"))
 const p=spawn(cmd,args,{detached:true,windowsHide:true,stdio:["ignore",...fds]})
 p.on("error",e=>{console.error(e.message);process.exitCode=1})
 if(p.pid)fs.writeFileSync(".local/"+name+".pid",String(p.pid))
 fds.forEach(fd=>fs.closeSync(fd));p.unref()
}
const get=async(port,path)=>{
 try{return await (await fetch("http://127.0.0.1:"+port+path,{signal:AbortSignal.timeout(1500)})).json()}catch{return null}
}
async function ready(fn,name){
 for(let i=0;i<30;i++){if(await fn())return;await delay(500)}
 throw Error("Could not start "+name+". Check .local/"+name+".err")
}
const model=async()=>!!(await get(18449,"/v1/models"))?.data?.some(i=>i.id==="qwen3-0.6b")
if(!await model()){
 const file=".local/Qwen3-0.6B-Q8_0.gguf"
 await hash(file,"9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031")
 await hash(".local/llama.zip","5d91f747a77f5418ba825ec7f6b7a51c31fdbada720a51ad6ba3c3982525fbef")
 run("model",path.resolve(".local/llama/llama-server.exe"),["-m",file,"--alias","qwen3-0.6b","--host","127.0.0.1","--port","18449","-t","6","-c","6144","-np","3","--no-webui","--no-warmup","--log-disable"])
 await ready(model,"model")
}
const check=async(i=0)=>(await get(4170+i,"/agent-manifest.json"))?.networks?.[0]?.name===["kitrelay_hub","library_media","union_av","photo_gear"][i]
if(!(await check()))run("http",process.execPath,["server.mjs"])
await ready(async()=>(await Promise.all([0,1,2,3].map(check))).every(Boolean),"http")
console.log("KitRelay ready at http://127.0.0.1:4170/")