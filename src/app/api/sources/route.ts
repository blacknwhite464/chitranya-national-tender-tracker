import { NextResponse } from "next/server";
import { sources } from "@/lib/sources";
export async function GET(){return NextResponse.json({sources,checkedAt:new Date().toISOString()},{headers:{"Cache-Control":"public, max-age=300"}})}
