import {build} from "esbuild"
import {mkdir,copyFile} from "node:fs/promises"
await mkdir("dist",{recursive:true})
await Promise.all(["app.tsx","site-actions.ts"].map(entry=>build({
  entryPoints:["src/"+entry],bundle:true,outdir:"dist",format:"esm",target:"es2022",external:["/runtime/*"],
  minify:true,legalComments:"external",define:{"process.env.NODE_ENV":'"production"'}
})))
await copyFile("src/styles.css","dist/styles.css")