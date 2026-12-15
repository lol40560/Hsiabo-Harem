import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const DIST_DIR = path.resolve(process.cwd(), 'apps/game/dist');
const REVIEW_DIR = '/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6C_SAKURA_II/PHASE_2A_HUD_MENU_REVIEW';
const BEFORE_DIR = path.join(REVIEW_DIR, 'before');
fs.mkdirSync(REVIEW_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg'
};

function startServer(port = 4180) {
  const server = http.createServer((req, res) => {
    const reqUrl = (req.url || '/').split('?')[0];
    const mounts = [
      ['/__before__/', BEFORE_DIR],
      ['/__out__/', REVIEW_DIR]
    ];
    for (const [prefix, dir] of mounts) {
      if (reqUrl.startsWith(prefix)) {
        const rel = decodeURIComponent(reqUrl.slice(prefix.length));
        const fp = path.resolve(dir, rel);
        if (!fp.startsWith(dir + path.sep) || !fs.existsSync(fp)) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
        fs.createReadStream(fp).pipe(res);
        return;
      }
    }

    const cleanRel = reqUrl === '/' || reqUrl === '/play' ? 'index.html' : reqUrl.replace(/^\/+/, '');
    let filePath = path.resolve(DIST_DIR, cleanRel);
    if (!filePath.startsWith(DIST_DIR + path.sep) && filePath !== path.join(DIST_DIR, 'index.html')) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

async function advanceVnToEnd(page, maxSteps = 50) {
  for (let i = 0; i < maxSteps; i++) {
    const vis = await page.getByTestId('vn-overlay').isVisible().catch(() => false);
    if (!vis) break;
    if (await page.getByTestId('vn-choice-0').isVisible().catch(() => false)) {
      await page.getByTestId('vn-choice-0').click();
    } else if (await page.getByTestId('vn-advance-btn').isVisible().catch(() => false)) {
      await page.getByTestId('vn-advance-btn').click();
    }
    await page.waitForTimeout(115);
  }
}

async function renderBoard(browser, outPath, { title, subtitle, footerTag, columns, width, cards }) {
  const page = await browser.newPage({ viewport: { width, height: 1080 } });
  const cardsHtml = cards
    .map(
      (c) => `
      <div class="card ${c.highlight ? 'is-highlight' : ''}">
        <div class="thumb-wrap ${c.portrait ? 'portrait-thumb' : ''}">
          <img src="${c.src}" alt="${c.label}" />
        </div>
        <div class="meta">
          <div class="tag-row">
            <span class="title">${c.label}</span>
            ${c.badge ? `<span class="badge ${c.badgeClass || ''}">${c.badge}</span>` : ''}
          </div>
          ${c.metrics ? `<div class="metrics">${c.metrics}</div>` : ''}
          <div class="sub">${c.sub || ''}</div>
        </div>
      </div>`
    )
    .join('');

  const html = `<!DOCTYPE html>
  <html><head><meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 26px; background: #141120; color: #FFF7EC; font-family: -apple-system, BlinkMacSystemFont, "PingFang TC", "Noto Sans TC", sans-serif; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 1px solid rgba(229,169,189,0.55); padding-bottom: 12px; margin-bottom: 18px; }
    h1 { margin: 0; font-size: 22px; color: #FFF7EC; }
    .subtitle { font-size: 12.5px; color: #9DBCD8; margin-top: 4px; }
    .grid { display: grid; grid-template-columns: repeat(${columns}, minmax(0, 1fr)); gap: 16px; align-items: stretch; }
    .card { background: #201C30; border: 1px solid rgba(255,247,236,0.16); border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; }
    .card.is-highlight { border-color: #E5A9BD; }
    .thumb-wrap { background: #0E0C18; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .thumb-wrap img { width: 100%; height: auto; display: block; }
    .portrait-thumb img { max-height: 440px; width: auto; max-width: 100%; }
    .meta { padding: 11px 13px; display: flex; flex-direction: column; gap: 5px; border-top: 1px solid rgba(255,247,236,0.1); flex: 1; }
    .tag-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .title { font-size: 13.5px; font-weight: 700; color: #FFF7EC; }
    .badge { font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: #3D7CB3; color: #FFF; white-space: nowrap; }
    .badge.is-sakura { background: #C26486; }
    .badge.is-warn { background: #9C4246; }
    .metrics { font-size: 11px; font-family: ui-monospace, SFMono-Regular, monospace; color: #E8C65B; }
    .sub { font-size: 11.5px; color: #D7CEEA; line-height: 1.45; }
  </style></head>
  <body>
    <header>
      <div>
        <h1>${title}</h1>
        <div class="subtitle">${subtitle}</div>
      </div>
      <div class="subtitle">${footerTag}</div>
    </header>
    <div class="grid">${cardsHtml}</div>
  </body></html>`;

  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(async () => {
    await Promise.all(
      Array.from(document.images).map((img) =>
        img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; })
      )
    );
  });
  await page.screenshot({ path: outPath, fullPage: true });
  await page.close();
}

async function run() {
  const server = await startServer(4180);
  const baseUrl = 'http://127.0.0.1:4180';
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader']
  });

  const consoleErrors = [];
  const pageErrors = [];
  const failedResponses = [];

  console.log('[Phase 2A] 1. Capturing Phase 2A Screenshots 01..10 via normal gameplay...');
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) failedResponses.push(`${r.status()} ${r.url()}`); });

  await page.goto(`${baseUrl}/play`, { waitUntil: 'networkidle' });
  await page.getByTestId('menu-open-newgame-flow-btn').click();
  await page.getByTestId('difficulty-card-normal').click();
  await page.getByTestId('newgame-step1-next').click();
  await page.getByTestId('newgame-step2-next').click();
  await page.getByTestId('menu-new-game-btn').click();
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await advanceVnToEnd(page);
  await page.getByTestId('phaser-world-host').waitFor({ state: 'visible' });
  await page.waitForTimeout(450);

  // 01 Desktop Exploration HUD
  await page.screenshot({ path: path.join(REVIEW_DIR, '01_desktop_exploration_hud.png') });

  // 02 Mobile Portrait HUD
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(REVIEW_DIR, '02_mobile_portrait_hud.png') });

  // 03 Mobile Landscape HUD
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(REVIEW_DIR, '03_mobile_landscape_hud.png') });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(240);

  // Move to Classroom via Map, advance any arrival VN, wait to 08:15 school hours so heroines are seated, and walk beside QVB for [E]
  await page.getByTestId('rail-btn-map').click();
  await page.getByTestId('map-travel-classroom-quick').click();
  await page.waitForTimeout(240);
  if (await page.getByTestId('modal-panel-map').isVisible().catch(() => false)) {
    await page.getByTestId('modal-close-btn').click();
  }
  await advanceVnToEnd(page);

  await page.getByTestId('rail-btn-calendar').click();
  await page.getByTestId('calendar-view').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: '+60m' }).click();
  await page.waitForTimeout(200);
  if (await page.getByTestId('modal-panel-calendar').isVisible().catch(() => false)) {
    await page.getByTestId('modal-close-btn').click();
  }
  await advanceVnToEnd(page);
  await page.waitForTimeout(300);

  // Walk from classroom doorway toward QVB [4,2] / Big C [6,2] until contextual [E] prompt appears
  for (let i = 0; i < 18; i++) {
    if (await page.getByTestId('vn-overlay').isVisible().catch(() => false)) {
      await advanceVnToEnd(page);
    }
    if (await page.getByTestId('context-interact-btn').isVisible().catch(() => false)) break;
    const key = i < 8 ? 'w' : 'd';
    await page.keyboard.down(key);
    await page.waitForTimeout(190);
    await page.keyboard.up(key);
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(240);
  await page.screenshot({ path: path.join(REVIEW_DIR, '04_contextual_npc_interaction.png') });

  // Open Menu cleanly and save slot 2 from classroom so #1 (bedroom) and #2 (classroom) show distinct scene thumbnails
  if (!(await page.getByTestId('menu-modal').isVisible().catch(() => false))) {
    await page.getByTestId('rail-btn-menu').click();
  }
  await page.getByTestId('menu-modal').waitFor({ state: 'visible' });
  await page.waitForTimeout(220);

  // Save current classroom state into Slot 2 (empty slot click "存到此槽")
  const slot2Card = page.getByTestId('save-slot-card-slot_2');
  await slot2Card.getByRole('button', { name: /存到此槽/ }).click();
  await page.waitForTimeout(250);

  // 05 Normal System Menu & 06 Occupied Slots
  await page.screenshot({ path: path.join(REVIEW_DIR, '05_normal_system_menu.png') });
  await page.screenshot({ path: path.join(REVIEW_DIR, '06_saveload_occupied_slots.png') });

  // 07 Scroll down inside modal body to show empty slots cleanly
  await page.evaluate(() => {
    const body = document.querySelector('[data-testid="modal-panel-menu"] .modal-body');
    if (body) body.scrollTop = body.scrollHeight * 0.65;
  });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(REVIEW_DIR, '07_saveload_empty_slots.png') });

  // Scroll back up to show Overwrite/Delete Confirmation cleanly on slot 1 (while active is slot 2)
  await page.evaluate(() => {
    const body = document.querySelector('[data-testid="modal-panel-menu"] .modal-body');
    if (body) body.scrollTop = 0;
  });
  await page.waitForTimeout(160);
  await page.getByTestId('menu-overwrite-slot-slot_2').click();
  await page.getByTestId('sakura-confirm-dialog').waitFor({ state: 'visible' });
  await page.waitForTimeout(160);
  await page.screenshot({ path: path.join(REVIEW_DIR, '08_save_overwrite_delete_confirm.png') });
  await page.keyboard.press('Escape');
  await page.getByTestId('sakura-confirm-dialog').waitFor({ state: 'hidden' });

  // 09 Legacy Save Compatibility: export current save JSON, strip lastSaveMeta & currentMapId='school_library', import into slot_3, inspect cleanly in Slots tab!
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('toggle-json-backup-btn').click();
  await page.getByTestId('json-backup-panel').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: /產生匯出存檔 JSON/ }).click();
  const exportedJsonText = await page.locator('[data-testid="json-backup-panel"] textarea').first().inputValue();
  const parsed = JSON.parse(exportedJsonText);
  delete parsed.checksum;
  delete parsed.state.lastSaveMeta;
  parsed.state.currentMapId = 'school_library';
  parsed.state.name = '舊版相容紀錄 (v3.4)';
  await page.locator('[data-testid="json-backup-panel"] select').selectOption('slot_3');
  await page.locator('[data-testid="json-backup-panel"] textarea').last().fill(JSON.stringify(parsed));
  await page.getByRole('button', { name: /驗證並匯入/ }).click();
  await page.waitForTimeout(240);

  // Switch back to Slots tab to verify Slot 3 legacy save visual card cleanly
  await page.getByRole('button', { name: /存檔與讀取/ }).click();
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(REVIEW_DIR, '09_legacy_save_compatibility.png') });

  // 10 Separated Advanced / Developer Tools inside Settings
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('toggle-json-backup-btn').click();
  await page.getByTestId('toggle-developer-mode').check();
  await page.evaluate(() => {
    const body = document.querySelector('[data-testid="modal-panel-menu"] .modal-body');
    if (body) body.scrollTop = body.scrollHeight;
  });
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(REVIEW_DIR, '10_advanced_dev_tools_separated.png') });

  await ctx.close();

  console.log('[Phase 2A] 2. Recording continuous normal-player gameplay flow (New Game -> VN -> World -> Menu -> Save -> Resume)...');
  const videoTmp = '/tmp/p2a_video_tmp';
  fs.rmSync(videoTmp, { recursive: true, force: true });
  fs.mkdirSync(videoTmp, { recursive: true });
  const flowCtx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: videoTmp, size: { width: 1280, height: 720 } }
  });
  const flowPage = await flowCtx.newPage();
  await flowPage.goto(`${baseUrl}/play`, { waitUntil: 'networkidle' });
  await flowPage.getByTestId('menu-open-newgame-flow-btn').click();
  await flowPage.waitForTimeout(300);
  await flowPage.getByTestId('difficulty-card-normal').click();
  await flowPage.getByTestId('newgame-step1-next').click();
  await flowPage.waitForTimeout(300);
  await flowPage.getByTestId('newgame-step2-next').click();
  await flowPage.waitForTimeout(300);
  await flowPage.getByTestId('menu-new-game-btn').click();
  await flowPage.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await flowPage.waitForTimeout(1000);
  await advanceVnToEnd(flowPage);
  await flowPage.getByTestId('phaser-world-host').waitFor({ state: 'visible' });
  await flowPage.waitForTimeout(600);
  await flowPage.keyboard.down('d');
  await flowPage.waitForTimeout(500);
  await flowPage.keyboard.up('d');
  await flowPage.waitForTimeout(400);
  await flowPage.getByTestId('rail-btn-menu').click();
  await flowPage.getByTestId('menu-modal').waitFor({ state: 'visible' });
  await flowPage.waitForTimeout(700);
  await flowPage.getByRole('button', { name: /覆寫儲存至目前槽位/ }).click();
  await flowPage.waitForTimeout(500);
  await flowPage.getByTestId('menu-resume-btn').click();
  await flowPage.waitForTimeout(700);
  const flowVideo = flowPage.video();
  await flowPage.close();
  await flowCtx.close();
  const clipPath = path.join(REVIEW_DIR, 'phase2a_normal_gameplay_flow.webm');
  if (fs.existsSync(clipPath)) fs.unlinkSync(clipPath);
  await flowVideo.saveAs(clipPath);
  fs.chmodSync(clipPath, 0o644);
  const clipSize = fs.statSync(clipPath).size;
  assert.ok(clipSize > 50000, `Gameplay video too small: ${clipSize} bytes`);
  fs.rmSync(videoTmp, { recursive: true, force: true });
  console.log('[Phase 2A] Saved normal gameplay clip:', clipPath, 'bytes:', clipSize);

  console.log('[Phase 2A] 3. Rendering Phase 2A Contact Sheet & Before/After Comparison Sheet...');
  await renderBoard(browser, path.join(REVIEW_DIR, 'PHASE_2A_CONTACT_SHEET.png'), {
    title: 'PROJECT SAKURA II — PHASE 2A QUIET HUD, VISUAL SAVE/LOAD & CLEAN SYSTEM MENU',
    subtitle: 'All 10 Verification Captures + Borderless Nighttime VN · Live Production Artwork & Normal Player Flows',
    footerTag: 'Compact Floating VN (Default) + Phase 2A',
    columns: 3,
    width: 1920,
    cards: [
      { src: `${baseUrl}/__out__/00_nighttime_vn_borderless.png`, label: '00 · Borderless Nighttime VN (Step 2)', badge: 'Default VN', badgeClass: 'is-sakura', highlight: true, sub: 'Zero dark glowing border lines; pure frosted obsidian stationery merging into moonlit scene.' },
      { src: `${baseUrl}/__out__/01_desktop_exploration_hud.png`, label: '01 · Desktop Quiet HUD (1440×900)', badge: 'Desktop', badgeClass: 'is-sakura', highlight: true, sub: 'Single serene top-left Time/Location/Energy pill + quiet bottom assistant trigger leaving canvas open.' },
      { src: `${baseUrl}/__out__/02_mobile_portrait_hud.png`, label: '02 · Mobile Portrait HUD (390×844)', badge: 'Portrait', portrait: true, sub: 'Compact mobile pill bar, touch D-pad & 7-item dock with grouped clarity.' },
      { src: `${baseUrl}/__out__/03_mobile_landscape_hud.png`, label: '03 · Mobile Landscape HUD (844×390)', badge: 'Landscape', sub: 'Low-profile single top strip keeping classroom view expansive.' },
      { src: `${baseUrl}/__out__/04_contextual_npc_interaction.png`, label: '04 · Contextual Prompt Near Classroom Target', badge: 'Contextual [E]', sub: 'Prominent Sakura [E] action button appears contextually beside nearby classroom NPC/object.' },
      { src: `${baseUrl}/__out__/05_normal_system_menu.png`, label: '05 · Clean Normal System Menu', badge: 'System Menu', sub: 'Continue, Save/Load, Gallery, Settings, Return to Title — zero JSON/engineering clutter.' },
      { src: `${baseUrl}/__out__/06_saveload_occupied_slots.png`, label: '06 · Visual Save/Load (Occupied Slots)', badge: 'Galgame Slots', badgeClass: 'is-sakura', highlight: true, sub: '16:9 production scene thumbnails + portrait cameo + Day/Time/Location/Timestamp.' },
      { src: `${baseUrl}/__out__/07_saveload_empty_slots.png`, label: '07 · Visual Save/Load (Empty Slots #3–#10)', badge: '10 Slots Kept', sub: 'Clean inviting Sakura dashed empty slot cards with 1-click Save or New Timeline.' },
      { src: `${baseUrl}/__out__/08_save_overwrite_delete_confirm.png`, label: '08 · Destructive Save Confirmation', badge: 'Confirm Guard', sub: 'Sakura confirmation dialog protects cross-slot overwrites & deletions cleanly.' },
      { src: `${baseUrl}/__out__/09_legacy_save_compatibility.png`, label: '09 · Legacy Save Fallback (Slot #3)', badge: 'Compatible', sub: 'Legacy JSON without lastSaveMeta/thumbnail imports cleanly with graceful School Library backdrop.' },
      { src: `${baseUrl}/__out__/10_advanced_dev_tools_separated.png`, label: '10 · Separated Advanced & Dev Tools', badge: 'Separated QA', sub: 'JSON Import/Export, Dev Mode, World Debug, preferGreybox & VN Override isolated at bottom of Settings.' }
    ]
  });

  await renderBoard(browser, path.join(REVIEW_DIR, 'BEFORE_AFTER_PHASE_2A_SHEET.png'), {
    title: 'PROJECT SAKURA II — PHASE 2A BEFORE vs. AFTER COMPARISON',
    subtitle: 'Equivalent Scenarios Across Desktop HUD, Mobile Portrait HUD, Mobile Landscape HUD & System Save/Load',
    footerTag: 'Milestone 1 Baseline (ecf7553) -> Phase 2A Implementation',
    columns: 2,
    width: 1920,
    cards: [
      { src: `${baseUrl}/__before__/before_desktop_hud.png`, label: 'BEFORE · Desktop HUD (v3.6B / Pre-2A)', badge: 'Before', badgeClass: 'is-warn', sub: '4 corner cards including separate top-right Rizz/NT$/整理思緒 bar + expanded bottom-left autopilot box.' },
      { src: `${baseUrl}/__out__/01_desktop_exploration_hud.png`, label: 'AFTER · Quiet Exploration HUD (Phase 2A)', badge: 'After (2A)', badgeClass: 'is-sakura', highlight: true, sub: 'Consolidated top-left Time/Location/Energy pill + quiet collapsed bottom-left telemetry pill.' },
      { src: `${baseUrl}/__before__/before_saveload_menu.png`, label: 'BEFORE · Database-Style Save Slots + JSON Strip', badge: 'Before', badgeClass: 'is-warn', sub: 'Text-only slot boxes paired with raw Export/Import JSON buttons & paste textareas.' },
      { src: `${baseUrl}/__out__/06_saveload_occupied_slots.png`, label: 'AFTER · Galgame Scene-Thumbnail Gallery (Phase 2A)', badge: 'After (2A)', badgeClass: 'is-sakura', highlight: true, sub: '16:9 visual scene thumbnails, character cameo, Continue button, and clean separation of JSON/Dev tools.' },
      { src: `${baseUrl}/__before__/before_mobile_portrait_hud.png`, label: 'BEFORE · Mobile Portrait HUD (390×844)', badge: 'Before', badgeClass: 'is-warn', portrait: true, sub: 'Baseline mobile portrait dock with heavy right/top card chrome.' },
      { src: `${baseUrl}/__out__/02_mobile_portrait_hud.png`, label: 'AFTER · Mobile Portrait HUD (Phase 2A)', badge: 'After (2A)', badgeClass: 'is-sakura', highlight: true, portrait: true, sub: 'Clean Sakura rail highlights (no curved side stripes) and readable touch controls.' }
    ]
  });

  await browser.close();
  server.close();

  assert.equal(pageErrors.length, 0, `Page errors found: ${pageErrors.join(' | ')}`);
  assert.equal(failedResponses.length, 0, `HTTP >=400 responses: ${failedResponses.join(' | ')}`);
  console.log('[Phase 2A] All captures & boards generated cleanly! Console errors:', consoleErrors.length);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
