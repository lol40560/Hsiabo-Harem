import { travelFromMap } from './travel-from-map.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';
const OUT_DIR = path.resolve(process.cwd(), 'tests/e2e/screenshots-v35');
fs.mkdirSync(OUT_DIR, { recursive: true });

const VIEWPORTS = [
  { label: '1920x1080', width: 1920, height: 1080 },
  { label: '1440x900', width: 1440, height: 900 },
  { label: '1280x720', width: 1280, height: 720 },
  { label: '1024x768', width: 1024, height: 768 },
  { label: '844x390', width: 844, height: 390 },
  { label: '390x844', width: 390, height: 844 },
  { label: '360x740', width: 360, height: 740 }
];

const CAPTURED_INDEX = [];

async function snap(page, filename, description) {
  const vp = page.viewportSize() || { width: 1280, height: 720 };
  await page.screenshot({ path: path.join(OUT_DIR, filename) });
  CAPTURED_INDEX.push({
    filename,
    viewport: `${vp.width}x${vp.height}`,
    description
  });
}

async function advanceVnToEnd(page, maxSteps = 50) {
  for (let i = 0; i < maxSteps; i++) {
    const vnVis = await page.getByTestId('vn-overlay').isVisible().catch(() => false);
    const phoneVis = await page.getByTestId('vn-phone-overlay').isVisible().catch(() => false);
    if (!vnVis && !phoneVis) break;
    const choiceVisible = await page.getByTestId('vn-choice-0').isVisible().catch(() => false);
    if (choiceVisible) {
      await page.getByTestId('vn-choice-0').click();
    } else {
      const advVisible = await page.getByTestId('vn-advance-btn').isVisible().catch(() => false);
      if (advVisible) {
        await page.getByTestId('vn-advance-btn').click();
      }
    }
    await page.waitForTimeout(130);
  }
}

async function replaySceneFromQa(page, sceneId) {
  await page.getByTestId('rail-btn-menu').click();
  await page.getByTestId('modal-panel-menu').waitFor({ state: 'visible' });
  await page.getByTestId('open-dev-qa-btn').click();
  await page.getByTestId('qa-tab-scenes').click();
  await page.getByTestId('qa-scene-search').fill(sceneId);
  await page.getByTestId(`qa-replay-${sceneId}`).click();
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await page.waitForTimeout(420);
}

async function exitReplayScene(page) {
  const exitBtn = page.getByRole('button', { name: /退出/ });
  if (await exitBtn.isVisible().catch(() => false)) {
    await exitBtn.click();
  } else {
    await page.keyboard.press('Escape');
  }
  await page.waitForTimeout(220);
}

