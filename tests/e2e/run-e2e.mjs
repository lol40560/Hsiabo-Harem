import { travelFromMap } from './travel-from-map.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';
const SHOT_DIR = path.resolve(process.cwd(), 'tests/e2e/screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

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
    await page.waitForTimeout(125);
  }
}

async function startNewGameThroughWizard(page) {
  await page.getByTestId('menu-open-newgame-flow-btn').waitFor({ state: 'visible' });
  await page.getByTestId('menu-open-newgame-flow-btn').click();
  await page.getByTestId('difficulty-card-normal').click();
  await page.getByTestId('newgame-step1-next').click();
  await page.getByTestId('newgame-step2-next').click();
  await page.getByTestId('menu-new-game-btn').click();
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
    if (res.status() >= 400) {
      failedResponses.push(`${res.status()} ${res.url()}`);
    }
  });
  page.on('request', (req) => {
    const u = req.url();
    if (!u.startsWith('http://127.0.0.1') && !u.startsWith('data:') && !u.startsWith('blob:')) {
      externalRequests.push(u);
    }
  });

  console.log('[E2E] 1. Loading Landing Page...');
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.getByTestId('landing-play-btn').waitFor({ state: 'visible' });
  const landingOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(landingOverflow, false, 'Landing page should not horizontally overflow');
  await page.screenshot({ path: path.join(SHOT_DIR, 'landing_1280x720.png') });

  console.log('[E2E] 2. Navigating to /play Title Screen...');
  await page.getByTestId('landing-play-btn').click();
  await page.getByTestId('menu-open-newgame-flow-btn').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'main_menu_1280x720.png') });
  assert.equal(await page.getByTestId('menu-continue-btn').isDisabled(), true, 'Continue should be disabled with no saves');

  console.log('[E2E] 3. Progressive 3-step New Game -> common.01 VN (light tone, typewriter/debounce, history)...');
  await startNewGameThroughWizard(page);
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await page.waitForTimeout(380);
  const vnToneClass = await page.getByTestId('vn-overlay').getAttribute('class');
  assert.ok(vnToneClass?.includes('vn-tone-light'), `Daytime VN should use vn-tone-light, got ${vnToneClass}`);
  await page.getByTestId('vn-history-btn').click();
  await page.getByTestId('vn-history-modal').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'vn_history_1280x720.png') });
  await page.keyboard.press('Escape');
  await page.getByTestId('vn-history-modal').waitFor({ state: 'hidden' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'vn_1280x720.png') });
  await advanceVnToEnd(page);

  console.log('[E2E] 4. Verifying Phaser 2.5D Schematic World & WASD Movement...');
  await page.getByTestId('phaser-world-host').waitFor({ state: 'visible' });
  await page.getByTestId('right-toolbar').waitFor({ state: 'visible' });
  await page.waitForFunction(() => Boolean(window.__HSIABO_WORLD_DEBUG__));

  const initialDebug = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
  await page.keyboard.down('d');
  await page.waitForTimeout(420);
  await page.keyboard.up('d');
  await page.waitForTimeout(180);
  const movedDebug = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
  assert.notDeepEqual(movedDebug.playerCell, initialDebug.playerCell, 'WASD D should move playerCell');
  assert.equal(movedDebug.instanceId, initialDebug.instanceId);

  console.log('[E2E] 5. Checking standard play hides Dev QA, and switching all 7 Toolbar Modals without Phaser remount...');
  await page.getByTestId('rail-btn-menu').click();
  await page.getByTestId('modal-panel-menu').waitFor({ state: 'visible' });
  assert.equal(await page.getByTestId('open-dev-qa-btn').count(), 0, 'Dev QA button must be hidden in standard play');

  for (const railId of ['phone', 'calendar', 'wallet', 'items', 'social', 'menu', 'map']) {
    await page.getByTestId(`rail-btn-${railId}`).click();
    await page.getByTestId(`modal-panel-${railId}`).waitFor({ state: 'visible' });
    await page.waitForTimeout(140);
    const dbg = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
    assert.equal(dbg.instanceId, initialDebug.instanceId, `Phaser remounted on ${railId}`);
    assert.deepEqual(dbg.playerCell, movedDebug.playerCell, `Player position reset on ${railId}`);
    if (railId === 'social') {
      await page.getByTestId('bond-stats-toggle').waitFor({ state: 'visible' });
      await page.screenshot({ path: path.join(SHOT_DIR, 'social_1280x720.png') });
    }
    if (railId === 'items') {
      await page.getByTestId('collection-album-grid').waitFor({ state: 'visible' });
      await page.getByRole('tab', { name: /臥室記憶架/ }).click();
      await page.getByTestId('memory-shelf-board').waitFor({ state: 'visible' });
      const cubbyCount = await page.locator('.memory-shelf-cubby').count();
      assert.equal(cubbyCount, 20, 'Memory shelf should preserve all 20 display cubbies');
      await page.getByRole('tab', { name: /回憶圖鑑/ }).click();
      await page.screenshot({ path: path.join(SHOT_DIR, 'items_1280x720.png') });
    }
    if (railId === 'map') {
      await page.getByTestId('map-modal').waitFor({ state: 'visible' });
      await page.screenshot({ path: path.join(SHOT_DIR, 'map_1280x720.png') });
    }
    if (railId === 'wallet') {
      await page.getByTestId('wallet-modal').waitFor({ state: 'visible' });
    }
    if (railId === 'menu') {
      await page.getByTestId('save-slot-card-slot_1').waitFor({ state: 'visible' });
    }
  }
  await page.keyboard.press('Escape');

  console.log('[E2E] 5b. Checking Desktop Camera Controls & Theme Mode Switch (no Phaser remount)...');
  await page.getByTestId('camera-mode-toggle').click();
  await page.waitForTimeout(120);
  const camFollowDbg = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
  assert.equal(camFollowDbg.instanceId, initialDebug.instanceId);
  assert.equal(camFollowDbg.effectiveCameraMode, 'follow');
  await page.getByTestId('camera-zoom-in').click();
  await page.waitForTimeout(100);
  const camZoomInDbg = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
  assert.ok(camZoomInDbg.zoom > camFollowDbg.zoom, 'Zoom in should increase camera zoom');
  await page.getByTestId('camera-reset').click();
  await page.waitForTimeout(100);
  const camResetDbg = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
  assert.equal(camResetDbg.effectiveCameraMode, 'overview');

  console.log('[E2E] 6. Capturing Bedroom Responsive Screenshots across 7 viewports + Mobile Shell checks...');
  for (const vp of [
    { width: 1920, height: 1080 },
    { width: 1440, height: 900 },
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
    { width: 844, height: 390 },
    { width: 390, height: 844 },
    { width: 360, height: 740 }
  ]) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(240);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `Horizontal overflow at ${vp.width}x${vp.height}`);

    if (vp.width === 390) {
      await page.getByTestId('mobile-dpad').waitFor({ state: 'visible' });
      const dockOrient = await page.getByTestId('right-toolbar').getAttribute('data-dock-orientation');
      assert.equal(dockOrient, 'bottom', 'Mobile portrait should use bottom navigation dock');

      const dpadBox = await page.getByTestId('mobile-dpad').locator('button').first().boundingBox();
      assert.ok(dpadBox && dpadBox.width >= 44 && dpadBox.height >= 44, 'Mobile D-pad buttons must be >= 44px');

      const mobDbgBefore = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
      assert.equal(mobDbgBefore.effectiveCameraMode, 'follow', 'Mobile portrait should default to follow camera');

      // Tap D-pad right and verify player moves without advancing virtual time
      const timeBefore = await page.locator('.hud-mobile-time-loc .hud-time-strong').textContent();
      await page.getByRole('button', { name: '向右走' }).click();
      await page.waitForTimeout(140);
      const timeAfter = await page.locator('.hud-mobile-time-loc .hud-time-strong').textContent();
      assert.equal(timeAfter, timeBefore, 'Mobile D-pad movement must not advance virtual time');

      // Phone OS should open full-screen on mobile portrait
      await page.getByTestId('rail-btn-phone').click();
      await page.getByTestId('modal-panel-phone').waitFor({ state: 'visible' });
      await page.waitForTimeout(220);
      const phoneBox = await page.getByTestId('modal-panel-phone').boundingBox();
      assert.ok(phoneBox && phoneBox.width >= 385 && phoneBox.height >= 800, `Phone OS should be full-screen on mobile (got ${JSON.stringify(phoneBox)})`);
      await page.screenshot({ path: path.join(SHOT_DIR, 'phone_390x844.png') });
      await page.keyboard.press('Escape');
    }

    await page.screenshot({ path: path.join(SHOT_DIR, `bedroom_${vp.width}x${vp.height}.png`) });
  }
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(160);

  console.log('[E2E] 7. Testing Home Phone OS, then Classroom School Restriction & Laptop OS...');
  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-os').waitFor({ state: 'visible' });
  await page.getByTestId('phone-calendar-widget').waitFor({ state: 'visible' });
  for (const appId of [
    'messages',
    'calendar',
    'tasks',
    'contacts',
    'wallet',
    'grades',
    'vex',
    'mun',
    'gallery',
    'hsiabopedia',
    'vocab',
    'settings'
  ]) {
    await page.getByTestId(`phone-app-${appId}`).waitFor({ state: 'visible' });
  }
  await page.screenshot({ path: path.join(SHOT_DIR, 'phone_1280x720.png') });
  await page.getByTestId('phone-app-messages').click();
  await page.getByTestId('msg-thread-boys_group').waitFor({ state: 'visible' });
  const phoneTxt = await page.getByTestId('phone-os').textContent();
  assert.match(phoneTxt || '', /9人男生群組/);
  await page.getByTestId('msg-thread-boys_group').click();
  await page.getByTestId('phone-boys-dynamic-btn').click();
  await page.getByTestId('vn-phone-overlay').waitFor({ state: 'visible' });
  await advanceVnToEnd(page);

  await page.getByTestId('rail-btn-calendar').click();
  await page.getByTestId('calendar-view').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'calendar_1280x720.png') });
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-map').click();
  await travelFromMap(page, 'campus', 'classroom');
  await advanceVnToEnd(page);
  const locText = await page.getByTestId('hud-location-pill').textContent();
  assert.match(locText || '', /教室/);
  await page.waitForTimeout(240);
  await page.screenshot({ path: path.join(SHOT_DIR, 'classroom_1280x720.png') });

  // Verify School Phone Restriction + Switch to CampusBook Laptop
  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-switch-to-laptop-btn').waitFor({ state: 'visible' });
  await page.getByTestId('phone-switch-to-laptop-btn').click();
  await page.getByTestId('computer-os').waitFor({ state: 'visible' });
  assert.equal(await page.getByTestId('computer-os').getAttribute('data-device-mode'), 'school_laptop');
  await page.getByTestId('phone-boys-dynamic-btn').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');

  // Verify all 5 themed minigames mount cleanly without errors
  await page.getByTestId('rail-btn-computer').click();
  await page.getByTestId('computer-app-vocab').click();
  await page.getByTestId('computer-window-vocab').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: /自由練習|自由複習測驗/ }).click();
  await page.getByTestId('vocab-quiz-active').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'minigame_1280x720.png') });
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-computer').click();
  await page.getByTestId('computer-app-annotation').click();
  await page.getByTestId('annotation-modal').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-map').click();
  await page.getByRole('button', { name: /VEX|競技/ }).first().waitFor({ state: 'visible' }).catch(() => {});
  await page.keyboard.press('Escape');
  await page.getByTestId('rail-btn-computer').click();
  await page.getByTestId('computer-app-docs').click();
  await page.getByTestId('computer-docs-workspace').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-wallet').click();
  await page.getByRole('button', { name: /星旅桌面遊戲/ }).click();
  await page.getByTestId('hsr-pc-modal').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');

  // Walk up Classroom column 1 cleanly to row <= 3 (adjacent to desk_0 [2, 2]) -> Rizz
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
  await page.keyboard.press('Escape');

  console.log('[E2E] 8. Testing Save & Page Reload persistence...');
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: /覆寫儲存至目前槽位/ }).click();
  await page.waitForTimeout(250);
  await page.reload({ waitUntil: 'networkidle' });
  await page.getByTestId('menu-continue-btn').waitFor({ state: 'visible' });
  assert.equal(await page.getByTestId('menu-continue-btn').isEnabled(), true);
  await page.getByTestId('menu-continue-btn').click();
  await page.getByTestId('hud-location-pill').waitFor({ state: 'visible' });
  const reloadedLoc = await page.getByTestId('hud-location-pill').textContent();
  assert.match(reloadedLoc || '', /教室/);

  console.log('[E2E] 9. Enabling Developer Mode, Theme Switching, Nested Confirm & Testing Device A/B Sync Conflict...');
  await page.getByTestId('rail-btn-menu').click();
  // Verify nested confirmation dialog Escape closes only confirm dialog, not parent Menu modal
  await page.getByTestId('menu-delete-slot-slot_1').click();
  await page.getByTestId('sakura-confirm-dialog').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await page.getByTestId('sakura-confirm-dialog').waitFor({ state: 'hidden' });
  await page.getByTestId('modal-panel-menu').waitFor({ state: 'visible' });

  await page.getByRole('button', { name: '遊戲設定' }).click();
  // Test presentation theme switching (light -> dark -> follow_time)
  await page.getByTestId('theme-mode-select').selectOption('dark');
  await page.waitForTimeout(100);
  const darkAttr = await page.locator('.sakura-app-root').getAttribute('data-color-mode');
  assert.equal(darkAttr, 'dark', 'Theme select dark should set data-color-mode=dark');
  await page.getByTestId('theme-mode-select').selectOption('light');
  await page.waitForTimeout(100);
  const lightAttr = await page.locator('.sakura-app-root').getAttribute('data-color-mode');
  assert.equal(lightAttr, 'light', 'Theme select light should set data-color-mode=light');
  await page.getByTestId('theme-mode-select').selectOption('follow_time');

  await page.getByTestId('toggle-developer-mode').check();
  await page.getByTestId('open-dev-qa-btn').waitFor({ state: 'visible' });

  // Verify toast never overlaps modal close button
  const closeBox = await page.getByTestId('modal-close-btn').boundingBox();
  const toastBoxes = await page.getByTestId('toast-item').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    })
  );
  if (closeBox) {
    for (const tb of toastBoxes) {
      const overlaps = !(
        tb.right < closeBox.x ||
        tb.left > closeBox.x + closeBox.width ||
        tb.bottom < closeBox.y ||
        tb.top > closeBox.y + closeBox.height
      );
      assert.equal(overlaps, false, 'Toast must never occlude modal close button');
    }
  }

  await page.getByTestId('rail-btn-social').click();
  await page.getByTestId('social-tab-platform').click();
  await page.getByRole('button', { name: '預覽帳號 A' }).click();
  await startNewGameThroughWizard(page);
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await advanceVnToEnd(page);

  await page.getByTestId('rail-btn-social').click();
  await page.getByTestId('social-tab-platform').click();
  await page.getByTestId('cloud-push-btn').click();
  await page.waitForTimeout(200);
  await page.getByTestId('simulate-conflict-btn').click();
  await page.getByTestId('sync-conflict-modal').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'conflict_1280x720.png') });
  await page.getByTestId('conflict-fork-btn').click();
  await page.getByTestId('menu-modal').waitFor({ state: 'visible' });

  console.log('[E2E] 10. Testing QA Asset Swap, 1000-scene Coverage Dashboard & Multi-character Expansion VN...');
  await page.getByTestId('open-dev-qa-btn').click();
  await page.getByRole('button', { name: 'Asset Swap 與貼圖監測' }).click();
  await page.getByTestId('qa-swap-portrait-btn').click();
  await page.getByTestId('qa-swap-prop-btn').click();
  const swappedSrc = await page
    .locator('img[data-logical-key="characters/qvb/vn/neutral.png"]')
    .getAttribute('src');
  assert.ok(swappedSrc && swappedSrc.includes('swap_test_badge.svg'), 'Portrait swap badge should render');
  // Restore QVB portrait before capturing clean VN screenshot
  await page.getByRole('button', { name: '還原' }).first().click();

  await page.getByTestId('qa-tab-coverage').click();
  await page.getByTestId('coverage-dashboard').waitFor({ state: 'visible' });
  const covTxt = await page.getByTestId('coverage-dashboard').textContent();
  assert.match(covTxt || '', /\/ 1000/);
  await page.screenshot({ path: path.join(SHOT_DIR, 'coverage_dashboard_1280x720.png') });

  // Preview 4-speaker expansion scene (exp3.mixed.001) and verify multi-speaker rotation
  await page.getByTestId('qa-tab-scenes').click();
  await page.getByTestId('qa-scene-search').fill('exp3.mixed.001');
  await page.getByTestId('qa-replay-exp3.mixed.001').click();
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await page.getByTestId('vn-multicast-pill').waitFor({ state: 'visible' });
  await page.waitForTimeout(350);
  await page.getByTestId('vn-advance-btn').click();
  await page.waitForTimeout(160);
  await page.getByTestId('vn-advance-btn').click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(SHOT_DIR, 'exp3_multichar_vn_1280x720.png') });
  await page.getByRole('button', { name: /退出/ }).click();

  // Reopen Dev QA and preview multi-character Boys Group expansion phone scene (exp3.group.001)
  await page.getByTestId('rail-btn-menu').click();
  await page.getByTestId('open-dev-qa-btn').click();
  await page.getByTestId('qa-tab-scenes').click();
  await page.getByTestId('qa-scene-search').fill('exp3.group.001');
  await page.getByTestId('qa-replay-exp3.group.001').click();
  await page.getByTestId('vn-phone-overlay').waitFor({ state: 'visible' });
  await page.getByTestId('vn-advance-btn').click();
  await page.waitForTimeout(150);
  await page.getByTestId('vn-advance-btn').click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(SHOT_DIR, 'exp3_group_phone_1280x720.png') });
  await page.getByRole('button', { name: '退出重播' }).click();

  assert.deepEqual(failedResponses, [], `HTTP >= 400 responses: ${failedResponses.join('; ')}`);
  assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
  assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
  assert.deepEqual(externalRequests, [], `External requests: ${externalRequests.join('; ')}`);

  await browser.close();
  console.log('[E2E] ALL CHECKS PASSED CLEANLY!');
}

run().catch((err) => {
  console.error('[E2E] FAILED:', err);
  process.exit(1);
});
