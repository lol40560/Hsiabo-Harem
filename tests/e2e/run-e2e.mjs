import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';
const SHOT_DIR = path.resolve(process.cwd(), 'tests/e2e/screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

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
  await page.screenshot({ path: path.join(SHOT_DIR, 'landing_1280x720.png') });

  console.log('[E2E] 2. Navigating to /play Main Menu...');
  await page.getByTestId('landing-play-btn').click();
  await page.getByTestId('menu-new-game-btn').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'main_menu_1280x720.png') });
  assert.equal(await page.getByTestId('menu-continue-btn').isDisabled(), true, 'Continue should be disabled with no saves');

  console.log('[E2E] 3. Starting New Game -> common.01 VN...');
  await page.getByTestId('menu-new-game-btn').click();
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'vn_1280x720.png') });

  for (let i = 0; i < 15; i++) {
    const vis = await page.getByTestId('vn-overlay').isVisible().catch(() => false);
    if (!vis) break;
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(80);
  }

  console.log('[E2E] 4. Verifying Phaser 2.5D World & WASD Movement...');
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

  console.log('[E2E] 5. Switching all 7 Right Toolbar Modals without Phaser remount...');
  for (const railId of ['phone', 'calendar', 'wallet', 'items', 'social', 'menu', 'map']) {
    await page.getByTestId(`rail-btn-${railId}`).click();
    await page.getByTestId(`modal-panel-${railId}`).waitFor({ state: 'visible' });
    const dbg = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
    assert.equal(dbg.instanceId, initialDebug.instanceId, `Phaser remounted on ${railId}`);
    assert.deepEqual(dbg.playerCell, movedDebug.playerCell, `Player position reset on ${railId}`);
  }
  await page.keyboard.press('Escape');

  console.log('[E2E] 6. Capturing Bedroom Responsive Screenshots...');
  for (const vp of [
    { width: 1440, height: 900 },
    { width: 1280, height: 720 },
    { width: 1024, height: 768 },
    { width: 390, height: 844 }
  ]) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(180);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `Horizontal overflow at ${vp.width}x${vp.height}`);
    await page.screenshot({ path: path.join(SHOT_DIR, `bedroom_${vp.width}x${vp.height}.png`) });
  }
  await page.setViewportSize({ width: 1280, height: 720 });

  console.log('[E2E] 7. Traveling to Classroom & testing Phone/Calendar/Minigames...');
  await page.getByTestId('rail-btn-map').click();
  await page.getByTestId('map-travel-classroom').click();
  for (let i = 0; i < 15; i++) {
    const vis = await page.getByTestId('vn-overlay').isVisible().catch(() => false);
    if (!vis) break;
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(80);
  }
  const locText = await page.getByTestId('hud-location-pill').textContent();
  assert.match(locText || '', /教室/);
  await page.screenshot({ path: path.join(SHOT_DIR, 'classroom_1280x720.png') });

  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-os').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'phone_1280x720.png') });
  await page.getByTestId('phone-app-messages').click();
  const phoneTxt = await page.getByTestId('phone-os').textContent();
  assert.match(phoneTxt || '', /9人男生群組/);

  await page.getByTestId('rail-btn-calendar').click();
  await page.getByTestId('calendar-view').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'calendar_1280x720.png') });

  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-app-vocab').click();
  await page.getByRole('button', { name: '開始 10 題自由練習（不計分）' }).click();
  await page.getByTestId('vocab-quiz-active').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'minigame_1280x720.png') });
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

  console.log('[E2E] 9. Testing Device A/B Cloud Sync Conflict & Fork...');
  await page.getByTestId('rail-btn-social').click();
  await page.getByTestId('social-tab-platform').click();
  await page.getByRole('button', { name: '預覽帳號 A' }).click();
  await page.getByTestId('menu-new-game-btn').waitFor({ state: 'visible' });
  await page.getByTestId('menu-new-game-btn').click();
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  for (let i = 0; i < 15; i++) {
    const vis = await page.getByTestId('vn-overlay').isVisible().catch(() => false);
    if (!vis) break;
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(80);
  }
  await page.getByTestId('rail-btn-social').click();
  await page.getByTestId('social-tab-platform').click();
  await page.getByTestId('cloud-push-btn').click();
  await page.waitForTimeout(200);
  await page.getByTestId('simulate-conflict-btn').click();
  await page.getByTestId('sync-conflict-modal').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(SHOT_DIR, 'conflict_1280x720.png') });
  await page.getByTestId('conflict-fork-btn').click();
  await page.getByTestId('menu-modal').waitFor({ state: 'visible' });

  console.log('[E2E] 10. Testing QA Asset Swap...');
  await page.getByTestId('open-dev-qa-btn').click();
  await page.getByRole('button', { name: 'Asset Swap 與貼圖監測' }).click();
  await page.getByTestId('qa-swap-portrait-btn').click();
  await page.getByTestId('qa-swap-prop-btn').click();
  const swappedSrc = await page
    .locator('img[data-logical-key="characters/qvb/vn/neutral.png"]')
    .getAttribute('src');
  assert.ok(swappedSrc && swappedSrc.includes('swap_test_badge.svg'), 'Portrait swap badge should render');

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
