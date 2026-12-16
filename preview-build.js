import {cpSync,mkdirSync,readFileSync,writeFileSync} from "node:fs"
import {site} from "./content.js"
cpSync("public","dist",{recursive:true,filter:p=>!p.includes("office.")})
mkdirSync("dist/scene",{recursive:true})
for(const file of ["three.module.js","three.core.js"])cpSync("node_modules/three/build/"+file,"dist/scene/"+file)
writeFileSync("dist/content.json", JSON.stringify(site))
const html=readFileSync("public/index.html","utf8").replace("<head>",'<head><meta name="robots" content="noindex"><meta name="mode" content="preview">')
writeFileSync("dist/index.html",html)
mkdirSync("dist/blog",{recursive:true})
site.blog.forEach((_,i)=>writeFileSync("dist/blog/"+i+".html",html))
