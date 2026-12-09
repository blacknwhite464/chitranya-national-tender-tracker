import { writeFile, mkdir } from "node:fs/promises";
const targets=[{id:"ppmo-egp",url:"https://bolpatra.gov.np/"},{id:"ppmo",url:"https://ppmo.gov.np/"},{id:"dmpc-auctions",url:"https://dmpc.moha.gov.np/en/page/notice"}];
const results=[];
for(const source of targets){
 const started=Date.now();
 try{
  const response=await fetch(source.url,{headers:{"user-agent":"CHITRANYA-National-Tender-Tracker/0.1 (public source availability check)","accept":"text/html,application/xhtml+xml"},signal:AbortSignal.timeout(15000),redirect:"follow"});
  results.push({...source,ok:response.ok,status:response.status,finalUrl:response.url,checkedAt:new Date().toISOString(),durationMs:Date.now()-started,contentType:response.headers.get("content-type"),note:"Availability check only. This does not extract or verify tender notices."});
 }catch(error){results.push({...source,ok:false,error:String(error),checkedAt:new Date().toISOString(),durationMs:Date.now()-started,note:"Availability check only."})}
}
await mkdir("data/health",{recursive:true}); await writeFile("data/health/latest.json",JSON.stringify(results,null,2)+"\n"); console.log(JSON.stringify(results,null,2));
