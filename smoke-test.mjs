/**
 * smoke-test.mjs — tests unpdf PDF extraction against a real file with ligature repair.
 * Usage:
 *   node smoke-test.mjs "F:\path\to\resume.pdf"
 *   node smoke-test.mjs "file:///F:/path/to/resume.pdf"
 */
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { getDocumentProxy, extractText } from "unpdf";
import { initPdfPolyfills, repairLigatures } from "./lib/textUtils.ts";

initPdfPolyfills();

const arg = process.argv[2];
if (!arg) {
  console.error("Usage: node smoke-test.mjs <path-or-file-url>");
  process.exit(1);
}

// Accept both plain Windows paths and file:// URLs
const filePath = arg.startsWith("file://") ? fileURLToPath(arg) : arg;

console.log(`\nReading: ${filePath}`);

let buffer;
try {
  buffer = await readFile(filePath);
} catch (e) {
  console.error(`❌  Could not read file: ${e.message}`);
  process.exit(1);
}

console.log(`File size: ${(buffer.length / 1024).toFixed(1)} KB`);

try {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { totalPages, text } = await extractText(pdf, { mergePages: true });
  const rawText = text?.trim() ?? "";
  const repaired = repairLigatures(rawText);

  console.log(`\n✅  Extracted & Repaired successfully`);
  console.log(`   Pages     : ${totalPages}`);
  console.log(`   Characters: ${repaired.length}`);
  console.log(`\n--- First 600 chars of repaired text ---`);
  console.log(repaired.slice(0, 600));
  console.log("---");

  if (repaired.length === 0) {
    console.warn("\n⚠️  Warning: text is empty (image-only or no extractable content)");
  }
} catch (e) {
  console.error(`\n❌  Extraction failed: ${e.message}`);
  process.exit(1);
}
