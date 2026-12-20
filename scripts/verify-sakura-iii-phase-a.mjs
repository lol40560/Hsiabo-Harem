import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const REPORTS_DIR = path.join(ROOT, 'reports/phase-a');
const RECORDINGS_DIR = path.join(REPORTS_DIR, 'recordings');
const BEFORE_DIR = path.join(REPORTS_DIR, 'screenshots-before');
const AFTER_DIR = path.join(REPORTS_DIR, 'screenshots-after');
fs.mkdirSync(RECORDINGS_DIR, { recursive: true });
fs.mkdirSync(AFTER_DIR, { recursive: true });

const PREVIEW_PORT = 4175;
const PREVIEW_URL = `http://127.0.0.1:${PREVIEW_PORT}`;

async function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Preview server at ${url} did not respond within ${timeoutMs}ms`);
}

function startPreviewServer() {
  const child = spawn('npx', ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PREVIEW_PORT), '--strictPort'], {
    cwd: path.join(ROOT, 'apps/game'),
    stdio: 'pipe'
  });
  return child;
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
    await page.waitForTimeout(115);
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

function buildContactSheetHtml() {
  const pairs = [
    ['Phone OS 主畫面 (1440x900)', 'phone_home_1440x900.png'],
    ['Phone 訊息清單 (1440x900)', 'phone_messages_1440x900.png'],
    ['Phone 聯絡人介面 (1440x900)', 'phone_contacts_1440x900.png'],
    ['個人檔案 / 社交頁 (1440x900)', 'social_profile_1440x900.png'],
    ['學校手帳・日檢視 (1440x900)', 'calendar_day_1440x900.png'],
    ['學校手帳・週行程 (1440x900)', 'calendar_week_1440x900.png'],
    ['學校手帳・月曆 (1440x900)', 'calendar_month_1440x900.png'],
    ['VN 對話框與紀錄按鈕 (1280x720)', 'vn_compact_1280x720.png'],
    ['設定畫面與誠實語音狀態 (1280x720)', 'menu_settings_1280x720.png'],
    ['手機直式響應版 (390x844)', 'phone_home_390x844.png']
  ];
  const extras = [
    ['校內手機禁用鎖定態', 'phone_school_restricted_1440x900.png'],
    ['房間桌機 SakuraDesk OS', 'computer_home_desktop_1440x900.png'],
    ['校園筆電 CampusBook OS', 'computer_school_laptop_1440x900.png'],
    ['立繪角色選擇介面', 'character_select_1440x900.png']
  ];

  const card = (title, beforeRel, afterRel) => `
    <div class="pair-card">
      <h3>${title}</h3>
      <div class="cols">
        <div class="col">
          <div class="lbl before">BEFORE</div>
          ${beforeRel ? `<img src="${beforeRel}" alt="before" />` : '<div class="missing">New Phase A Surface</div>'}
        </div>
        <div class="col">
          <div class="lbl after">AFTER (SAKURA III)</div>
          ${afterRel ? `<img src="${afterRel}" alt="after" />` : '<div class="missing">Missing</div>'}
        </div>
      </div>
    </div>`;

  const rows = pairs
    .map(([title, file]) => {
      const bExists = fs.existsSync(path.join(BEFORE_DIR, file));
      const aExists = fs.existsSync(path.join(AFTER_DIR, file));
      return card(
        title,
        bExists ? `./screenshots-before/${file}` : null,
        aExists ? `./screenshots-after/${file}` : null
      );
    })
    .join('\n');

  const extraRows = extras
    .map(([title, file]) => {
      const aExists = fs.existsSync(path.join(AFTER_DIR, file));
      return card(title, null, aExists ? `./screenshots-after/${file}` : null);
    })
    .join('\n');

  return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8" />
<title>Sakura III Phase A — Before / After Visual Contact Sheet</title>
<style>
  body { margin: 0; padding: 24px; background: #1d1a2c; color: #fff7ec; font-family: system-ui, -apple-system, sans-serif; }
  h1 { margin: 0 0 6px; font-size: 22px; color: #e5a9bd; }
  p.sub { margin: 0 0 22px; color: rgba(255,247,236,0.75); font-size: 13px; }
  .pair-card { background: rgba(255,247,236,0.06); border: 1px solid rgba(255,247,236,0.14); border-radius: 14px; padding: 14px; margin-bottom: 18px; }
  .pair-card h3 { margin: 0 0 10px; font-size: 15px; color: #9dbcd8; }
  .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .col { background: rgba(0,0,0,0.28); border-radius: 10px; padding: 8px; }
  .lbl { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; margin-bottom: 6px; }
  .lbl.before { color: #e8c65b; }
  .lbl.after { color: #e5a9bd; }
  img { width: 100%; height: auto; border-radius: 6px; display: block; border: 1px solid rgba(255,255,255,0.12); }
  .missing { height: 220px; display: flex; align-items: center; justify-content: center; color: rgba(255,247,236,0.45); font-size: 13px; border: 1px dashed rgba(255,247,236,0.2); border-radius: 6px; }
</style>
</head>
<body>
  <h1>Project Sakura III — Phase A Visual Contact Sheet</h1>
  <p class="sub">Before (Baseline 4173) vs After (Sakura III Asset-Independent UI Revamp, Fresh Dist 4175)</p>
  ${rows}
  ${extraRows}
</body>
</html>`;
}

