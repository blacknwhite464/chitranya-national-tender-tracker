import { writeFile, mkdir } from "node:fs/promises";

const targets = [
  { id: "ppmo-egp", url: "https://bolpatra.gov.np/", timeoutMs: 20000 },
  { id: "ppmo-bid-notices", url: "https://ppmo.gov.np/category/bid-notices/", timeoutMs: 15000 },
  { id: "ppmo", url: "https://ppmo.gov.np/", timeoutMs: 15000 },
  { id: "dmpc-auctions", url: "https://dmpc.moha.gov.np/en/page/notice", timeoutMs: 15000 },
  { id: "nepal-gov-tenders", url: "https://nepal.gov.np/?department=Tender", timeoutMs: 15000 },
  { id: "department-of-roads", url: "https://www.dor.gov.np/dorfcb", timeoutMs: 20000 }
];

const results = [];
for (const source of targets) {
  const started = Date.now();
  try {
    const response = await fetch(source.url, {
      headers: {
        "user-agent": "CHITRANYA-National-Tender-Tracker/0.2 (public source availability check)",
        accept: "text/html,application/xhtml+xml"
      },
      signal: AbortSignal.timeout(source.timeoutMs),
      redirect: "follow"
    });
    results.push({
      ...source,
      ok: response.ok,
      status: response.status,
      finalUrl: response.url,
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
      contentType: response.headers.get("content-type"),
      classification: response.ok ? "reachable" : "http-error",
      note: "Availability check only. This does not extract or verify tender notices."
    });
    await response.body?.cancel();
  } catch (error) {
    const cause = error?.cause;
    const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
    results.push({
      ...source,
      ok: false,
      error: String(error),
      causeCode: cause?.code ?? null,
      causeMessage: cause?.message ?? null,
      checkedAt: new Date().toISOString(),
      durationMs: Date.now() - started,
      classification: timedOut ? "timeout" : "connection-error",
      note: "A failed connection is not evidence that the source has no notices. Availability check only."
    });
  }
}

await mkdir("data/health", { recursive: true });
await writeFile("data/health/latest.json", JSON.stringify(results, null, 2) + "\n");
console.log(JSON.stringify(results, null, 2));
