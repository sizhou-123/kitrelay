import {chromium} from "playwright-core"
import fs from "node:fs"
import path from "node:path"
export const base=process.env.KIT_URL||"https://127.0.0.1:8440"
export async function launch(){
 const root=path.resolve(".cache")
 fs.mkdirSync(root,{recursive:true})
 process.env.TMP=process.env.TEMP=root
 const exe=process.env.KIT_BROWSER||path.join(process.env.LOCALAPPDATA,"ms-playwright","chromium_headless_shell-1223","chrome-headless-shell-win64","chrome-headless-shell.exe")
 return chromium.launch({executablePath:exe,headless:true,downloadsPath:root,args:["--disable-crash-reporter","--no-first-run","--disable-background-networking","--disable-breakpad"]})
}
export function inspect(page){
 page.on("pageerror",err=>console.log("Page:",err.message.slice(0,300)))
 page.on("console",msg=>{if(["error","warning"].includes(msg.type()))console.log("Console:",msg.text().slice(0,220))})
}