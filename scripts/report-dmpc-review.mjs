import { readFile, writeFile, mkdir } from "node:fs/promises";

const input = "data/discovered/dmpc-enriched.json";
const csvPath = "data/discovered/dmpc-review.csv";
const jsonPath = "data/discovered/dmpc-review.json";
const rows = JSON.parse(await readFile(input, "utf8"));
const candidates = rows.filter(row => row.detailStatus === "fetched" && row.likelyOpportunity === true);
const columns = ["title","issuer","suggestedKind","suggestedCategories","sourceUrl","documentLinks","detailFetchedAt","reviewDecision","reviewerNotes"];
const quote = value => '"' + String(value ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ") + '"';
const csv = [columns.join(","), ...candidates.map(row => [
  row.title,row.issuer,row.suggestedKind,(row.suggestedCategories || []).join("; "),
  row.sourceUrl,(row.documentLinks || []).map(doc => doc.url).join("; "),
  row.detailFetchedAt,"",""
].map(quote).join(","))].join("\r\n") + "\r\n";
await mkdir("data/discovered", { recursive: true });
await writeFile(csvPath, csv);
await writeFile(jsonPath, JSON.stringify(candidates, null, 2) + "\n");
console.log(JSON.stringify({
  fetchedRecords: rows.filter(row => row.detailStatus === "fetched").length,
  machineSuggestedOpportunityCandidates: candidates.length,
  outputCsv: csvPath, outputJson: jsonPath, publicApiChanged: false,
  note: "Review shortlist only. Verify legal authority, asset details, deadline, amendments and status before any publishing."
}, null, 2));
