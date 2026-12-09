import { readFile,writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
const input=process.argv[2]; if(!input){console.error("Usage: node scripts/import-notices.mjs path-to-json");process.exit(1)}
const rows=JSON.parse(await readFile(input,"utf8")); if(!Array.isArray(rows)) throw new Error("Input must be a JSON array");
const file="data/notices.json"; const existing=JSON.parse(await readFile(file,"utf8")); const byId=new Map(existing.map(x=>[x.id,x])); let added=0,updated=0;
for(const row of rows){
 for(const key of ["title","issuer","kind","sourceId","sourceUrl"]) if(!row[key]) throw new Error("Missing "+key+" on imported row");
 const hash=createHash("sha256").update(row.sourceId+"|"+row.issuer+"|"+row.title+"|"+row.sourceUrl).digest("hex").slice(0,20);
 const id=row.id||hash; const safe={...row,id,verification:"unverified",importedAt:new Date().toISOString()};
 if(byId.has(id)) updated++; else added++; byId.set(id,safe);
}
await writeFile(file,JSON.stringify([...byId.values()],null,2)+"\n");
console.log({added,updated,total:byId.size,note:"All imported records remain unverified until a human checks the original notice."});
