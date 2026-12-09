import { readFile, writeFile } from "node:fs/promises";

const inputPath = "data/discovered/ppmo-notices.json";
const outputPath = "data/discovered/ppmo-enriched.json";
const limit = Math.max(1, Math.min(100, Number(process.env.PPMO_DETAIL_LIMIT || 30)));
const delayMs = Math.max(300, Number(process.env.PPMO_DELAY_MS || 900));

function decodeEntities(value) {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/g, "&").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}
function cleanText(html) {
  return decodeEntities(html
    .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ")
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
      Uint8Array.from([...value].map(char => char.codePointAt(0)))
    );
    return /[\u0900-\u097F]/.test(repaired) ? repaired : value;
  } catch { return value; }
}
function classify(text) {
  const t = text.toLowerCase();
  let kind = "other";
  if (/auction|लिलाम|बोलकबोल|बिक्री|बिक्रीमा/.test(t)) kind = "auction";
  else if (/quotation|कोटेशन|दरभाउ|दररेट/.test(t)) kind = "quotation";
  else if (/expression of interest|आशयपत्र|रुचि अभिव्यक्ति/.test(t)) kind = "expression-of-interest";
  else if (/tender|बोलपत्र|बोल-पत्र|खरिद|आह्वान/.test(t)) kind = "tender";
  const isLikelyOpportunity = kind !== "other" &&
    !/press release|प्रेस विज्ञप्ति|सूचना तथा जानकारी|information regarding|जानकारी मात्र/.test(t);
  const categories = [];
  const groups = [
    ["cement", /cement|सिमेन्ट|concrete|कंक्रिट/],
    ["steel-rebar", /steel|rebar|reinforcement|rod|छड|फलाम|स्टिल/],
    ["paint", /paint|painting|रङ्ग|रंग|पेन्ट/],
    ["sanitary-plumbing", /sanitary|plumbing|pipe|tap|toilet|basin|धारा|पाइप|शौचालय|सेनेटरी/],
    ["hardware-construction", /hardware|construction|building material|निर्माण सामग्री|मर्मत|विद्युत/]
  ];
  for (const [name, pattern] of groups) if (pattern.test(t)) categories.push(name);
  return {
    suggestedKind: kind,
    suggestedCategories: categories,
    likelyOpportunity: isLikelyOpportunity,
    classification: "machine-suggested; human review required"
  };
}
function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

const rows = JSON.parse(await readFile(inputPath, "utf8"));
const enriched = [];
let fetched = 0;
for (const row of rows.slice(0, limit)) {
  const result = { ...row, title: repairMojibake(row.title || "") };
  try {
    const response = await fetch(row.sourceUrl, {
      headers: {
        "user-agent": "CHITRANYA-National-Tender-Tracker/0.4 (polite public notice indexing)",
        accept: "text/html,application/xhtml+xml"
      },
      redirect: "follow",
      signal: AbortSignal.timeout(18000)
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    const html = await response.text();
    const titleMatch = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i) ||
      html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
    const mainMatch = html.match(/<(main|article)\b[^>]*>([\s\S]*?)<\/\1>/i);
    const bodyText = cleanText(mainMatch?.[2] || html).slice(0, 14000);
    const rawTitle = titleMatch ? cleanText(titleMatch[1]) : result.title;
    const anchors = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)];
    const documents = [];
    for (const a of anchors) {
      const href = decodeEntities(a[1]).trim();
      const label = cleanText(a[2]);
      try {
        const url = new URL(href, response.url);
        if (url.protocol === "https:" &&
          (/\.pdf(?:$|[?#/])/i.test(url.href) || /\.(docx?|xlsx?)(?:$|[?#/])/i.test(url.href))) {
          if (!documents.some(d => d.url === url.href)) documents.push({ label, url: url.href });
        }
      } catch {}
    }
    const combined = rawTitle + "\n" + bodyText;
    Object.assign(result, classify(combined), {
      title: repairMojibake(rawTitle) || result.title,
      detailStatus: "fetched",
      detailFetchedAt: new Date().toISOString(),
      detailPageUrl: response.url,
      bodyText,
      documentLinks: documents
    });
    fetched++;
  } catch (error) {
    result.detailStatus = "fetch-failed";
    result.detailError = String(error).slice(0, 300);
    Object.assign(result, classify(result.title));
  }
  enriched.push(result);
  console.log((enriched.length) + "/" + Math.min(rows.length, limit) + " " + result.detailStatus + " " + result.title.slice(0, 90));
  await sleep(delayMs);
}
const existing = rows.slice(limit);
await writeFile(outputPath, JSON.stringify([...enriched, ...existing], null, 2) + "\n");
console.log(JSON.stringify({
  inputCandidates: rows.length,
  detailPagesAttempted: enriched.length,
  detailPagesFetched: fetched,
  output: outputPath,
  publicApiChanged: false,
  note: "Suggested classifications and extracted documents are unverified. No candidate is published."
}, null, 2));
