import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SHOT_DIR = path.resolve(process.cwd(), 'tests/e2e/screenshots');
fs.mkdirSync(SHOT_DIR, { recursive: true });

test.describe('Hsiabo Greybox Web Preview E2E & Visual Audit', () => {
  test('full playable flow, zero errors/404s/external requests, Phaser persistence, save/reload, conflict & asset swap', async ({
    page
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedResponses: string[] = [];
    const externalRequests: string[] = [];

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

    // 1. Landing Page
    await page.goto('/');
    await expect(page.getByTestId('landing-play-btn')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'landing_1280x720.png') });

    // 2. Navigate to /play -> Main Menu
    await page.getByTestId('landing-play-btn').click();
    await expect(page.getByTestId('menu-new-game-btn')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'main_menu_1280x720.png') });

    // Verify Continue disabled before any save exists
    await expect(page.getByTestId('menu-continue-btn')).toBeDisabled();

    // 3. Start New Game -> VN common.01
    await page.getByTestId('menu-new-game-btn').click();
    await expect(page.getByTestId('vn-overlay')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'vn_1280x720.png') });

    // Walk through common.01 to enter bedroom world
    for (let i = 0; i < 15; i++) {
      const vnVisible = await page.getByTestId('vn-overlay').isVisible().catch(() => false);
      if (!vnVisible) break;
      const advBtn = page.getByTestId('vn-advance-btn');
      if (await advBtn.isVisible().catch(() => false)) {
        await advBtn.click();
      } else {
        break;
      }
    }

    // 4. Bedroom world & Phaser canvas active
    await expect(page.getByTestId('phaser-world-host')).toBeVisible();
    await expect(page.getByTestId('right-toolbar')).toBeVisible();
    await page.waitForFunction(() => Boolean((window as Record<string, unknown>).__HSIABO_WORLD_DEBUG__));

    const initialDebug = await page.evaluate(
      () => (window as unknown as { __HSIABO_WORLD_DEBUG__: { instanceId: string; playerCell: number[] } }).__HSIABO_WORLD_DEBUG__
    );

    // Move player with keyboard (D key) and verify position updates
    await page.keyboard.down('d');
    await page.waitForTimeout(380);
    await page.keyboard.up('d');
    const movedDebug = await page.evaluate(
      () => (window as unknown as { __HSIABO_WORLD_DEBUG__: { instanceId: string; playerCell: number[] } }).__HSIABO_WORLD_DEBUG__
    );
    expect(movedDebug.playerCell).not.toEqual(initialDebug.playerCell);
    expect(movedDebug.instanceId).toBe(initialDebug.instanceId);

    // 5. Switch modals repeatedly and confirm Phaser NEVER remounts and player position stays intact
    for (const railId of ['phone', 'calendar', 'wallet', 'items', 'social', 'menu', 'map'] as const) {
      await page.getByTestId(`rail-btn-${railId}`).click();
      await expect(page.getByTestId(`modal-panel-${railId}`)).toBeVisible();
      const dbg = await page.evaluate(
        () => (window as unknown as { __HSIABO_WORLD_DEBUG__: { instanceId: string; playerCell: number[] } }).__HSIABO_WORLD_DEBUG__
      );
      expect(dbg.instanceId).toBe(initialDebug.instanceId);
      expect(dbg.playerCell).toEqual(movedDebug.playerCell);
    }

    // Close modal with Escape & take bedroom screenshots at target viewports
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('centered-modal-backdrop')).toHaveCount(0);

    for (const vp of [
      { width: 1440, height: 900 },
      { width: 1280, height: 720 },
      { width: 1024, height: 768 },
      { width: 390, height: 844 }
    ]) {
      await page.setViewportSize(vp);
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(overflow, `Horizontal overflow at ${vp.width}x${vp.height}`).toBe(false);
      await page.screenshot({
        path: path.join(SHOT_DIR, `bedroom_${vp.width}x${vp.height}.png`)
      });
    }
    await page.setViewportSize({ width: 1280, height: 720 });

    // 6. Travel to Classroom (triggers common.02 -> finish it -> classroom screenshot)
    await page.getByTestId('rail-btn-map').click();
    await page.getByTestId('map-travel-classroom').click();
    for (let i = 0; i < 15; i++) {
      const vnVisible = await page.getByTestId('vn-overlay').isVisible().catch(() => false);
      if (!vnVisible) break;
      const advBtn = page.getByTestId('vn-advance-btn');
      if (await advBtn.isVisible().catch(() => false)) await advBtn.click();
      else break;
    }
    await expect(page.getByTestId('hud-location-pill')).toContainText('教室');
    await page.screenshot({ path: path.join(SHOT_DIR, 'classroom_1280x720.png') });

    // 7. Phone OS & Calendar screenshots
    await page.getByTestId('rail-btn-phone').click();
    await expect(page.getByTestId('phone-os')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'phone_1280x720.png') });
    await page.getByTestId('phone-app-messages').click();
    await expect(page.getByTestId('phone-os')).toContainText('9人男生群組');

    await page.getByTestId('rail-btn-calendar').click();
    await expect(page.getByTestId('calendar-view')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'calendar_1280x720.png') });
    await page.keyboard.press('Escape');

    // 8. Minigame screenshot (Vocab quiz via Phone or Menu/Interaction; launch Rizz or Vocab directly)
    await page.getByTestId('rail-btn-phone').click();
    await page.getByTestId('phone-app-vocab').click();
    await page.getByRole('button', { name: '開始 10 題自由練習（不計分）' }).click();
    await expect(page.getByTestId('vocab-quiz-active')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'minigame_1280x720.png') });
    await page.keyboard.press('Escape');

    // 9. Save & Reload persistence check
    await page.getByTestId('rail-btn-menu').click();
    await page.getByRole('button', { name: /覆寫儲存至目前槽位/ }).click();
    await page.reload();
    await page.getByTestId('landing-play-btn').click();
    await expect(page.getByTestId('menu-continue-btn')).toBeEnabled();
    await page.getByTestId('menu-continue-btn').click();
    await expect(page.getByTestId('hud-location-pill')).toContainText('教室');

    // 10. Device A/B Cloud Conflict flow
    await page.getByTestId('rail-btn-social').click();
    await page.getByTestId('social-tab-platform').click();
    await page.getByRole('button', { name: '預覽帳號 A' }).click();
    await page.waitForTimeout(150);
    // Create a slot in Preview A so conflict can run on active slot
    await page.getByTestId('rail-btn-menu').click();
    await page.getByRole('button', { name: /在此開新遊戲/ }).first().click();
    for (let i = 0; i < 15; i++) {
      const vnVis = await page.getByTestId('vn-overlay').isVisible().catch(() => false);
      if (!vnVis) break;
      await page.getByTestId('vn-advance-btn').click();
    }
    await page.getByTestId('rail-btn-social').click();
    await page.getByTestId('social-tab-platform').click();
    await page.getByTestId('cloud-push-btn').click();
    await page.waitForTimeout(150);
    await page.getByTestId('simulate-conflict-btn').click();
    await expect(page.getByTestId('sync-conflict-modal')).toBeVisible();
    await page.screenshot({ path: path.join(SHOT_DIR, 'conflict_1280x720.png') });
    await page.getByTestId('conflict-fork-btn').click();
    await expect(page.getByTestId('menu-modal')).toBeVisible();

    // 11. Asset Swap live test via QA Drawer
    await page.getByTestId('open-dev-qa-btn').click();
    await page.getByRole('button', { name: 'Asset Swap 與貼圖監測' }).click();
    await page.getByTestId('qa-swap-portrait-btn').click();
    await page.getByTestId('qa-swap-prop-btn').click();
    const swappedSrc = await page
      .locator('img[data-logical-key="characters/qvb/vn/neutral.png"]')
      .getAttribute('src');
    expect(swappedSrc).toContain('swap_test_badge.svg');

    // Verify zero console errors, zero page errors, zero 404s, zero external requests
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
    expect(externalRequests).toEqual([]);
  });
});
