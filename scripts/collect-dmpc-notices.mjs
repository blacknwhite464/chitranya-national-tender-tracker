import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const archiveUrl = "https://dmpc.moha.gov.np/en/archive";
const outputPath = "data/discovered/dmpc-notices.json";

function decodeEntities(value) {
  return value.replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function clean(value) {
  return decodeEntities(value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
}
function repair(value) {
  if (!/[à-ÿ][¤¥¦§¨©ª«¬­®¯°±²³´µ¶·¸¹º»¼½¾¿]/.test(value) ||
      ![...value].every(c => c.codePointAt(0) <= 255)) return value;
  try {
    const result = new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from([...value].map(c => c.codePointAt(0)))
    );
    return /[\u0900-\u097F]/.test(result) ? result : value;
  } catch { return value; }
}
const response = await fetch(archiveUrl, {
  headers: {
    "user-agent": "CHITRANYA-National-Tender-Tracker/0.4 (public notice discovery)",
    accept: "text/html,application/xhtml+xml"
  },
  signal: AbortSignal.timeout(18000),
  redirect: "follow"
});
if (!response.ok) throw new Error("DMPC archive returned HTTP " + response.status);
const html = await response.text();
const found = new Map();
for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
  const title = repair(clean(match[2]));
  if (!title || title.length < 4) continue;
  let url;
  try { url = new URL(decodeEntities(match[1]), response.url); } catch { continue; }
  if (url.hostname !== "dmpc.moha.gov.np" || !/^\/(en\/)?post\//.test(url.pathname)) continue;
  const sourceUrl = url.toString();
  const id = createHash("sha256").update("dmpc|" + sourceUrl).digest("hex").slice(0, 20);
  const text = title.toLowerCase();
  const suggestedKind = /auction|लिलाम|बिक्री/.test(text) ? "auction" :
    /invitation for bids|tender|बोलपत्र|दरभाउ/.test(text) ? "tender" :
    /expression of interest|आशयपत्र/.test(text) ? "expression-of-interest" : "other";
  found.set(sourceUrl, {
    id, title,
    issuer: "Department for Management of Proceeds of Crime, Ministry of Home Affairs, Government of Nepal",
    kind: "other", suggestedKind,
    sourceId: "dmpc-auctions", sourceUrl,
    summary: "Discovered from the official DMPC archive. Check the article and attached notice for current status, deadlines and amendments.",
    verification: "unverified",
    classification: "machine-suggested; human review required",
    discoveredAt: new Date().toISOString(),
    listingPage: archiveUrl
  });
}
if (!found.size) throw new Error("No DMPC article links found; archive markup may have changed.");
await mkdir("data/discovered", { recursive: true });
let previous = [];
try { previous = JSON.parse(await readFile(outputPath, "utf8")); } catch {}
const merged = new Map(previous.map(row => [row.sourceUrl, row]));
for (const row of found.values()) merged.set(row.sourceUrl, { ...merged.get(row.sourceUrl), ...row });
const rows = [...merged.values()].sort((a,b) => (b.discoveredAt || "").localeCompare(a.discoveredAt || ""));
await writeFile(outputPath, JSON.stringify(rows, null, 2) + "\n");
console.log(JSON.stringify({
  discoveredThisRun: found.size,
  totalCandidates: rows.length,
  output: outputPath,
  publishedToPublicNoticeApi: false,
  note: "Official DMPC article candidates only; all remain unverified."
}, null, 2));
