import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Notice } from "@/lib/notices";
export const dynamic = "force-dynamic";
export async function GET(){
 try {
  const raw=await readFile(path.join(process.cwd(),"data","notices.json"),"utf8");
  const notices=JSON.parse(raw) as Notice[];
  const verified=notices.filter(n=>n.verification==="official");
  return NextResponse.json({notices:verified,total:verified.length,note:"Only reviewed official records are returned."},{headers:{"Cache-Control":"no-store"}});
 } catch { return NextResponse.json({notices:[],total:0,error:"Notice store unavailable"},{status:500}); }
}
