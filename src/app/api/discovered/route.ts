import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const dynamic = "force-dynamic";
type Candidate = {
  id?: string; title?: string; issuer?: string; sourceUrl?: string;
  suggestedKind?: string; suggestedCategories?: string[]; likelyOpportunity?: boolean;
  detailStatus?: string; detailFetchedAt?: string; detailError?: string;
  documentLinks?: { label?: string; url: string }[]; bodyText?: string;
  sourceId?: string; discoveredAt?: string; listingPage?: string;
  verification?: string;
};
async function load(file: string, fallback: string): Promise<Candidate[]> {
  try {
    const value = JSON.parse(await readFile(path.join(process.cwd(), "data", "discovered", file), "utf8"));
    return Array.isArray(value) ? value : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      try {
        const value = JSON.parse(await readFile(path.join(process.cwd(), "data", "discovered", fallback), "utf8"));
        return Array.isArray(value) ? value : [];
      } catch { return []; }
    }
    throw error;
  }
}
export async function GET() {
  try {
    const [ppmo, dmpc] = await Promise.all([
      load("ppmo-enriched.json", "ppmo-notices.json"),
      load("dmpc-enriched.json", "dmpc-notices.json")
    ]);
    const rows = [
      ...ppmo.map(row => ({ ...row, sourceGroup: "PPMO" })),
      ...dmpc.map(row => ({ ...row, sourceGroup: "DMPC" }))
    ];
    const unique = new Map<string, typeof rows[number]>();
    for (const row of rows) {
      const key = row.sourceUrl || row.id || row.title || Math.random().toString();
      const old = unique.get(key);
      if (!old || (row.detailStatus === "fetched" && old.detailStatus !== "fetched")) unique.set(key, row);
    }
    const candidates = [...unique.values()].sort((a,b) =>
      Number(Boolean(b.likelyOpportunity)) - Number(Boolean(a.likelyOpportunity)) ||
      (b.detailFetchedAt || b.discoveredAt || "").localeCompare(a.detailFetchedAt || a.discoveredAt || ""));
    return NextResponse.json({
      candidates,
      totals: {
        all: candidates.length,
        ppmo: candidates.filter(row => row.sourceGroup === "PPMO").length,
        dmpc: candidates.filter(row => row.sourceGroup === "DMPC").length,
        fetched: candidates.filter(row => row.detailStatus === "fetched").length,
        pending: candidates.filter(row => row.detailStatus !== "fetched" && row.detailStatus !== "reviewed").length,
        suggested: candidates.filter(row => row.likelyOpportunity === true).length
      },
      note: "All discovery records are unverified machine-assisted candidates. This endpoint never approves or publishes notices."
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ candidates: [], totals: { all: 0, ppmo: 0, dmpc: 0, fetched: 0, pending: 0, suggested: 0 }, error: "Discovery files could not be read." }, { status: 500 });
  }
}
