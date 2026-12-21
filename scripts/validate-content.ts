import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALL_SCENES,
  ASSET_REGISTRY,
  AssetResolver,
  CHARACTER_BY_ID,
  CONTENT_COVERAGE,
  EXPANSION_ARCS,
  EXPANSION_SCENE_META,
  FIRST30_CALENDAR,
  MEMORIES_CATALOG,
  NARRATIVE_MANIFEST,
  OUTING_CATALOG,
  SCENES_BY_ID,
  VOCAB_QUESTIONS,
  VOCAB_WORDS,
  WORLD_LAYOUTS
} from '../packages/content/src/index.ts';
import { ALL_KNOWN_EXTERNAL_FLAGS } from '../packages/game-core/src/index.ts';
import sha256Expected from '../config/content-sha256.json' with { type: 'json' };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const errors: string[] = [];

// 1. Verify immutable content SHA-256 hashes
for (const [relPath, expectedHash] of Object.entries(sha256Expected)) {
  const fullPath = path.join(rootDir, 'src', 'content', relPath);
  if (!fs.existsSync(fullPath)) {
    errors.push(`Missing content file: ${relPath}`);
    continue;
  }
  const actualHash = crypto.createHash('sha256').update(fs.readFileSync(fullPath)).digest('hex');
  if (actualHash !== expectedHash) {
    errors.push(`SHA-256 mismatch for ${relPath}: got ${actualHash}, expected ${expectedHash}`);
  }
}

// 2. Verify canonical counts
let lineCount = 0;
let choiceCount = 0;
let optionCount = 0;
let endingCount = 0;

for (const scene of ALL_SCENES) {
  if (scene.category === 'endings') endingCount++;
  const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));
  if (!nodeMap.has(scene.entry)) {
    errors.push(`Scene ${scene.id} missing entry node ${scene.entry}`);
  }

  // BFS reachability to at least one end node
  const visited = new Set<string>();
  const queue = [scene.entry];
  let reachesEnd = false;
  while (queue.length > 0) {
    const curId = queue.shift()!;
    if (visited.has(curId)) continue;
    visited.add(curId);
    const node = nodeMap.get(curId);
    if (!node) {
      errors.push(`Scene ${scene.id} dangling node reference: ${curId}`);
      continue;
    }
    if (node.type === 'line') {
      if (!CHARACTER_BY_ID[node.speaker]) {
        errors.push(`Scene ${scene.id} node ${node.id} unknown speaker ${node.speaker}`);
      }
      queue.push(node.next);
    } else if (node.type === 'choice') {
      for (const ch of node.choices) {
        queue.push(ch.next);
      }
    } else if (node.type === 'end') {
      reachesEnd = true;
    }
  }
  if (!reachesEnd) {
    errors.push(`Scene ${scene.id} never reaches an end node`);
  }

  for (const node of scene.nodes) {
    if (node.type === 'line') {
      lineCount++;
      const matches = [node.text, node.textVariant?.text ?? ''].flatMap((text) => text.match(/\{\{[^}]+\}\}/g) ?? []);
      for (const tok of matches) {
        if (tok !== '{{resources.stellar_jade}}') {
          errors.push(`Unsupported interpolation token ${tok} in ${scene.id}`);
        }
      }
    } else if (node.type === 'choice') {
      choiceCount++;
      optionCount += node.choices.length;
    }
  }
}

const checks: Array<[string, number, number]> = [
  ['scenes', ALL_SCENES.length, 1002],
  ['lines', lineCount, 6937],
  ['choices', choiceCount, 169],
  ['choiceOptions', optionCount, 410],
  ['endings', endingCount, 32],
  ['calendarDays', FIRST30_CALENDAR.days.length, 30],
  [
    'calendarEvents',
    FIRST30_CALENDAR.days.reduce((acc, d) => acc + d.events.length, 0),
    228
  ],
  ['words', VOCAB_WORDS.length, 196],
  ['gradedEligibleWords', VOCAB_WORDS.filter((w) => w.gradedEligible).length, 189],
  ['questions', VOCAB_QUESTIONS.length, 567],
  ['memories', MEMORIES_CATALOG.length, 70],
  ['outings', OUTING_CATALOG.length, 35],
  ['mapTemplates', Object.keys(WORLD_LAYOUTS.scenes).length, 24]
];

