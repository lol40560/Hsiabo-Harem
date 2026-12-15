#!/usr/bin/env node
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateSyntheticPilotFixtures } from './generate-pilot-fixtures.mjs';
import { runAssetImport } from './import-production-assets.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

async function main() {
  const sourceDir = '.private-staging/pilot-synthetic-masters';
  const outDir = '.private-staging/pilot-runtime';
  const manifestPath = '.private-staging/pilot-pack.json';

  generateSyntheticPilotFixtures({ outDir: sourceDir });

  // 1. Dry-run report
  const dryReport = await runAssetImport({
    source: sourceDir,
    outDir,
    manifest: manifestPath,
    report: 'reports/v36a-synthetic-dry-run-report.json',
    dryRun: true,
    allowSynthetic: true
  });
  assert.equal(dryReport.summary.acceptedCount, 15, 'Synthetic pilot should validate 15 source assets (1 BG + 4 VN + 4 idle + 6 walk)');
  assert.equal(dryReport.summary.rejectedCount, 0);
  assert.equal(dryReport.summary.encodedCount, 0);

  // 2. Real isolated pilot import
  const applyReport = await runAssetImport({
    source: sourceDir,
    outDir,
    manifest: manifestPath,
    report: 'reports/v36a-synthetic-import-report.json',
    dryRun: false,
    force: true,
    allowSynthetic: true,
    basePrefix: './pilot-runtime'
  });
  assert.equal(applyReport.summary.acceptedCount, 15);
  assert.equal(applyReport.summary.encodedCount, 15);
  assert.equal(applyReport.summary.rejectedCount, 0);

  // 3. Repeated import idempotency check
  const idemReport = await runAssetImport({
    source: sourceDir,
    outDir,
    manifest: manifestPath,
    report: 'reports/v36a-synthetic-idempotent-report.json',
    dryRun: false,
    allowSynthetic: true,
    basePrefix: './pilot-runtime'
  });
  assert.equal(idemReport.summary.encodedCount, 0, 'Repeated import must encode 0 files');
  assert.equal(idemReport.summary.skippedIdempotentCount, 15, 'Repeated import must skip all 15 files idempotently');

  console.log('[pilot:synthetic] PASS:', JSON.stringify({
    dryRunAccepted: dryReport.summary.acceptedCount,
    imported: applyReport.summary.encodedCount,
    idempotentSkipped: idemReport.summary.skippedIdempotentCount,
    sourceToDesktopCompressionPct: applyReport.summary.sourceToDesktopCompressionPct
  }));
}

main().catch((err) => {
  console.error('[pilot:synthetic] ERROR:', err);
  process.exit(1);
});
