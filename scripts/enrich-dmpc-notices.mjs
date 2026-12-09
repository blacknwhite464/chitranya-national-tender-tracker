import { readFile, writeFile, mkdir } from "node:fs/promises";

const inputPath = "data/discovered/dmpc-notices.json";
const outputPath = "data/discovered/dmpc-enriched.json";
const limit = Math.max(1, Math.min(50, Number(process.env.DMPC_DETAIL_LIMIT || 10)));
const delayMs = Math.max(500, Number(process.env.DMPC_DELAY_MS || 1200));

function decode(value) {
  return value.replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function clean(html) {
  return decode(html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")).replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n").replace(/[ \t]{2,}/g, " ").trim();
}
function repair(value) {
  if (!/[à-ÿ][¤¥¦§¨©ª«¬­®¯°±²³´µ¶·¸¹º»¼½¾¿]/.test(value) ||
      ![...value].every(c => c.codePointAt(0) <= 255)) return value;
  try {
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from([...value].map(c => c.codePointAt(0))));
    return /[\u0900-\u097F]/.test(decoded) ? decoded : value;
  } catch { return value; }
}
function classify(text) {
  const t = text.toLowerCase();
  const likely = /auction|लिलाम|बोलकबोल|बिक्रीमा|disposal|confiscated|seized property|जफत सम्पत्ति/.test(t);
  const kind = likely ? "auction" :
    /tender|invitation for bids|बोलपत्र|दरभाउपत्र/.test(t) ? "tender" : "other";
  const categories = [];
  for (const [name, pattern] of [
    ["cement", /cement|सिमेन्ट|concrete|कंक्रिट/],
    ["steel-rebar", /steel|rebar|reinforcement|rod|छड|फलाम|स्टिल/],
    ["paint", /paint|painting|रङ्ग|रंग|पेन्ट/],
    ["sanitary-plumbing", /sanitary|plumbing|pipe|tap|toilet|basin|धारा|पाइप|शौचालय/],
    ["hardware-construction", /hardware|construction|building material|निर्माण सामग्री|मर्मत|विद्युत/]
  ]) if (pattern.test(t)) categories.push(name);
  return { suggestedKind: kind, suggestedCategories: categories,
    likelyOpportunity: likely || kind === "tender",
    classification: "machine-suggested; human review required" };
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const candidates = JSON.parse(await readFile(inputPath, "utf8"));
let old = [];
try { old = JSON.parse(await readFile(outputPath, "utf8")); } catch {}
const byUrl = new Map(old.map(row => [row.sourceUrl, row]));
const rows = candidates.map(row => ({ ...row, ...(byUrl.get(row.sourceUrl) || {}) }));
const pending = rows.filter(row => row.detailStatus !== "fetched" && row.detailStatus !== "reviewed").slice(0, limit);
let fetched = 0;
for (let i = 0; i < pending.length; i++) {
  const row = pending[i];
  const result = { ...row };
  try {
    const response = await fetch(row.sourceUrl, {
      headers: { "user-agent": "CHITRANYA-National-Tender-Tracker/0.4 (polite public notice indexing)",
        accept: "text/html,application/xhtml+xml" },
      redirect: "follow", signal: AbortSignal.timeout(18000)
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const html = await response.text();
    const titleMatch = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) ||
      html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const mainMatch = html.match(/<(main|article)\b[^>]*>([\s\S]*?)<\/\1>/i);
    const bodyText = clean(mainMatch?.[2] || html).slice(0, 14000);
    const title = repair(titleMatch ? clean(titleMatch[1]) : row.title);
    const documents = [];
    for (const a of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
      try {
        const url = new URL(decode(a[1]).trim(), response.url);
        const label = clean(a[2]);
        const isDocument = /\.(pdf|docx?|xlsx?|odt|ods)(?:$|[?#])/i.test(url.pathname + url.search) ||
          /\/(download|uploads?|documents?)\//i.test(url.pathname);
        if (url.protocol === "https:" && isDocument && !documents.some(d => d.url === url.href))
          documents.push({ label, url: url.href });
      } catch {}
    }
    Object.assign(result, classify(title + "\n" + bodyText), {
      title, bodyText, documentLinks: documents, detailStatus: "fetched",
      detailFetchedAt: new Date().toISOString(), detailPageUrl: response.url
    });
    fetched++;
  } catch (error) {
    result.detailStatus = "fetch-failed";
    result.detailError = String(error).slice(0, 300);
    Object.assign(result, classify(result.title || ""));
  }
  byUrl.set(result.sourceUrl, result);
  console.log((i + 1) + "/" + pending.length + " " + result.detailStatus + " " + (result.title || "").slice(0, 90));
  if (i < pending.length - 1) await sleep(delayMs);
}
const merged = rows.map(row => byUrl.get(row.sourceUrl) || row);
await mkdir("data/discovered", { recursive: true });
await writeFile(outputPath, JSON.stringify(merged, null, 2) + "\n");
console.log(JSON.stringify({
  inputCandidates: candidates.length, attemptedThisRun: pending.length,
  fetchedThisRun: fetched, fetchedTotal: merged.filter(r => r.detailStatus === "fetched").length,
  remaining: merged.filter(r => r.detailStatus !== "fetched" && r.detailStatus !== "reviewed").length,
  output: outputPath, publicApiChanged: false,
  note: "DMPC details and classifications remain unverified; nothing is published."
}, null, 2));
