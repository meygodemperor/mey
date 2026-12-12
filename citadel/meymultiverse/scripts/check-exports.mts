/**
 * Export-builder proof: build a sample issue PDF + bible ZIP with the
 * pure server builders and write them under /tmp/opencode/mm-exports/.
 *   node --experimental-strip-types scripts/check-exports.mts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { buildIssuePdf } from "../src/lib/pdf.ts";
import { buildZip, crc32 } from "../src/lib/zip.ts";

const pdf = buildIssuePdf([
  { plateLabel: "Starter Chart — ISSUE", heading: "Test Issue", subheading: "1 plate", lines: ["Plate 1 — Mara Venn"], ticks: 0, footer: "MeyMultiverse bible export" },
  { plateLabel: "PLATE I · STARTER CHART", heading: "Mara Venn", subheading: "The Harbour Ferryman", lines: ["Ferryman of the Harbour Steps.", "Tide Lifting — Lift · +12 PTS", "Pool 100 PTS · Spent 30 PTS · Remaining 70 PTS"], ticks: 4, footer: "POOL 100 PTS" },
]);
const zip = buildZip([
  { name: "manifest.json", content: JSON.stringify({ workspace: "Starter Chart" }) },
  { name: "entries/character/mara.md", content: "# Mara Venn\n" },
]);
mkdirSync("/tmp/opencode/mm-exports", { recursive: true });
writeFileSync("/tmp/opencode/mm-exports/sample-issue.pdf", pdf);
writeFileSync("/tmp/opencode/mm-exports/sample-bible.zip", zip);
const pdfText = new TextDecoder().decode(pdf.slice(0, 8));
const zipText = new TextDecoder().decode(zip.slice(0, 2));
console.log(`pdf header=${JSON.stringify(pdfText)} bytes=${pdf.length} pages~${(new TextDecoder().decode(pdf).match(/\/Type \/Page[^s]/g) ?? []).length}`);
console.log(`zip header=${zipText} bytes=${zip.length} crc32(test)=${crc32(new TextEncoder().encode("test"))}`);
if (!pdfText.startsWith("%PDF") || zipText !== "PK") process.exit(1);
console.log("export builders green");
