import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";

const categoryUrl = "https://ppmo.gov.np/category/bid-notices/";
const homepageUrl = "https://ppmo.gov.np/";
const pageCount = Math.max(1, Math.min(10, Number(process.env.PPMO_PAGES || 3)));
const outputPath = "data/discovered/ppmo-notices.json";

function decodeHtml(value) {
  const decoded = value
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
  // Some PPMO pages contain UTF-8 bytes that were decoded as Latin-1 before
  // being inserted into the HTML. Reverse that common mojibake safely.
  if (/[à-ÿ][¤¥¦§¨©ª«¬­®¯°±²³´µ¶·¸¹º»¼½¾¿]/.test(decoded) &&
      [...decoded].every(char => char.codePointAt(0) <= 255)) {
    try {
      const repaired = new TextDecoder("utf-8", { fatal: true }).decode(
        Uint8Array.from([...decoded].map(char => char.codePointAt(0)))
      );
      if (repaired && /[\u0900-\u097F]/.test(repaired)) return repaired;
    } catch {}
  }
  return decoded;
}
function stripTags(value) {
  return decodeHtml(value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
}
async function getPage(url) {
  const response = await fetch(url, {
    headers: {
      "user-agent": "CHITRANYA-National-Tender-Tracker/0.3 (public notice discovery; contact via repository)",
      accept: "text/html,application/xhtml+xml"
    },
    signal: AbortSignal.timeout(15000),
    redirect: "follow"
  });
  if (!response.ok) throw new Error("HTTP " + response.status + " for " + url);
  // PPMO pages contain Nepali UTF-8 text; force UTF-8 instead of trusting a possibly incorrect charset header.
  const html = new TextDecoder("utf-8").decode(await response.arrayBuffer());
  return { html, finalUrl: response.url };
}

const found = new Map();
let usedHomepageFallback = false;
for (let page = 1; page <= pageCount; page++) {
  const categoryPageUrl = page === 1 ? categoryUrl : categoryUrl + "?page=" + page;
  let pageData;
  let listingUrl = categoryPageUrl;
  try {
    pageData = await getPage(categoryPageUrl);
  } catch (categoryError) {
    if (page !== 1) {
      console.warn("Stopping pagination after page " + (page - 1) + ": " + String(categoryError));
      break;
    }
    console.warn("PPMO category listing failed; trying official homepage fallback: " + String(categoryError));
    pageData = await getPage(homepageUrl);
    listingUrl = homepageUrl;
    usedHomepageFallback = true;
  }

  const links = pageData.html.matchAll(/<a\b[^>]*href=["']([^"']*\/content\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi);
  let pageCountFound = 0;
  for (const match of links) {
    const href = decodeHtml(match[1]);
    const title = stripTags(match[2]);
    if (!title || title.length < 3) continue;
    const sourceUrl = new URL(href, pageData.finalUrl).toString();
    if (!sourceUrl.startsWith("https://ppmo.gov.np/")) continue;
    const id = createHash("sha256").update("ppmo|" + sourceUrl).digest("hex").slice(0, 20);
    found.set(sourceUrl, {
      id,
      title,
      issuer: "Public Procurement Monitoring Office, Government of Nepal",
      kind: "other",
      sourceId: "ppmo-bid-notices",
      sourceUrl,
      summary: "Discovered from an official PPMO listing. This may be a deadline extension, system announcement, addendum or procurement notice; classify and verify manually before treating it as an opportunity.",
      verification: "unverified",
      discoveredAt: new Date().toISOString(),
      listingPage: listingUrl
    });
    pageCountFound++;
  }
  console.log("PPMO listing page " + page + ": " + pageCountFound + " linked notices discovered");
  if (usedHomepageFallback) break;
}
if (found.size === 0) throw new Error("No PPMO content links were found; the page structure may have changed.");

await mkdir("data/discovered", { recursive: true });
let previous = [];
try { previous = JSON.parse(await readFile(outputPath, "utf8")); } catch {}
const merged = new Map(previous.map(row => [row.sourceUrl, row]));
for (const row of found.values()) merged.set(row.sourceUrl, { ...merged.get(row.sourceUrl), ...row });
const rows = [...merged.values()].sort((a, b) => (b.discoveredAt || "").localeCompare(a.discoveredAt || ""));
await writeFile(outputPath, JSON.stringify(rows, null, 2) + "\n");
console.log(JSON.stringify({
  discoveredThisRun: found.size,
  totalCandidates: rows.length,
  output: outputPath,
  usedHomepageFallback,
  publishedToPublicNoticeApi: false,
  note: "Candidates are not imported into data/notices.json and are never marked official."
}, null, 2));
