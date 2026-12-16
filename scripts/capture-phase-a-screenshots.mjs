import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const args = process.argv.slice(2);
const phaseIdx = args.indexOf('--phase');
const phase = phaseIdx >= 0 ? args[phaseIdx + 1] : 'before';
const urlIdx = args.indexOf('--url');
const BASE_URL = (urlIdx >= 0 ? args[urlIdx + 1] : process.env.PREVIEW_URL) || 'http://127.0.0.1:4173';

const OUT_DIR = path.resolve(process.cwd(), `reports/phase-a/screenshots-${phase}`);
fs.mkdirSync(OUT_DIR, { recursive: true });

async function advanceVnToEnd(page, maxSteps = 45) {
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

async function startNewGame(page) {
  await page.getByTestId('landing-play-btn').click();
  await page.getByTestId('menu-open-newgame-flow-btn').waitFor({ state: 'visible' });
  await page.getByTestId('menu-open-newgame-flow-btn').click();
  await page.getByTestId('difficulty-card-normal').click();
  await page.getByTestId('newgame-step1-next').click();
  await page.getByTestId('newgame-step2-next').click();
  await page.getByTestId('menu-new-game-btn').click();
}

async function shot(page, name) {
  await page.waitForTimeout(240);
  await page.screenshot({ path: path.join(OUT_DIR, name) });
  console.log(`[Shot:${phase}] ${name}`);
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader']
  });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await startNewGame(page);

  // 1. VN Compact + Backlog at 1280x720
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await page.waitForTimeout(450);
  await shot(page, 'vn_compact_1280x720.png');
  await page.getByTestId('vn-history-btn').click();
  await page.getByTestId('vn-history-modal').waitFor({ state: 'visible' });
  await shot(page, 'vn_backlog_1280x720.png');
  await page.keyboard.press('Escape');
  await page.getByTestId('vn-history-modal').waitFor({ state: 'hidden' });

  await advanceVnToEnd(page);
  await page.getByTestId('phaser-world-host').waitFor({ state: 'visible' });
  await page.getByTestId('right-toolbar').waitFor({ state: 'visible' });

  // 2. Menu Save/Load & Settings at 1280x720
  await page.getByTestId('rail-btn-menu').click();
  await page.getByTestId('modal-panel-menu').waitFor({ state: 'visible' });
  await shot(page, 'menu_saveload_1280x720.png');
  await page.getByRole('button', { name: /遊戲設定/ }).click();
  await shot(page, 'menu_settings_1280x720.png');
  await page.keyboard.press('Escape');

  // 3. Desktop 1440x900: Phone, Social, Calendar
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(250);

  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-os').waitFor({ state: 'visible' });
  await shot(page, 'phone_home_1440x900.png');

  await page.getByTestId('phone-app-messages').click();
  await shot(page, 'phone_messages_1440x900.png');

  const backHomeBtn = page.getByTestId('phone-back-home-btn');
  if (await backHomeBtn.isVisible().catch(() => false)) {
    await backHomeBtn.click();
  } else {
    await page.getByRole('button', { name: /主畫面|返回桌面|桌面/ }).first().click();
  }
  await page.getByTestId('phone-app-contacts').click();
  await shot(page, 'phone_contacts_1440x900.png');
  const backHomeBtn2 = page.getByTestId('phone-back-home-btn');
  if (await backHomeBtn2.isVisible().catch(() => false)) {
    await backHomeBtn2.click();
  }
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-social').click();
  await page.getByTestId('social-modal').waitFor({ state: 'visible' });
  await shot(page, 'social_profile_1440x900.png');
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-calendar').click();
  await page.getByTestId('calendar-view').waitFor({ state: 'visible' });
  await shot(page, 'calendar_day_1440x900.png');
  await page.getByRole('tab', { name: /週行程|週/ }).click();
  await shot(page, 'calendar_week_1440x900.png');
  await page.getByRole('tab', { name: /月曆|月/ }).click();
  await shot(page, 'calendar_month_1440x900.png');
  await page.getByRole('tab', { name: /今日手帳|日/ }).click();

  // 4. Mobile Portrait 390x844: Calendar & Phone
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  await shot(page, 'calendar_day_390x844.png');
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-os').waitFor({ state: 'visible' });
  await shot(page, 'phone_home_390x844.png');

  // 5. Mobile Landscape 844x390: Phone
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(250);
  await shot(page, 'phone_home_844x390.png');

  // If after-phase, also capture Computer OS & Character Selection
  if (phase === 'after') {
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(250);
    const compBtn = page.getByTestId('rail-btn-computer');
    if (await compBtn.isVisible().catch(() => false)) {
      await compBtn.click();
      await page.getByTestId('computer-os').waitFor({ state: 'visible' });
      await shot(page, 'computer_home_desktop_1440x900.png');
      await page.keyboard.press('Escape');
    }

    // Move to classroom to capture School Laptop + Phone Restriction + Character Select
    await page.getByTestId('rail-btn-map').click();
    await page.getByTestId('map-travel-classroom-quick').click();
    await advanceVnToEnd(page);
    await page.waitForTimeout(250);

    await page.getByTestId('rail-btn-phone').click();
    await page.getByTestId('phone-os').waitFor({ state: 'visible' });
    await shot(page, 'phone_school_restricted_1440x900.png');
    await page.keyboard.press('Escape');

    await page.getByTestId('rail-btn-computer').click();
    await page.getByTestId('computer-os').waitFor({ state: 'visible' });
    await shot(page, 'computer_school_laptop_1440x900.png');
    await page.keyboard.press('Escape');

    // Travel to school_gate where QVB, Big C, and Big A greet at 07:15–07:34 to capture Character Selection
    await page.getByTestId('rail-btn-map').click();
    await page.getByTestId('map-travel-school_gate-quick').click();
    await advanceVnToEnd(page);
    await page.waitForTimeout(250);

    const charSelBtn = page.getByTestId('hud-character-select-btn');
    if (await charSelBtn.isVisible().catch(() => false)) {
      await charSelBtn.click();
      await page.getByTestId('character-select-overlay').waitFor({ state: 'visible' });
      await shot(page, 'character_select_1440x900.png');
      await page.keyboard.press('Escape');
    }
  }

  await browser.close();
  console.log(`[Done] Captured ${phase} screenshots in ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
