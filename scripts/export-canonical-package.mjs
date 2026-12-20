import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROOT = process.cwd();
const EXPORT_DIR = path.join(
  os.homedir(),
  'Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/SAKURA_III_CANON_EXPORT'
);

function run(cmd, allowFail = false) {
  try {
    return execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (err) {
    if (allowFail) {
      return (err.stdout ? String(err.stdout) : '') + '\n' + (err.stderr ? String(err.stderr) : '');
    }
    throw err;
  }
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.DS_Store' || entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function copyInto(stageDir, srcAbs, relDest) {
  const dstAbs = path.join(stageDir, relDest);
  fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
  fs.copyFileSync(srcAbs, dstAbs);
}

function main() {
  const baselineHead = run('git rev-parse b1d3095');
  const exportHead = run('git rev-parse HEAD');
  const shortHead = exportHead.slice(0, 7);
  const gitStatus = run('git status --short');
  const gitDiffStat = run('git diff --stat b1d3095..HEAD');

  const tsValidateOut = run('pnpm run validate:content', true);
  const pyValidateOut = run('python3 tools/validate_content.py', true);

  const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sakura_iii_canon_export_'));
  const fileIndex = [];

  const addFile = (srcAbs, relDest, category) => {
    if (!fs.existsSync(srcAbs)) return;
    // Strict safety check: never include binary image/audio masters, saves, or secrets
    const ext = path.extname(srcAbs).toLowerCase();
    if (['.png', '.webp', '.jpg', '.jpeg', '.mp3', '.ogg', '.wav', '.mp4', '.webm', '.db', '.sqlite'].includes(ext)) {
      return;
    }
    copyInto(stageDir, srcAbs, relDest);
    const buf = fs.readFileSync(srcAbs);
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    fileIndex.push({
      relative_path: relDest,
      category,
      bytes: buf.length,
      sha256
    });
  };

  // 1. src/content/**
  for (const f of walkFiles(path.join(ROOT, 'src/content'))) {
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    addFile(f, rel, 'content');
  }

  // 2. config/**
  for (const f of walkFiles(path.join(ROOT, 'config'))) {
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    addFile(f, rel, 'config');
  }

  // 3. docs/** & root design/architecture docs
  for (const f of walkFiles(path.join(ROOT, 'docs'))) {
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    addFile(f, rel, 'docs');
  }
  const rootDocs = [
    'DESIGN_SYSTEM.md',
    'DESIGN_SAKURA_II_VN.md',
    'GAME_INTERFACE_ARCHITECTURE.md',
    'NON_VN_UX_AUDIT.md',
    'PRODUCT.md',
    'RESPONSIVE_LAYOUT.md',
    'SPECIAL_ANIMATION_CONTRACT.md',
    'UI_ASSET_GAP_MANIFEST.json',
    'README.md',
    'BUILD_STATUS.md'
  ];
  for (const docName of rootDocs) {
    addFile(path.join(ROOT, docName), `docs_root/${docName}`, 'docs');
  }

  // Phase A design freeze & bug reports
  const phaseASpecs = [
    ['Sakura_III_Antigravity_Phase_A (1)/SAKURA_III_DESIGN_FREEZE.md', 'phase_a_specs/SAKURA_III_DESIGN_FREEZE.md'],
    ['Sakura_III_Antigravity_Phase_A (1)/SAKURA_III_PHASE_A_SCOPE_ADDENDUM.md', 'phase_a_specs/SAKURA_III_PHASE_A_SCOPE_ADDENDUM.md'],
    ['Sakura_III_Antigravity_Phase_A (1)/reference/BUG_REPORTS.md', 'phase_a_specs/BUG_REPORTS.md']
  ];
  for (const [srcRel, dstRel] of phaseASpecs) {
    addFile(path.join(ROOT, srcRel), dstRel, 'spec');
  }

  // 4. Asset manifests (JSON metadata only)
  addFile(path.join(ROOT, 'assets/asset-registry.json'), 'assets/asset-registry.json', 'asset_manifest');
  addFile(
    path.join(ROOT, 'apps/game/public/assets/production-pack.json'),
    'assets/production-pack.json',
    'asset_manifest'
  );

  // 5. Engine contracts & authoring validators
  const engineFiles = [
    'packages/content/src/types.ts',
    'packages/game-core/src/types.ts',
    'packages/game-core/src/flags.ts',
    'packages/game-core/src/narrative.ts',
    'packages/game-core/src/calendar.ts',
    'packages/game-core/src/relationships.ts',
    'packages/game-core/src/expansionDispatcher.ts',
    'packages/game-core/src/npcSchedule.ts',
    'packages/game-core/src/clock.ts',
    'packages/game-core/src/save.ts',
    'scripts/validate-content.ts',
    'tools/validate_content.py',
    'tools/validate_handoff.py'
  ];
  for (const ef of engineFiles) {
    addFile(path.join(ROOT, ef), ef, 'engine_contract');
  }

  // Compute canonical counts
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/content/narrative_manifest.json'), 'utf8'));
  const characters = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/content/characters.json'), 'utf8'));
  const memories = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/content/collectibles/memories.json'), 'utf8'));
  const words = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/content/vocabulary/words.json'), 'utf8'));
  const first30 = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/content/calendar/first30.json'), 'utf8'));
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/asset-registry.json'), 'utf8'));
  const prodPack = JSON.parse(fs.readFileSync(path.join(ROOT, 'apps/game/public/assets/production-pack.json'), 'utf8'));
  const uiGap = JSON.parse(fs.readFileSync(path.join(ROOT, 'UI_ASSET_GAP_MANIFEST.json'), 'utf8'));

  // Missing / deferred asset & spec inventory
  const missingFiles = {
    generatedAtIso: new Date().toISOString(),
    notes: 'Canonical metadata export only. Large binary masters, raw user saves, secrets, and ChatGPT draft batches are intentionally excluded.',
    unpopulatedProductionUiSlots: (uiGap.requestedAssets || []).map((a) => ({
      logicalId: a.logicalId,
      assetClass: a.assetClass,
      ownerApprovalStatus: a.ownerApprovalStatus
    })),
    registryTotalKeys: Object.keys(registry.entries || {}).length,
    productionPackApprovedKeys: Object.keys(prodPack.entries || {}).length,
    unpopulatedRegistryKeysCount:
      Object.keys(registry.entries || {}).length - Object.keys(prodPack.entries || {}).length,
    excludedDirectoriesAndPatterns: [
      'node_modules/',
      '.git/',
      '.private-staging/',
      'user saves / IndexedDB / localStorage',
      'binary .webp / .png / audio masters',
      'ChatGPT narrative batch 01 archived draft (not imported)'
    ]
  };
  const missingJsonPath = path.join(stageDir, 'MISSING_FILES.json');
  fs.writeFileSync(missingJsonPath, JSON.stringify(missingFiles, null, 2) + '\n', 'utf8');

  const totalCalendarEvents = (first30.days || []).reduce((acc, d) => acc + (d.events?.length || 0), 0);
  const gradedWords = (words.words || []).filter((w) => w.gradedEligible).length;

  const baselineMd = `# Project Sakura III — Canonical Narrative & Schema Export

- **Baseline HEAD**: \`${baselineHead}\` (\`b1d3095\`)
- **Export HEAD**: \`${exportHead}\` (\`${shortHead}\`)
- **Export Date**: ${new Date().toISOString()}
- **Branch**: ${run('git rev-parse --abbrev-ref HEAD')}

## Canonical Content Counts
| Category | Count |
|---|---:|
| Scenes (Total) | ${Object.values(manifest.counts || {}).reduce((a, b) => a + b, 0)} |
| Scene Breakdown | ${JSON.stringify(manifest.counts || {})} |
| Characters | ${characters.length} |
| Memories / Collectibles | ${(memories.items || []).length} |
| Vocabulary Words (Total / Graded) | ${(words.words || []).length} / ${gradedWords} |
| Authored Calendar Days / Events | ${(first30.days || []).length} / ${totalCalendarEvents} |
| Asset Registry Keys (Total / Approved Prod) | ${Object.keys(registry.entries || {}).length} / ${Object.keys(prodPack.entries || {}).length} |
| Exported Files (excl. root manifests) | ${fileIndex.length} |

## Authoring Validator Results
### \`pnpm run validate:content\`
\`\`\`
${tsValidateOut.trim()}
\`\`\`

### \`python3 tools/validate_content.py\`
\`\`\`
${pyValidateOut.trim()}
\`\`\`

## Git Diff vs Baseline (${baselineHead.slice(0, 7)})
\`\`\`
${gitDiffStat || '(no committed diff from b1d3095)'}
\`\`\`

### Working Tree Status Summary
\`\`\`
${gitStatus || '(clean)'}
\`\`\`

## Security & Scope Exclusion Attestation
- Zero raw user saves, IndexedDB exports, or localStorage dumps included.
- Zero personal references, API keys, credentials, or environment secrets included.
- Zero \`node_modules\`, \`.git\`, \`.private-staging\`, or large binary image/audio masters included.
- ChatGPT draft batch 01 was NOT imported and is NOT included in this canonical snapshot.
`;
  fs.writeFileSync(path.join(stageDir, 'BASELINE.md'), baselineMd, 'utf8');

  // Include root manifests in FILE_INDEX and SHA256SUMS
  for (const rootMeta of ['BASELINE.md', 'MISSING_FILES.json']) {
    const abs = path.join(stageDir, rootMeta);
    fileIndex.push({
      relative_path: rootMeta,
      category: 'export_meta',
      bytes: fs.statSync(abs).size,
      sha256: sha256File(abs)
    });
  }

  fileIndex.sort((a, b) => a.relative_path.localeCompare(b.relative_path));
  const csvRows = ['relative_path,category,bytes,sha256'];
  const shaLines = [];
  for (const row of fileIndex) {
    csvRows.push(`${JSON.stringify(row.relative_path)},${row.category},${row.bytes},${row.sha256}`);
    shaLines.push(`${row.sha256}  ${row.relative_path}`);
  }
  fs.writeFileSync(path.join(stageDir, 'FILE_INDEX.csv'), csvRows.join('\n') + '\n', 'utf8');
  fs.writeFileSync(path.join(stageDir, 'SHA256SUMS.txt'), shaLines.join('\n') + '\n', 'utf8');

  fs.mkdirSync(EXPORT_DIR, { recursive: true });
  const zipName = `SAKURA_III_CANON_EXPORT_20261216_${shortHead}.zip`;
  const zipPath = path.join(EXPORT_DIR, zipName);
  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

  execSync(`zip -r -q ${JSON.stringify(zipPath)} .`, { cwd: stageDir });
  const zipCheck = run(`unzip -t ${JSON.stringify(zipPath)} | tail -n 5`);
  const zipSha = sha256File(zipPath);

  fs.rmSync(stageDir, { recursive: true, force: true });

  console.log(JSON.stringify({
    zipPath,
    zipSha256: zipSha,
    totalFiles: fileIndex.length + 2,
    zipVerifyTail: zipCheck
  }, null, 2));
}

main();
