import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
export const dynamic = "force-dynamic";
export type Award = {
 id:string; tenderTitle:string; contractId?:string; ifbNumber?:string; issuer:string;
 winner:string; contractAmountNpr?:number; contractDate?:string; publishedAt?:string;
 province?:string; district?:string; municipality?:string; category?:string;
 status?:string; sourceUrl:string; documentUrl?:string; verification:"official"|"unverified";
 lastCheckedAt?:string;
};
export async function GET(){
 try {
  const raw=await readFile(path.join(process.cwd(),"data","awards.json"),"utf8");
  const rows=JSON.parse(raw) as Award[];
  const awards=rows.filter(row=>row.verification==="official" && row.tenderTitle && row.winner && row.sourceUrl);
  return NextResponse.json({awards,total:awards.length,checkedAt:new Date().toISOString(),note:"Only sourced and verified award records are displayed."},{headers:{"Cache-Control":"no-store"}});
 } catch { return NextResponse.json({awards:[],total:0,error:"Award record store unavailable"},{status:500}); }
}