// Verify expansion v3 metadata cross-references
const exp3Scenes = ALL_SCENES.filter((s) => s.id.startsWith('exp3.'));
if (exp3Scenes.length !== 693) {
  errors.push(`Expected 693 exp3 scenes, got ${exp3Scenes.length}`);
}
for (const s of exp3Scenes) {
  const meta = EXPANSION_SCENE_META[s.id];
  if (!meta) {
    errors.push(`Missing expansion dispatch metadata for ${s.id}`);
    continue;
  }
  if (meta.previousSceneId && !SCENES_BY_ID[meta.previousSceneId]) {
    errors.push(`Expansion scene ${s.id} references unknown previousSceneId ${meta.previousSceneId}`);
  }
  if (meta.variantOf && !SCENES_BY_ID[meta.variantOf]) {
    errors.push(`Expansion scene ${s.id} references unknown variantOf ${meta.variantOf}`);
  }
}
if (EXPANSION_ARCS.length !== 35) {
  errors.push(`Expected 35 expansion arcs, got ${EXPANSION_ARCS.length}`);
}
for (const arc of EXPANSION_ARCS) {
  if (!SCENES_BY_ID[arc.prerequisite]) {
    errors.push(`Arc ${arc.id} references unknown prerequisite ${arc.prerequisite}`);
  }
  for (const sid of arc.scenes) {
    if (!SCENES_BY_ID[sid]) {
      errors.push(`Arc ${arc.id} references unknown scene ${sid}`);
    }
  }
}

for (const [label, got, exp] of checks) {
  if (got !== exp) {
    errors.push(`Count mismatch for ${label}: got ${got}, expected ${exp}`);
  }
}

// 3. Verify asset registry and 49 logical story keys
const resolver = new AssetResolver(ASSET_REGISTRY, './');
for (const key of NARRATIVE_MANIFEST.assetKeys) {
  const res = resolver.resolve(key);
  if (res.isFallback) {
    errors.push(`Story asset key missing from registry: ${key}`);
  }
}
if (Object.keys(ASSET_REGISTRY.entries).length !== 1150) {
  errors.push(`Expected 1150 registry entries, got ${Object.keys(ASSET_REGISTRY.entries).length}`);
}

// 4. Verify externalOrDefaultFlags coverage
const coverageFlags = new Set(CONTENT_COVERAGE.externalOrDefaultFlags);
for (const f of coverageFlags) {
  if (!ALL_KNOWN_EXTERNAL_FLAGS.includes(f)) {
    errors.push(`Unhandled external flag in engine: ${f}`);
  }
}

// 5. Verify calendar scene references
for (const day of FIRST30_CALENDAR.days) {
  for (const ev of day.events) {
    if (ev.sceneId && !SCENES_BY_ID[ev.sceneId]) {
      errors.push(`Calendar event ${ev.id} references unknown sceneId ${ev.sceneId}`);
    }
  }
}

const report = {
  status: errors.length === 0 ? 'PASS' : 'FAIL',
  scenes: ALL_SCENES.length,
  lines: lineCount,
  choices: choiceCount,
  choiceOptions: optionCount,
  endings: endingCount,
  registryKeys: Object.keys(ASSET_REGISTRY.entries).length,
  externalFlagsCovered: ALL_KNOWN_EXTERNAL_FLAGS.length,
  errors
};

console.log(JSON.stringify(report, null, 2));
if (errors.length > 0) {
  process.exit(1);
}