async function samplePerf(page, label) {
  return page.evaluate(async (sampleLabel) => {
    const frames = [];
    let last = performance.now();
    await new Promise((resolve) => {
      let count = 0;
      const tick = (now) => {
        frames.push(now - last);
        last = now;
        count += 1;
        if (count >= 45) resolve(undefined);
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const sorted = [...frames].sort((a, b) => a - b);
    const avgMs = frames.reduce((s, v) => s + v, 0) / frames.length;
    const p95Ms = sorted[Math.floor(sorted.length * 0.95)] ?? avgMs;
    const nav = performance.getEntriesByType('navigation')[0];
    const perfWithMem = performance;
    const memoryMb = perfWithMem.memory
      ? Math.round((perfWithMem.memory.usedJSHeapSize / (1024 * 1024)) * 100) / 100
      : null;
    return {
      label: sampleLabel,
      avgFrameMs: Math.round(avgMs * 100) / 100,
      p95FrameMs: Math.round(p95Ms * 100) / 100,
      estimatedFps: Math.round((1000 / Math.max(1, avgMs)) * 10) / 10,
      loadEventEndMs: nav ? Math.round(nav.loadEventEnd) : null,
      jsHeapUsedMb: memoryMb,
      worldDebug: window.__HSIABO_WORLD_DEBUG__ ?? null
    };
  }, label);
}

async function run() {
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader']
  });

  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const failedResponses = [];
  const externalRequests = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
  });
  page.on('request', (req) => {
    const u = req.url();
    if (!u.startsWith('http://127.0.0.1') && !u.startsWith('data:') && !u.startsWith('blob:')) {
      externalRequests.push(u);
    }
  });

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.getByTestId('landing-play-btn').waitFor({ state: 'visible' });
  await snap(page, 'landing_1280x720.png', 'Landing showcase with Sakura branding slots');

  await page.getByTestId('landing-play-btn').click();
  await page.getByTestId('menu-open-newgame-flow-btn').waitFor({ state: 'visible' });
  await snap(page, 'main_menu_1280x720.png', 'Title screen & progressive menu');

  await page.getByTestId('menu-open-newgame-flow-btn').click();
  await page.getByTestId('difficulty-card-normal').click();
  await page.getByTestId('newgame-step1-next').click();
  await page.getByTestId('newgame-step2-next').click();
  await page.getByTestId('menu-new-game-btn').click();

  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await page.waitForTimeout(420);
  await snap(page, 'vn_day_1280x720.png', 'Daytime VN intro presentation');

  // VN History overlay
  await page.getByTestId('vn-history-btn').click();
  await page.getByTestId('vn-history-modal').waitFor({ state: 'visible' });
  await snap(page, 'vn_history_1280x720.png', 'VN Dialogue History drawer');
  await page.keyboard.press('Escape');
  await page.getByTestId('vn-history-modal').waitFor({ state: 'hidden' });

  await advanceVnToEnd(page);

  await page.getByTestId('phaser-world-host').waitFor({ state: 'visible' });
  await page.waitForFunction(() => Boolean(window.__HSIABO_WORLD_DEBUG__));
  await page.waitForTimeout(260);
  const initialInstanceId = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__?.instanceId);

  const overflowReport = [];
  const perfSamples = [];

  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(240);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    overflowReport.push({ viewport: vp.label, horizontalOverflow: hasOverflow });
    assert.equal(hasOverflow, false, `Horizontal overflow at ${vp.label}`);
    await snap(page, `bedroom_${vp.label}.png`, `Bedroom World HUD (${vp.label})`);
    if (vp.label === '1280x720' || vp.label === '390x844') {
      perfSamples.push(await samplePerf(page, `bedroom_${vp.label}`));
    }
  }

  // Mobile Phone OS & Mobile VN check (390x844)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(200);
  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-os').waitFor({ state: 'visible' });
  await page.waitForTimeout(220);
  await snap(page, 'phone_390x844.png', 'Mobile Portrait Full-screen Phone OS Home');
  await page.keyboard.press('Escape');

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(200);

  // Nighttime World HUD + Save/Load + Settings screenshots (enable Developer Mode once here)
  await page.getByTestId('rail-btn-menu').click();
  await page.getByTestId('modal-panel-menu').waitFor({ state: 'visible' });
  await snap(page, 'save_load_1280x720.png', 'Save & Load 10-slot metadata grid');

  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('theme-mode-select').selectOption('dark');
  await page.getByTestId('toggle-developer-mode').check();
  await page.waitForTimeout(160);
  await snap(page, 'settings_1280x720.png', 'Settings panel with Presentation Theme & Accessibility');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await snap(page, 'bedroom_night_1280x720.png', 'Nighttime / Fixed Dark World HUD');

  // Nighttime VN with QA scenario / replay
  await replaySceneFromQa(page, 'quiz.reported');
  await snap(page, 'vn_1char_night_1280x720.png', 'Nighttime VN Single-Character composition (50% anchor)');
  await exitReplayScene(page);

  // Switch back to follow_time (daytime Day 1 07:00) for clean daytime screenshots
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('theme-mode-select').selectOption('follow_time');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(160);

  // Travel to Classroom on clean Day 1 daytime, measure Classroom perf, and capture Rizz minigame
  await page.getByTestId('rail-btn-map').click();
  await travelFromMap(page, 'campus', 'classroom');
  await advanceVnToEnd(page);
  await page.waitForTimeout(260);
  await snap(page, 'classroom_1280x720.png', 'School Classroom World HUD & Sprite Anchoring');
  perfSamples.push(await samplePerf(page, 'classroom_1280x720'));

  // Walk in Classroom up column 1 to row <= 3 (adjacent to desk_0 [2, 2]) -> launch Rizz
  await page.keyboard.down('w');
  for (let s = 0; s < 25; s++) {
    const row = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__?.playerCell?.[1] ?? 10);
    if (row <= 3) break;
    await page.waitForTimeout(140);
  }
  await page.keyboard.up('w');
  await page.waitForTimeout(160);
  await page.getByTestId('context-interact-btn').waitFor({ state: 'visible' });
  await page.getByTestId('context-interact-btn').click();
  await page.getByRole('button', { name: /Rizz/ }).click();
  await page.getByTestId('rizz-minigame').waitFor({ state: 'visible' });
  await page.getByTestId('rizz-start-btn').click();
  await page.waitForTimeout(200);
  await snap(page, 'mg_rizz_1280x720.png', 'Minigame 4: Rizz Classroom Reaction Timing');
  await page.keyboard.press('Escape');

  // Populate rich isolated QA fixture ('fictional_romance_ready') for populated Journal/Memories/Shelf
  await page.getByTestId('rail-btn-menu').click();
  await page.getByTestId('open-dev-qa-btn').click();
  await page.getByRole('button', { name: 'QA 測試情境夾具' }).click();
  await page.getByTestId('qa-scenario-fictional_romance_ready').click();
  await page.waitForTimeout(300);

  // Student Planner, Bond Journal, Collection Journal, Memory Shelf, Map, Wallet
  await page.getByTestId('rail-btn-calendar').click();
  await page.getByTestId('calendar-view').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await snap(page, 'planner_1280x720.png', 'Student Planner (Student Notebook family)');

  await page.getByTestId('rail-btn-social').click();
  await page.getByTestId('social-modal').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await snap(page, 'bond_journal_1280x720.png', 'Character Bond Journal (Memories family)');

  await page.getByTestId('rail-btn-items').click();
  await page.getByTestId('collection-album-grid').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await snap(page, 'collection_1280x720.png', 'Collection Journal & Collectible Details');
  await page.getByRole('tab', { name: /臥室記憶架/ }).click();
  await page.getByTestId('memory-shelf-board').waitFor({ state: 'visible' });
  await page.waitForTimeout(180);
  await snap(page, 'memory_shelf_1280x720.png', '20-Cubby Bedroom Memory Display Shelf');

  await page.getByTestId('rail-btn-wallet').click();
  await page.getByTestId('wallet-modal').waitFor({ state: 'visible' });
  await page.waitForTimeout(180);
  await snap(page, 'wallet_1280x720.png', 'Wallet Cash Pouch, Simulated Card & Passbook Ledger');

  await page.getByTestId('rail-btn-map').click();
  await page.getByTestId('map-modal').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await snap(page, 'region_map_1280x720.png', 'Illustrated Region Map & Quick Travel');

  // Phone Home & Chat
  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-os').waitFor({ state: 'visible' });
  await page.waitForTimeout(180);
  await snap(page, 'phone_home_1280x720.png', 'Hsiabo Phone OS Home, Calendar Widget & 12 Apps');
  await page.getByTestId('phone-app-messages').click();
  await page.waitForTimeout(180);
  await snap(page, 'phone_chat_1280x720.png', 'Phone OS Messages & Group Thread');

  // Remaining 4 Minigames
  await page.getByRole('button', { name: /主畫面/ }).click();
  await page.getByTestId('phone-app-vocab').click();
  await page.getByRole('button', { name: /自由練習/ }).click();
  await page.getByTestId('vocab-quiz-active').waitFor({ state: 'visible' });
  await page.waitForTimeout(180);
  await snap(page, 'mg_vocab_1280x720.png', 'Minigame 1: Vocab School Worksheet Theme');
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-app-tasks').click();
  await page.getByRole('button', { name: /開啟標註筆記本/ }).click();
  await page.getByTestId('annotation-modal').waitFor({ state: 'visible' });
  await page.waitForTimeout(180);
  await snap(page, 'mg_annotation_1280x720.png', 'Minigame 2: Annotation Literature Book Spread');
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-app-vex').click();
  await page.getByRole('button', { name: /前往 VEX 競技場/ }).click();
  await page.getByTestId('vex-arena').waitFor({ state: 'visible' });
  await page.waitForTimeout(180);
  await snap(page, 'mg_vex_1280x720.png', 'Minigame 3: VEX Robotics Engineering Workbench');
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-wallet').click();
  await page.getByRole('button', { name: /星旅桌面遊戲/ }).click();
  await page.getByTestId('hsr-pc-modal').waitFor({ state: 'visible' });
  await page.waitForTimeout(180);
  await snap(page, 'mg_hsr_1280x720.png', 'Minigame 5: In-World Fictional PC Game Launcher');
  await page.keyboard.press('Escape');

  // VN Compositions: 2-char, 3-char, 4+ rotation, choices, CG, Mobile 390x844
  await replaySceneFromQa(page, 'big_a.daily.01');
  await snap(page, 'vn_2char_1280x720.png', 'VN 2-Character Composition (32% / 68% anchors)');
  await exitReplayScene(page);

  await replaySceneFromQa(page, 'exp3.mixed.016');
  await snap(page, 'vn_3char_1280x720.png', 'VN 3-Character Composition (20% / 50% / 80% anchors)');
  await exitReplayScene(page);

  await replaySceneFromQa(page, 'exp3.mixed.001');
  await page.getByTestId('vn-multicast-pill').waitFor({ state: 'visible' });
  await snap(page, 'vn_4plus_1280x720.png', 'VN 4+ Cast Dynamic 3-Slot Speaker Rotation');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(220);
  await snap(page, 'vn_390x844.png', 'Mobile Portrait VN Presentation');
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(160);
  await exitReplayScene(page);

  await replaySceneFromQa(page, 'jj.mun.02');
  for (let i = 0; i < 12; i++) {
    if (await page.getByTestId('vn-choice-0').isVisible().catch(() => false)) break;
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(130);
  }
  await page.getByTestId('vn-choice-0').waitFor({ state: 'visible' });
  await snap(page, 'vn_choices_1280x720.png', 'VN Interactive Choice Stack');
  await exitReplayScene(page);

  await replaySceneFromQa(page, 'qvb.ending.romance');
  await page.getByTestId('vn-cg-layer').waitFor({ state: 'visible' });
  await snap(page, 'vn_cg_1280x720.png', 'VN Ending CG Presentation Stage');
  await exitReplayScene(page);

  const finalInstanceId = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__?.instanceId);
  assert.equal(finalInstanceId, initialInstanceId, 'Phaser world must remain mounted without remounts across all v3.5 views');

  const perfReport = {
    milestone: 'v3.5 — Project Sakura: Game Experience',
    timestamp: new Date().toISOString(),
    baseUrl: BASE_URL,
    viewportChecks: overflowReport,
    perfSamples,
    runtimeHealth: {
      consoleErrorCount: consoleErrors.length,
      pageErrorCount: pageErrors.length,
      failedHttpCount: failedResponses.length,
      externalRequestCount: externalRequests.length
    }
  };
  fs.writeFileSync(path.join(OUT_DIR, 'perf-v35.json'), JSON.stringify(perfReport, null, 2));

  const sheetLines = [
    '# Project Sakura v3.5 Visual Contact Sheet',
    '',
    `Generated: ${perfReport.timestamp}`,
    `Runtime Health: ${consoleErrors.length} console errors, ${pageErrors.length} page errors, ${failedResponses.length} failed responses, ${externalRequests.length} external requests.`,
    '',
    '| Screenshot | Viewport | Description |',
    '| --- | --- | --- |',
    ...CAPTURED_INDEX.map(
      (item) => `| [${item.filename}](./${item.filename}) | \`${item.viewport}\` | ${item.description} |`
    ),
    ''
  ];
  fs.writeFileSync(path.join(OUT_DIR, 'CONTACT_SHEET.md'), sheetLines.join('\n'));

  assert.deepEqual(failedResponses, [], `HTTP >= 400: ${failedResponses.join('; ')}`);
  assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
  assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
  assert.deepEqual(externalRequests, [], `External requests: ${externalRequests.join('; ')}`);

  await browser.close();
  console.log(`[v3.5 Capture] Captured ${CAPTURED_INDEX.length} screenshots + CONTACT_SHEET.md + perf-v35.json`);
}

run().catch((err) => {
  console.error('[v3.5 Capture] FAILED:', err);
  process.exit(1);
});
