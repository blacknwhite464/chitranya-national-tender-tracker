import { readFile, writeFile, mkdir } from "node:fs/promises";

const inputPath = "data/discovered/ppmo-notices.json";
const outputPath = "data/discovered/ppmo-enriched.json";
const limit = Math.max(1, Math.min(100, Number(process.env.PPMO_DETAIL_LIMIT || 30)));
const delayMs = Math.max(300, Number(process.env.PPMO_DELAY_MS || 900));

function decodeEntities(value) {
  return value.replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function cleanText(html) {
  return decodeEntities(html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, " "))
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ").trim();
}
function repairMojibake(value) {
  if (!/[à-ÿ][¤¥¦§¨©ª«¬­®¯°±²³´µ¶·¸¹º»¼½¾¿]/.test(value) ||
      ![...value].every(char => char.codePointAt(0) <= 255)) return value;
  try {
    const repaired = new TextDecoder("utf-8", { fatal: true }).decode(
      Uint8Array.from([...value].map(char => char.codePointAt(0))));
    return /[\u0900-\u097F]/.test(repaired) ? repaired : value;
  } catch { return value; }
}
function classify(text) {
  const t = text.toLowerCase();
  const exclusion = /press release|प्रेस विज्ञप्ति|सूचना तथा जानकारी|जानकारी मात्र|पत्रिका|पुस्तिका|पुस्तक|हातेपुस्तिका|manual|handbook|resource|sbd|नियमावली|ऐन,|कानून|कार्यविधि|प्रतिवेदन|वार्षिक प्रतिवेदन|environmental examination|स्वीकृत नर्म्स/.test(t);
  let kind = "other";
  if (!exclusion) {
    if (/auction|लिलाम|बोलकबोल|बिक्रीमा/.test(t)) kind = "auction";
    else if (/quotation|कोटेशन|दरभाउ|दररेट|दरभाउपत्र/.test(t)) kind = "quotation";
    else if (/expression of interest|आशयपत्र|रुचि अभिव्यक्ति/.test(t)) kind = "expression-of-interest";
    else if (/invitation for bids|tender|बोलपत्र|बोल-पत्र|खरिदका लागि|खरिद कार्य|खरिद गर्न|आह्वान|आमन्त्रण/.test(t)) kind = "tender";
  }
  const likelyOpportunity = kind !== "other" && !exclusion;
  const categories = [];
  const groups = [
    ["cement", /cement|सिमेन्ट|concrete|कंक्रिट/],
    ["steel-rebar", /steel|rebar|reinforcement|rod|छड|फलाम|स्टिल/],
    ["paint", /paint|painting|रङ्ग|रंग|पेन्ट/],
    ["sanitary-plumbing", /sanitary|plumbing|pipe|tap|toilet|basin|धारा|पाइप|शौचालय|सेनेटरी/],
    ["hardware-construction", /hardware|construction|building material|निर्माण सामग्री|मर्मत|विद्युत/]
  ];
  for (const [name, pattern] of groups) if (pattern.test(t)) categories.push(name);
  return { suggestedKind: kind, suggestedCategories: categories, likelyOpportunity: likelyOpportunity,
    classification: "machine-suggested; human review required" };
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const candidates = JSON.parse(await readFile(inputPath, "utf8"));
let previous = [];
try { previous = JSON.parse(await readFile(outputPath, "utf8")); } catch {}
const previousByUrl = new Map(previous.map(row => [row.sourceUrl, row]));
const combinedRows = candidates.map(row => {
  const combined = { ...row, ...(previousByUrl.get(row.sourceUrl) || {}) };
  if (combined.detailStatus === "fetched") {
    Object.assign(combined, classify((combined.title || "") + "\\n" + (combined.bodyText || "")));
    previousByUrl.set(combined.sourceUrl, combined);
  }
  return combined;
});
const pending = combinedRows.filter(row => row.detailStatus !== "fetched" && row.detailStatus !== "reviewed");
const batch = pending.slice(0, limit);
let fetched = 0;
for (let index = 0; index < batch.length; index++) {
  const row = batch[index];
  const result = { ...row, title: repairMojibake(row.title || "") };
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
    const mainMatch = html.match(/<(main|article)\b[^>]*>([\s\S]*?)<\/\1>/i) ||
      html.match(/<div\b[^>]*class=["'][^"']*(?:content|post-content|entry-content)[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
    const bodyText = cleanText(mainMatch?.[2] || mainMatch?.[1] || html).slice(0, 14000);
    const rawTitle = titleMatch ? cleanText(titleMatch[1]) : result.title;
    const anchors = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
    const documents = [];
    for (const a of anchors) {
      const href = decodeEntities(a[1]).trim();
      const label = cleanText(a[2]);
      try {
        const url = new URL(href, response.url);
        const isDocument = /\.(pdf|docx?|xlsx?|odt|ods)(?:$|[?#])/i.test(url.pathname + url.search) ||
          /\/(download|uploads?|documents?)\//i.test(url.pathname);
        if (url.protocol === "https:" && isDocument &&
            !documents.some(doc => doc.url === url.href)) documents.push({ label, url: url.href });
      } catch {}
    }
    Object.assign(result, classify(rawTitle + "\n" + bodyText), {
      title: repairMojibake(rawTitle) || result.title, detailStatus: "fetched",
      detailFetchedAt: new Date().toISOString(), detailPageUrl: response.url,
      bodyText, documentLinks: documents
    });
    fetched++;
  } catch (error) {
    result.detailStatus = "fetch-failed";
    result.detailError = String(error).slice(0, 300);
    Object.assign(result, classify(result.title));
  }
  previousByUrl.set(result.sourceUrl, result);
  console.log((index + 1) + "/" + batch.length + " " + result.detailStatus + " " + result.title.slice(0, 90));
  if (index < batch.length - 1) await sleep(delayMs);
}
const merged = combinedRows.map(row => previousByUrl.get(row.sourceUrl) || row);
await mkdir("data/discovered", { recursive: true });
await writeFile(outputPath, JSON.stringify(merged, null, 2) + "\n");
const fetchedTotal = merged.filter(row => row.detailStatus === "fetched").length;
console.log(JSON.stringify({
  inputCandidates: candidates.length, attemptedThisRun: batch.length, fetchedThisRun: fetched,
  fetchedTotal, remaining: merged.length - fetchedTotal,
  output: outputPath, publicApiChanged: false,
  note: "Only pending records are processed on each run. Suggestions remain unverified."
}, null, 2));
