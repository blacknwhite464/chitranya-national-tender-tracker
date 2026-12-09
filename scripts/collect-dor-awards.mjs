import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const listings = [
  "https://www.dor.gov.np/dorfcb",
  "https://www.dor.gov.np/index.php/dorfcb/notices"
];
const headers = { "user-agent": "CHITRANYA-National-Tender-Tracker/0.4 (public award notice discovery)", accept: "text/html,application/xhtml+xml" };
const found = new Map();
function clean(s) { return s.replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim(); }

for (const listing of listings) {
  try {
    const response = await fetch(listing, { headers, signal: AbortSignal.timeout(20000), redirect: "follow" });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const html = await response.text();
    for (const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      const title = clean(m[2]);
      if (!/contract\s+award|award\s+of\s+contract|intention\s+(?:for|to)\s+award|notification\s+of\s+contract\s+award/i.test(title)) continue;
      const url = new URL(m[1].replace(/&amp;/g, "&"), response.url).toString();
      if (!url.startsWith("https://www.dor.gov.np/") && !url.startsWith("https://dor.gov.np/")) continue;
      const id = createHash("sha256").update(url).digest("hex").slice(0, 20);
      found.set(url, {
        id, title, issuer: "Department of Roads, Government of Nepal",
        sourceUrl: url, listingPage: listing,
        awardStage: /intention/i.test(title) ? "intention-to-award" : "award-notice-candidate",
        verification: "unverified", discoveredAt: new Date().toISOString(),
        note: "Listing candidate only. Extract the attached official notice and verify successful bidder, amount and final award status before publication."
      });
    }
  } catch (error) {
    console.warn("Could not read " + listing + ": " + String(error));
  }
}
if (!found.size) console.warn("No award candidates discovered. The publisher may have changed its page structure.");
await mkdir("data/discovered", { recursive: true });
const output = "data/discovered/dor-awards.json";
let old = [];
try { old = JSON.parse(await readFile(output, "utf8")); } catch {}
const merged = new Map(old.map(row => [row.sourceUrl, row]));
for (const row of found.values()) merged.set(row.sourceUrl, { ...merged.get(row.sourceUrl), ...row });
const rows = [...merged.values()].sort((a,b) => (b.discoveredAt || "").localeCompare(a.discoveredAt || ""));
await writeFile(output, JSON.stringify(rows, null, 2) + "\n");
console.log(JSON.stringify({ discoveredThisRun: found.size, totalCandidates: rows.length, output, publishedAsVerified: false }, null, 2));
