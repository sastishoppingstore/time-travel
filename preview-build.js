import {cpSync,mkdirSync,readFileSync,writeFileSync,rmSync} from "node:fs";
import {site} from "./content.js";
const live = Boolean(process.env.DATABASE_URL);
if(live){
  const {Pool}=await import("pg");
  const pool=new Pool({connectionString:process.env.DATABASE_URL,max:1,connectionTimeoutMillis:15000});
  try{
    const {rows}=await pool.query("select count(*) as users from travel.staff where enabled and role='Admin' and exists (select 1 from travel.settings where name='site')");
    if(!Number(rows[0].users)) throw Error("Provision the Time Travel database before publishing.");
  }finally{await pool.end()}
}
rmSync("dist",{recursive:true,force:true});
cpSync("public","dist",{recursive:true,filter:p=>live||!p.includes("office.")});
mkdirSync("dist/scene",{recursive:true});
for(const file of ["three.module.js","three.core.js"])cpSync("node_modules/three/build/"+file,"dist/scene/"+file);
if(!live){
  writeFileSync("dist/content.json", JSON.stringify(site));
  const html=readFileSync("public/index.html","utf8").replace("<head>",'<head><meta name="robots" content="noindex"><meta name="mode" content="preview">');
  writeFileSync("dist/index.html",html);
}
