/**
 * Manual smoke test for lib/ai-extract.ts — run with: npx tsx scripts/test-ai-extract.ts
 * First run downloads the model (~300MB) into the transformers cache.
 */
import { extractWithLocalModel } from "../lib/ai-extract";

const samples = [
  // A shape the regex struggles with: no "at/to/from" merchant marker
  "Dear customer, OMR 4.500 debited card ****0033 SPINNEYS MUSCAT 12/07/2026. Avl bal OMR 98.750",
  // Arabic credit
  "تم إيداع مبلغ 850.000 ر.ع في حساب ****4455 راتب شهر يوليو بتاريخ 2026-07-01",
];

async function main() {
  for (const msg of samples) {
    console.log("SMS:", msg);
    const t0 = Date.now();
    const out = await extractWithLocalModel(msg, {
      loadTimeoutMs: 300_000,
      generateTimeoutMs: 120_000,
    });
    console.log(`→ (${((Date.now() - t0) / 1000).toFixed(1)}s)`, JSON.stringify(out, null, 2));
    console.log();
  }
}

main();