async function main() {
  const previewProc = startPreviewServer();
  let browser;
  const consoleErrors = [];
  const pageErrors = [];
  const externalRequests = [];
  const viewportChecks = [];

  try {
    await waitForServer(PREVIEW_URL);
    console.log(`[Verify] Temporary preview alive at ${PREVIEW_URL}`);

    browser = await chromium.launch({
      headless: true,
      channel: 'chrome',
      args: ['--use-gl=angle', '--use-angle=swiftshader']
    });

    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      recordVideo: { dir: RECORDINGS_DIR, size: { width: 1280, height: 720 } }
    });
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });
    page.on('request', (req) => {
      const url = req.url();
      if (
        !url.startsWith('http://127.0.0.1:') &&
        !url.startsWith('http://localhost:') &&
        !url.startsWith('data:') &&
        !url.startsWith('blob:')
      ) {
        externalRequests.push(url);
      }
    });

    await page.goto(PREVIEW_URL, { waitUntil: 'networkidle' });
    await startNewGame(page);

    // 1. Opening VN + B12 backlog must stay closed & Quick Save/Load controls visible
    await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
    await page.waitForTimeout(300);
    const backlogAutoOpen = await page.getByTestId('vn-history-modal').isVisible().catch(() => false);
    assert.equal(backlogAutoOpen, false, 'VN backlog must not auto-open on new scene launch');
    await page.getByTestId('vn-qsave-btn').waitFor({ state: 'visible' });
    await page.getByTestId('vn-qload-btn').waitFor({ state: 'visible' });
    await advanceVnToEnd(page);

    // Capture initial Phaser canvas identity to verify zero unintended remounts
    await page.getByTestId('phaser-world-host').waitFor({ state: 'visible' });
    await page.evaluate(() => {
      window.__s3CanvasRef = document.querySelector('[data-testid="phaser-world-host"] canvas');
    });
    const hasCanvas = await page.evaluate(() => Boolean(window.__s3CanvasRef));
    assert.equal(hasCanvas, true, 'Phaser canvas must be mounted');

    // 2. Test Home Phone OS + B11 Cross-device unread sync + Reload persistence
    await page.getByTestId('rail-btn-phone').click();
    await page.getByTestId('phone-os').waitFor({ state: 'visible' });
    await page.getByTestId('phone-app-messages').click();
    // Click Big J unread thread (thread-dm_big_j or list item)
    const bigJThreadBtn = page.locator('[data-testid="msg-thread-dm_big_j"]');
    if (await bigJThreadBtn.isVisible().catch(() => false)) {
      await bigJThreadBtn.click();
      await page.waitForTimeout(200);
    }
    await page.keyboard.press('Escape');

    // Verify Computer OS in Bedroom (SakuraDesk OS): drag, min, restore, max, close
    await page.getByTestId('rail-btn-computer').click();
    await page.getByTestId('computer-os').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('computer-os').getAttribute('data-device-mode'), 'home_desktop');
    const winBeforeDrag = await page.getByTestId('computer-window-messages').boundingBox();
    const titlebar = await page.getByTestId('computer-window-titlebar-messages').boundingBox();
    assert.ok(winBeforeDrag && titlebar, 'Messages window must have valid bounding box');
    await page.mouse.move(titlebar.x + 80, titlebar.y + 15);
    await page.mouse.down();
    await page.mouse.move(titlebar.x + 140, titlebar.y + 45, { steps: 6 });
    await page.mouse.up();
    const winAfterDrag = await page.getByTestId('computer-window-messages').boundingBox();
    assert.ok(winAfterDrag && winAfterDrag.x > winBeforeDrag.x, 'Window should move when dragged');

    // Minimize -> restore from taskbar -> maximize -> close window
    await page.getByTestId('computer-win-min-messages').click();
    assert.equal(await page.getByTestId('computer-window-messages').isVisible().catch(() => false), false);
    await page.getByTestId('computer-taskbar-messages').click();
    await page.getByTestId('computer-window-messages').waitFor({ state: 'visible' });
    await page.getByTestId('computer-win-max-messages').click();
    await page.getByTestId('computer-win-close-messages').click();
    assert.equal(await page.getByTestId('computer-window-messages').isVisible().catch(() => false), false);
    await page.keyboard.press('Escape');

    // 3. Test Personal Diary Calendar views without advancing clock
    const hudClockBefore = await page.locator('.hud-quiet-top-pill').first().textContent();
    await page.getByTestId('rail-btn-calendar').click();
    await page.getByTestId('calendar-view').waitFor({ state: 'visible' });
    await page.getByTestId('calendar-next-day-btn').click();
    await page.getByRole('tab', { name: /週行程/ }).click();
    await page.getByRole('tab', { name: /月曆/ }).click();
    await page.getByRole('tab', { name: /重要清單/ }).click();
    await page.getByRole('tab', { name: /今日手帳/ }).click();
    await page.keyboard.press('Escape');
    const hudClockAfter = await page.locator('.hud-quiet-top-pill').first().textContent();
    assert.equal(hudClockAfter, hudClockBefore, 'Browsing diary calendar must never advance clock');

    // Verify unread clear persisted across device switch to Computer OS Messages
    await page.getByTestId('rail-btn-computer').click();
    await page.getByTestId('computer-os').waitFor({ state: 'visible' });
    await page.getByTestId('computer-app-messages').click();
    const bigJUnreadAfterSwitch = await page.getByTestId('msg-unread-dm_big_j').count();
    assert.equal(bigJUnreadAfterSwitch, 0, 'Cleared unread state in Phone must sync to Computer Messages');
    await page.keyboard.press('Escape');

    // 4. Verify Social / Contacts Full-Height Portrait + Menu Settings Honest Voice Notice + Local Timestamp
    await page.getByTestId('rail-btn-social').click();
    await page.getByTestId('social-modal').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');

    await page.getByTestId('rail-btn-menu').click();
    await page.getByTestId('modal-panel-menu').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /覆寫儲存至目前槽位/ }).click();
    await page.waitForTimeout(220);
    const slotText = await page.getByTestId('save-slot-card-slot_1').textContent();
    assert.ok(slotText && !/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(slotText), 'Save slot card must not show raw UTC ISO timestamp');
    await page.getByRole('button', { name: /遊戲設定/ }).click();
    await page.getByTestId('settings-voice-unavailable').waitFor({ state: 'visible' });
    await page.keyboard.press('Escape');

    // Verify zero unintended canvas remount across all Home modal toggles
    const sameCanvas = await page.evaluate(() => {
      return window.__s3CanvasRef === document.querySelector('[data-testid="phaser-world-host"] canvas');
    });
    assert.equal(sameCanvas, true, 'Phaser canvas should remain mounted without remounting across modals');

    // 5. Travel to Classroom -> School Phone Restricted -> Switch to Laptop -> Character Select
    await page.getByTestId('rail-btn-map').click();
    await page.getByTestId('map-travel-classroom-quick').click();
    await advanceVnToEnd(page);

    await page.getByTestId('rail-btn-phone').click();
    await page.getByTestId('phone-switch-to-laptop-btn').waitFor({ state: 'visible' });
    await page.getByTestId('phone-switch-to-laptop-btn').click();
    await page.getByTestId('computer-os').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('computer-os').getAttribute('data-device-mode'), 'school_laptop');
    await page.keyboard.press('Escape');

    // Open Character Select with KeyT or school_gate travel so portrait UI is exercised live
    await page.getByTestId('rail-btn-map').click();
    await page.getByTestId('map-travel-school_gate-quick').click();
    await advanceVnToEnd(page);
    const charSelBtn = page.getByTestId('hud-character-select-btn');
    if (await charSelBtn.isVisible().catch(() => false)) {
      await charSelBtn.click();
      await page.getByTestId('character-select-overlay').waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
    } else {
      await page.keyboard.press('t');
      await page.getByTestId('character-select-overlay').waitFor({ state: 'visible' });
      await page.keyboard.press('Escape');
    }

    // 6. Test all 5 viewports for overflow + HUD/OS layout health
    const viewports = [
      { width: 1440, height: 900, label: 'desktop-1440x900' },
      { width: 1280, height: 720, label: 'desktop-1280x720' },
      { width: 390, height: 844, label: 'mobile-portrait-390x844' },
      { width: 360, height: 740, label: 'mobile-small-360x740' },
      { width: 844, height: 390, label: 'mobile-landscape-844x390' }
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(220);

      // Check HUD overflow
      const hudOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 2;
      });
      assert.equal(hudOverflow, false, `Horizontal overflow on ${vp.label} HUD`);

      // Check Computer OS overflow at this viewport
      await page.getByTestId('rail-btn-computer').click();
      await page.getByTestId('computer-os').waitFor({ state: 'visible' });
      await page.waitForTimeout(160);
      const compOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth + 2;
      });
      assert.equal(compOverflow, false, `Horizontal overflow on ${vp.label} Computer OS`);
      await page.keyboard.press('Escape');

      viewportChecks.push({ viewport: vp.label, hudOverflow, compOverflow, pass: true });
    }

    // Close context to finalize .webm recording
    const video = page.video();
    await context.close();
    const rawVideoPath = await video?.path();
    let recordedVideoPath = null;
    if (rawVideoPath && fs.existsSync(rawVideoPath)) {
      const targetWebm = path.join(RECORDINGS_DIR, 'sakura-iii-phase-a-walkthrough.webm');
      fs.renameSync(rawVideoPath, targetWebm);
      recordedVideoPath = targetWebm;
    }

    assert.deepEqual(consoleErrors, [], `Console errors occurred: ${consoleErrors.join(' | ')}`);
    assert.deepEqual(pageErrors, [], `Page errors occurred: ${pageErrors.join(' | ')}`);
    assert.deepEqual(externalRequests, [], `External network requests forbidden: ${externalRequests.join(', ')}`);

    // Generate contact-sheet.html + contact-sheet.png from before & after dirs
    const htmlPath = path.join(REPORTS_DIR, 'contact-sheet.html');
    fs.writeFileSync(htmlPath, buildContactSheetHtml(), 'utf8');
    const sheetCtx = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
    const sheetPage = await sheetCtx.newPage();
    await sheetPage.goto(`file://${htmlPath}`, { waitUntil: 'load' });
    await sheetPage.waitForTimeout(250);
    const sheetPng = path.join(REPORTS_DIR, 'contact-sheet.png');
    await sheetPage.screenshot({ path: sheetPng, fullPage: true });
    await sheetCtx.close();

    const metrics = {
      generatedAtIso: new Date().toISOString(),
      previewUrl: PREVIEW_URL,
      consoleErrorsCount: consoleErrors.length,
      pageErrorsCount: pageErrors.length,
      externalRequestsCount: externalRequests.length,
      viewportChecks,
      recordedVideoPath: recordedVideoPath ? path.relative(ROOT, recordedVideoPath) : null,
      contactSheetPng: path.relative(ROOT, sheetPng),
      pass: true
    };
    fs.writeFileSync(path.join(REPORTS_DIR, 'verify-metrics.json'), JSON.stringify(metrics, null, 2));
    console.log('[Verify] Sakura III Phase A multi-viewport verification PASSED.');
  } finally {
    if (browser) await browser.close();
    previewProc.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('[Verify] FAILED:', err);
  process.exit(1);
});
