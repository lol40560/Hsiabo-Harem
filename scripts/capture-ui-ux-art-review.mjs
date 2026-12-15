import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const DIST_DIR = path.resolve(process.cwd(), 'apps/game/dist');
const REVIEW_DIR = '/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6B/UI_UX_ART_REVIEW';
const DESKTOP_DIR = path.join(REVIEW_DIR, 'desktop');
const MOBILE_DIR = path.join(REVIEW_DIR, 'mobile');
const BA_DIR = path.join(REVIEW_DIR, 'before_after');
const CHAR_DIR = path.join(REVIEW_DIR, 'characters');
const PERF_REPORT_PATH = path.resolve(process.cwd(), 'reports/v36b-visible-art-perf.json');

for (const d of [REVIEW_DIR, DESKTOP_DIR, MOBILE_DIR, BA_DIR, CHAR_DIR]) {
  fs.mkdirSync(d, { recursive: true });
}

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png'
};

function startReviewServer(port = 4177) {
  const server = http.createServer((req, res) => {
    const reqUrl = (req.url || '/').split('?')[0];
    if (reqUrl.startsWith('/__review__/')) {
      const rel = decodeURIComponent(reqUrl.slice('/__review__/'.length));
      const fp = path.resolve(REVIEW_DIR, rel);
      if (!fp.startsWith(REVIEW_DIR + path.sep) || !fs.existsSync(fp)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
      return;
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
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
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
      if (advVisible) await page.getByTestId('vn-advance-btn').click();
    }
    await page.waitForTimeout(125);
  }
}

async function setPreferGreyboxCleanly(page, preferGreybox) {
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(true));
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  const gbCb = page.getByTestId('toggle-prefer-greybox');
  if (preferGreybox) await gbCb.check();
  else await gbCb.uncheck();
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(false)); // Always leave Developer Mode OFF silently
  await page.keyboard.press('Escape');
  await page.waitForTimeout(350);
}

async function openDevReplayAndHideDevMode(page, sceneId, targetSpeaker = null) {
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(true));
  await page.getByTestId('rail-btn-menu').click();
  await page.getByTestId('open-dev-qa-btn').click();
  await page.getByTestId('qa-tab-scenes').click();
  await page.getByTestId('qa-scene-search').fill(sceneId);
  await page.getByTestId(`qa-replay-${sceneId}`).click();
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(false));
  if (targetSpeaker) {
    for (let i = 0; i < 18; i++) {
      const active = await page
        .locator(`[data-testid="vn-portrait-${targetSpeaker}"].active-speaker`)
        .isVisible()
        .catch(() => false);
      if (active) break;
      const choiceVis = await page.getByTestId('vn-choice-0').isVisible().catch(() => false);
      if (choiceVis) break;
      const adv = page.getByTestId('vn-advance-btn');
      if (await adv.isVisible().catch(() => false)) await adv.click();
      await page.waitForTimeout(150);
    }
  }
  // Finish typewriter if line is still typing
  const adv = page.getByTestId('vn-advance-btn');
  if (await adv.isVisible().catch(() => false)) {
    const isEnd = await page.locator('.vn-next-btn').textContent().catch(() => '');
    if (isEnd && !isEnd.includes('完成')) {
      // Wait for typing completion cleanly
      await page.waitForTimeout(450);
    }
  }
  await page.waitForTimeout(280);
}

async function exitDevReplayCleanly(page) {
  await page.getByRole('button', { name: /退出/ }).click();
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(false));
  await page.waitForTimeout(180);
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
    const resources = performance.getEntriesByType('resource');
    const totalTransferBytes =
      (nav ? nav.transferSize || 0 : 0) +
      resources.reduce((sum, r) => sum + (r.transferSize || 0), 0);
    const totalEncodedBytes =
      (nav ? nav.encodedBodySize || 0 : 0) +
      resources.reduce((sum, r) => sum + (r.encodedBodySize || 0), 0);
    const memoryMb = performance.memory
      ? Math.round((performance.memory.usedJSHeapSize / (1024 * 1024)) * 100) / 100
      : null;
    return {
      label: sampleLabel,
      avgFrameMs: Math.round(avgMs * 100) / 100,
      p95FrameMs: Math.round(p95Ms * 100) / 100,
      estimatedFps: Math.round((1000 / Math.max(1, avgMs)) * 10) / 10,
      loadEventEndMs: nav ? Math.round(nav.loadEventEnd) : null,
      jsHeapUsedMb: memoryMb,
      totalTransferBytes,
      totalEncodedBytes,
      worldDebug: window.__HSIABO_WORLD_DEBUG__ ?? null,
      assetTelemetry: window.__HSIABO_ASSET_TELEMETRY__ ? window.__HSIABO_ASSET_TELEMETRY__() : null
    };
  }, label);
}

async function renderContactSheet(browser, baseUrl, outPath, { title, subtitle, columns, width, cards, extraHtml = '' }) {
  const page = await browser.newPage({ viewport: { width, height: 1080 } });
  const cardsHtml = cards
    .map(
      (c) => `
      <div class="card">
        <div class="thumb-wrap ${c.portrait ? 'portrait-thumb' : ''}">
          <img src="${baseUrl}/__review__/${c.rel}" alt="${c.label}" />
        </div>
        <div class="meta">
          <div class="title">${c.label}</div>
          <div class="sub">${c.sub || ''}</div>
        </div>
      </div>`
    )
    .join('');
  const html = `<!DOCTYPE html>
  <html><head><meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 28px; background: #191625; color: #FFF7EC; font-family: -apple-system, BlinkMacSystemFont, "Noto Sans TC", sans-serif; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #E5A9BD; padding-bottom: 12px; margin-bottom: 20px; }
    h1 { margin: 0; font-size: 24px; color: #FFF7EC; }
    h2 { margin: 28px 0 12px; font-size: 18px; color: #FFF7EC; border-bottom: 1px solid rgba(255,247,236,0.2); padding-bottom: 6px; }
    .subtitle { font-size: 13px; color: #9DBCD8; margin-top: 4px; }
    .grid { display: grid; grid-template-columns: repeat(${columns}, minmax(0, 1fr)); gap: 16px; }
    .card { background: #242034; border: 1px solid rgba(255,247,236,0.16); border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; }
    .thumb-wrap { background: #13101d; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .thumb-wrap img { width: 100%; height: auto; display: block; }
    .portrait-thumb img { max-height: 520px; width: auto; max-width: 100%; }
    .meta { padding: 10px 12px; display: flex; flex-direction: column; gap: 3px; border-top: 1px solid rgba(255,247,236,0.1); }
    .title { font-size: 13px; font-weight: 700; color: #FFF7EC; }
    .sub { font-size: 11px; color: #E5A9BD; }
    .chibi-grid { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }
    .chibi-card { background: #242034; border: 1px solid rgba(255,247,236,0.16); border-radius: 10px; padding: 10px; text-align: center; }
    .chibi-row { display: flex; justify-content: center; gap: 6px; align-items: flex-end; background: #13101d; border-radius: 8px; padding: 8px 4px; margin-bottom: 8px; }
    .chibi-row img { width: 72px; height: 72px; object-fit: contain; }
  </style></head>
  <body>
    <header>
      <div>
        <h1>${title}</h1>
        <div class="subtitle">${subtitle}</div>
      </div>
      <div class="subtitle">Hsiabo's Harem · v3.6B Visible Production Art Review</div>
    </header>
    <div class="grid">${cardsHtml}</div>
    ${extraHtml}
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
  const server = await startReviewServer(4177);
  const baseUrl = 'http://127.0.0.1:4177';
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader']
  });

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const failedResponses = [];
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) failedResponses.push(`${r.status()} ${r.url()}`); });

  console.log('[v3.6B Review] 1. Landing & Main Menu (1440x900, default preferGreybox=false)...');
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.getByTestId('landing-play-btn').waitFor({ state: 'visible' });
  // Confirm production art is active by default without Developer Mode!
  const landingApproved = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll('img[data-logical-key]'));
    return {
      total: imgs.length,
      approved: imgs.filter((i) => i.getAttribute('data-asset-approved') === 'true').length,
      hsiaboSrc: document.querySelector('img[data-logical-key="characters/hsiabo/vn/smile.png"]')?.getAttribute('src')
    };
  });
  assert.ok(landingApproved.approved >= 8, `Landing must render all 8 principal character portraits in production art by default (got ${landingApproved.approved})`);
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '01_landing_page.png') });
  fs.copyFileSync(path.join(DESKTOP_DIR, '01_landing_page.png'), path.join(BA_DIR, 'ba_01_landing_after.png'));

  await page.getByTestId('landing-play-btn').click();
  await page.getByTestId('menu-open-newgame-flow-btn').waitFor({ state: 'visible' });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '02_main_menu.png') });

  console.log('[v3.6B Review] 2. Normal New Game Intro (common.01)...');
  await page.getByTestId('menu-open-newgame-flow-btn').click();
  await page.getByTestId('difficulty-card-normal').click();
  await page.getByTestId('newgame-step1-next').click();
  await page.getByTestId('newgame-step2-next').click();
  await page.getByTestId('menu-new-game-btn').click();
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await page.waitForTimeout(450);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '03_new_game_intro.png') });
  await page.screenshot({ path: path.join(DESKTOP_DIR, '07_vn_daytime_single.png') });

  // History modal during VN
  await page.getByTestId('vn-history-btn').click();
  await page.getByTestId('vn-history-modal').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '12_vn_dialogue_history.png') });
  await page.keyboard.press('Escape');
  await advanceVnToEnd(page);

  console.log('[v3.6B Review] 3. Bedroom & Classroom Exploration + Movement/NPC Interaction...');
  await page.getByTestId('phaser-world-host').waitFor({ state: 'visible' });
  await page.waitForFunction(() => Boolean(window.__HSIABO_WORLD_DEBUG__));
  await page.waitForTimeout(400);
  const perfBedroom = await samplePerf(page, 'bedroom_1440x900');
  await page.screenshot({ path: path.join(DESKTOP_DIR, '04_bedroom_exploration.png') });

  // Travel to classroom cleanly (normal player Map modal)
  await page.getByTestId('rail-btn-map').click();
  await page.getByTestId('map-modal').waitFor({ state: 'visible' });
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '18_region_map.png') });
  await page.getByTestId('map-travel-classroom-quick').click();
  await advanceVnToEnd(page);
  await page.waitForFunction(() => window.__HSIABO_WORLD_DEBUG__?.mapId === 'classroom');
  await page.waitForTimeout(250);

  // At 07:15 (before classmates spawn at [2,2]), walk up column 1 to row <= 3 (adjacent to desk_0) -> capture Desktop & Mobile Rizz
  await page.keyboard.down('w');
  for (let s = 0; s < 28; s++) {
    const r = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__?.playerCell?.[1] ?? 10);
    if (r <= 3) break;
    await page.waitForTimeout(140);
  }
  await page.keyboard.up('w');
  await page.waitForTimeout(260);
  await page.getByTestId('context-interact-btn').waitFor({ state: 'visible' });

  await page.getByTestId('context-interact-btn').click();
  await page.getByRole('button', { name: /Rizz/ }).click();
  await page.getByTestId('rizz-minigame').waitFor({ state: 'visible' });
  await page.waitForTimeout(320);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '19_rizz_minigame.png') });
  fs.copyFileSync(path.join(DESKTOP_DIR, '19_rizz_minigame.png'), path.join(BA_DIR, 'ba_05_rizz_after.png'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(MOBILE_DIR, 'm07_rizz_minigame_390x844.png') });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(MOBILE_DIR, 'm11_rizz_landscape_844x390.png') });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.keyboard.press('Escape');

  // Capture Rizz Before (preferGreybox=true)
  await setPreferGreyboxCleanly(page, true);
  await page.getByTestId('context-interact-btn').click();
  await page.getByRole('button', { name: /Rizz/ }).click();
  await page.getByTestId('rizz-minigame').waitFor({ state: 'visible' });
  await page.waitForTimeout(280);
  await page.screenshot({ path: path.join(BA_DIR, 'ba_05_rizz_before.png') });
  await page.keyboard.press('Escape');
  await setPreferGreyboxCleanly(page, false);

  // Advance from 07:15 to 07:55 (pre-class bell) so classmate heroines (QVB, Big C, Big A) and Bro 01..08 are seated in Classroom!
  await page.getByTestId('rail-btn-calendar').click();
  await page.getByTestId('calendar-view').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: '+30m' }).click();
  await advanceVnToEnd(page);
  await page.getByRole('button', { name: '+5m' }).click();
  await advanceVnToEnd(page);
  await page.getByRole('button', { name: '+5m' }).click();
  await advanceVnToEnd(page);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(4400); // Let "+5m" toast fade cleanly before Classroom capture
  const perfClassroom = await samplePerf(page, 'classroom_1440x900');
  await page.screenshot({ path: path.join(DESKTOP_DIR, '05_classroom_exploration.png') });
  fs.copyFileSync(path.join(DESKTOP_DIR, '05_classroom_exploration.png'), path.join(BA_DIR, 'ba_03_classroom_world_after.png'));

  // Capture Before/After Classroom World with preferGreybox=true cleanly (Dev Mode toggled OFF before screenshot)
  await setPreferGreyboxCleanly(page, true);
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(BA_DIR, 'ba_03_classroom_world_before.png') });
  await page.getByTestId('rail-btn-social').click();
  await page.getByTestId('bond-stats-toggle').waitFor({ state: 'visible' });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(BA_DIR, 'ba_04_relationship_journal_before.png') });
  await page.keyboard.press('Escape');

  // Restore production art default (preferGreybox=false)
  await setPreferGreyboxCleanly(page, false);
  await page.waitForTimeout(350);

  // Interact with nearby classmate NPC (Bro 01 at [2,2]) for NPC interaction capture
  await page.getByTestId('context-interact-btn').click();
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '06_movement_and_npc_interaction.png') });
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await setPreferGreyboxCleanly(page, false);

  console.log('[v3.6B Review] 4. Phone, Planner, Social, Items, Minigames, Save/Load, Settings...');
  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-os').waitFor({ state: 'visible' });
  await page.waitForTimeout(240);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '13_phone_home.png') });

  await page.getByTestId('phone-app-messages').click();
  await page.waitForTimeout(240);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '14_phone_messaging.png') });
  await page.keyboard.press('Escape');
  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-app-vocab').waitFor({ state: 'visible' });

  await page.getByTestId('phone-app-vocab').click();
  await page.getByRole('button', { name: /自由練習/ }).click();
  await page.getByTestId('vocab-quiz-active').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '20_vocab_minigame.png') });
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-app-tasks').click();
  await page.getByRole('button', { name: /開啟標註筆記本/ }).click();
  await page.getByTestId('annotation-modal').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '21_annotation_minigame.png') });
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-app-vex').click();
  await page.getByRole('button', { name: /前往 VEX 競技場/ }).click();
  await page.getByTestId('vex-arena').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '22_vex_minigame.png') });
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-calendar').click();
  await page.getByTestId('calendar-view').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '15_daily_planner.png') });
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-social').click();
  await page.getByTestId('bond-stats-toggle').waitFor({ state: 'visible' });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '16_relationship_journal.png') });
  fs.copyFileSync(path.join(DESKTOP_DIR, '16_relationship_journal.png'), path.join(BA_DIR, 'ba_04_relationship_journal_after.png'));
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-items').click();
  await page.getByTestId('collection-album-grid').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '17_memory_collection.png') });
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-menu').click();
  await page.getByTestId('save-slot-card-slot_1').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '23_save_load.png') });

  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '24_settings.png') });
  await page.keyboard.press('Escape');

  console.log('[v3.6B Review] 5. Representative VN scenes (Night, 2-char, 3-char, Choices) & Character Art captures...');
  // 2-char VN (big_a.daily.01) + Before/After + Mobile multichar
  await openDevReplayAndHideDevMode(page, 'big_a.daily.01', 'hsiabo');
  await page.screenshot({ path: path.join(DESKTOP_DIR, '09_vn_two_character.png') });
  fs.copyFileSync(path.join(DESKTOP_DIR, '09_vn_two_character.png'), path.join(BA_DIR, 'ba_02_vn_2char_after.png'));

  // Mobile multichar VN (390x844) & After
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(MOBILE_DIR, 'm04_vn_multichar_390x844.png') });
  fs.copyFileSync(path.join(MOBILE_DIR, 'm04_vn_multichar_390x844.png'), path.join(BA_DIR, 'ba_06_vn_mobile_after.png'));

  // Mobile landscape VN (844x390)
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(MOBILE_DIR, 'm10_vn_landscape_844x390.png') });

  await page.setViewportSize({ width: 1440, height: 900 });
  await exitDevReplayCleanly(page);

  // Capture Before (greybox) of big_a.daily.01 on desktop & mobile 390x844
  await setPreferGreyboxCleanly(page, true);
  await openDevReplayAndHideDevMode(page, 'big_a.daily.01', 'hsiabo');
  await page.screenshot({ path: path.join(BA_DIR, 'ba_02_vn_2char_before.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(280);
  await page.screenshot({ path: path.join(BA_DIR, 'ba_06_vn_mobile_before.png') });
  await page.setViewportSize({ width: 1440, height: 900 });
  await exitDevReplayCleanly(page);
  await setPreferGreyboxCleanly(page, false);

  // Nighttime VN (common.09)
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('theme-mode-select').selectOption('dark');
  await page.keyboard.press('Escape');
  await openDevReplayAndHideDevMode(page, 'common.09', 'hsiabo');
  await page.screenshot({ path: path.join(DESKTOP_DIR, '08_vn_nighttime.png') });
  await exitDevReplayCleanly(page);
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('theme-mode-select').selectOption('follow_time');
  await page.keyboard.press('Escape');

  // 3-char VN (exp3.mixed.001)
  await openDevReplayAndHideDevMode(page, 'exp3.mixed.001', 'big_a');
  await page.screenshot({ path: path.join(DESKTOP_DIR, '10_vn_three_character.png') });
  await exitDevReplayCleanly(page);

  // Dialogue Choices VN (jj.mun.02 with aliased library.webp -> school_library_day.webp)
  await openDevReplayAndHideDevMode(page, 'jj.mun.02', 'jj');
  for (let i = 0; i < 16; i++) {
    if (await page.getByTestId('vn-choice-0').isVisible().catch(() => false)) break;
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(DESKTOP_DIR, '11_vn_dialogue_choices.png') });
  await exitDevReplayCleanly(page);

  // All 8 Character In-Game VN Scale Captures + Expression Variations
  const charSamples = [
    { id: 'hsiabo', scene: 'jj.mun.07', file: 'char_hsiabo.png', label: 'Hsiabo (smile) · restaurant_day' },
    { id: 'hsiabo', scene: 'common.01', file: 'char_hsiabo_neutral.png', label: 'Hsiabo (neutral · alt expression) · bedroom_morning' },
    { id: 'qvb', scene: 'qvb.route.06', file: 'char_qvb.png', label: 'QVB (smile) · cafe_day' },
    { id: 'qvb', scene: 'qvb.daily.01', file: 'char_qvb_alt.png', label: 'QVB (daily expression) · classroom_morning' },
    { id: 'big_c', scene: 'big_c.route.01', file: 'char_big_c.png', label: 'Big C (smile) · classroom_morning' },
    { id: 'big_a', scene: 'big_a.route.06', file: 'char_big_a.png', label: 'Big A (laugh) · cafe_day' },
    { id: 'big_a', scene: 'big_a.daily.01', file: 'char_big_a_neutral.png', label: 'Big A (neutral · alt expression) · classroom_morning' },
    { id: 'gia', scene: 'gia.route.08', file: 'char_gia.png', label: 'Gia (smile) · cafe_day' },
    { id: 'jj', scene: 'jj.route.01', file: 'char_jj.png', label: 'JJ (laugh) · vex_venue_day' },
    { id: 'big_j', scene: 'big_j.route.06', file: 'char_big_j.png', label: 'Big J (smile) · japan_station_day' },
    { id: 'melody', scene: 'melody.route.06', file: 'char_melody.png', label: 'Melody (laugh) · japan_station_day' }
  ];
  for (const cs of charSamples) {
    await openDevReplayAndHideDevMode(page, cs.scene, cs.id);
    await page.screenshot({ path: path.join(CHAR_DIR, cs.file) });
    await exitDevReplayCleanly(page);
  }

  console.log('[v3.6B Review] 6. Mobile Portrait (390x844) & Landscape (844x390)...');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(320);
  const perfMobile = await samplePerf(page, 'classroom_390x844');
  await page.screenshot({ path: path.join(MOBILE_DIR, 'm01_world_exploration_390x844.png') });

  // Tap mobile D-pad step
  await page.getByRole('button', { name: '向右走' }).click();
  await page.waitForTimeout(180);
  await page.screenshot({ path: path.join(MOBILE_DIR, 'm02_movement_controls_390x844.png') });

  // Expand mobile HUD drawer for main navigation view
  await page.locator('.hud-mobile-menu-toggle').click().catch(() => {});
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(MOBILE_DIR, 'm08_main_navigation_390x844.png') });
  await page.locator('.hud-mobile-menu-toggle').click().catch(() => {});

  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-os').waitFor({ state: 'visible' });
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(MOBILE_DIR, 'm05_phone_os_390x844.png') });
  await page.keyboard.press('Escape');

  await page.getByTestId('rail-btn-calendar').click();
  await page.getByTestId('calendar-view').waitFor({ state: 'visible' });
  await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(MOBILE_DIR, 'm06_daily_planner_390x844.png') });
  await page.keyboard.press('Escape');

  // Mobile single-char VN
  await page.setViewportSize({ width: 1440, height: 900 });
  await openDevReplayAndHideDevMode(page, 'common.01', 'hsiabo');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(MOBILE_DIR, 'm03_vn_dialogue_390x844.png') });
  await page.setViewportSize({ width: 1440, height: 900 });
  await exitDevReplayCleanly(page);

  // Mobile landscape world (844x390)
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(280);
  await page.screenshot({ path: path.join(MOBILE_DIR, 'm09_world_landscape_844x390.png') });

  // Capture Landing Before (preferGreybox=true) cleanly on desktop 1440x900
  await page.setViewportSize({ width: 1440, height: 900 });
  await setPreferGreyboxCleanly(page, true);
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.getByTestId('landing-play-btn').waitFor({ state: 'visible' });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(BA_DIR, 'ba_01_landing_before.png') });

  console.log('[v3.6B Review] 7. Building 4 Contact Sheets...');
  const desktopFiles = fs.readdirSync(DESKTOP_DIR).filter((f) => f.endsWith('.png')).sort();
  await renderContactSheet(browser, baseUrl, path.join(REVIEW_DIR, 'CONTACT_SHEET_DESKTOP.png'), {
    title: 'Desktop UI/UX & Production Art Review (24 Screens)',
    subtitle: '1440×900 · Production art enabled by default (preferGreybox: false) · Normal player HUD',
    columns: 4,
    width: 2240,
    cards: desktopFiles.map((f) => ({ rel: `desktop/${f}`, label: f.replace('.png', ''), sub: '1440×900' }))
  });

  const mobileFiles = fs.readdirSync(MOBILE_DIR).filter((f) => f.endsWith('.png')).sort();
  await renderContactSheet(browser, baseUrl, path.join(REVIEW_DIR, 'CONTACT_SHEET_MOBILE.png'), {
    title: 'Mobile Portrait & Landscape Review',
    subtitle: '390×844 Portrait & 844×390 Landscape · Production art enabled by default',
    columns: 4,
    width: 1920,
    cards: mobileFiles.map((f) => ({
      rel: `mobile/${f}`,
      label: f.replace('.png', ''),
      sub: f.includes('844x390') ? '844×390 Landscape' : '390×844 Portrait',
      portrait: !f.includes('844x390')
    }))
  });

  const chibiStripIds = [
    { id: 'hsiabo', hasWalk: true },
    { id: 'qvb', hasWalk: true },
    { id: 'big_c', hasWalk: true },
    { id: 'big_a', hasWalk: true },
    { id: 'gia', hasWalk: true },
    { id: 'jj', hasWalk: true },
    { id: 'big_j', hasWalk: true },
    { id: 'melody', hasWalk: true },
    { id: 'npc_male_gray', hasWalk: false }
  ];
  const chibiExtraHtml = `
    <h2>Available Standard Chibi Animations (Runtime Desktop WebPs · SE Idle &amp; Walk)</h2>
    <div class="chibi-grid">
      ${chibiStripIds
        .map(
          (c) => `
          <div class="chibi-card">
            <div class="chibi-row">
              <img src="${baseUrl}/assets/runtime/characters/${c.id}/chibi/se/idle_00.desktop.webp" alt="${c.id} se idle" />
              ${
                c.hasWalk
                  ? `<img src="${baseUrl}/assets/runtime/characters/${c.id}/chibi/se/walk_02.desktop.webp" alt="${c.id} se walk" />`
                  : ''
              }
            </div>
            <div class="title">${c.id}</div>
            <div class="sub">${c.hasWalk ? 'SE idle_00 + walk_02' : 'SE idle_00 only'}</div>
          </div>`
        )
        .join('')}
    </div>`;

  await renderContactSheet(browser, baseUrl, path.join(REVIEW_DIR, 'CONTACT_SHEET_CHARACTERS.png'), {
    title: 'All 8 Principal Characters — Actual In-Game VN Scale, Expressions, Backgrounds & Chibis',
    subtitle: 'Rendered live through AssetResolver & VNOverlay over real production backgrounds (plus SE chibi animation frames)',
    columns: 2,
    width: 1920,
    cards: charSamples.map((c) => ({ rel: `characters/${c.file}`, label: c.label, sub: `Scene: ${c.scene}` })),
    extraHtml: chibiExtraHtml
  });

  await renderContactSheet(browser, baseUrl, path.join(REVIEW_DIR, 'CONTACT_SHEET_BEFORE_AFTER.png'), {
    title: 'Before (Greybox) vs. After (Muse Production Art) — Identical Scenes',
    subtitle: 'Left: preferGreybox=true · Right: preferGreybox=false (Default)',
    columns: 2,
    width: 2048,
    cards: [
      { rel: 'before_after/ba_01_landing_before.png', label: '1. BEFORE — Landing Page (Greybox)', sub: '1440×900' },
      { rel: 'before_after/ba_01_landing_after.png', label: '1. AFTER — Landing Page (Production)', sub: '1440×900' },
      { rel: 'before_after/ba_02_vn_2char_before.png', label: '2. BEFORE — 2-Char Classroom VN (Greybox)', sub: '1440×900 · big_a.daily.01' },
      { rel: 'before_after/ba_02_vn_2char_after.png', label: '2. AFTER — 2-Char Classroom VN (Production)', sub: '1440×900 · big_a.daily.01' },
      { rel: 'before_after/ba_03_classroom_world_before.png', label: '3. BEFORE — Classroom World & Chibis (Greybox)', sub: '1440×900' },
      { rel: 'before_after/ba_03_classroom_world_after.png', label: '3. AFTER — Classroom World & Chibis (Production)', sub: '1440×900' },
      { rel: 'before_after/ba_04_relationship_journal_before.png', label: '4. BEFORE — Relationship Journal (Greybox)', sub: '1440×900' },
      { rel: 'before_after/ba_04_relationship_journal_after.png', label: '4. AFTER — Relationship Journal (Production)', sub: '1440×900' },
      { rel: 'before_after/ba_05_rizz_before.png', label: '5. BEFORE — QVB Rizz Minigame (Greybox)', sub: '1440×900' },
      { rel: 'before_after/ba_05_rizz_after.png', label: '5. AFTER — QVB Rizz Minigame (Production)', sub: '1440×900' },
      { rel: 'before_after/ba_06_vn_mobile_before.png', label: '6. BEFORE — Mobile VN (Greybox)', sub: '390×844', portrait: true },
      { rel: 'before_after/ba_06_vn_mobile_after.png', label: '6. AFTER — Mobile VN (Production)', sub: '390×844', portrait: true }
    ]
  });

  assert.deepEqual(failedResponses, [], `HTTP >= 400 responses: ${failedResponses.join('; ')}`);
  assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
  assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);

  fs.writeFileSync(
    PERF_REPORT_PATH,
    JSON.stringify(
      {
        milestone: 'v3.6B — Visible Production Art Integration',
        timestamp: new Date().toISOString(),
        landingApproved,
        perfSamples: [perfBedroom, perfClassroom, perfMobile],
        runtimeHealth: { consoleErrors, pageErrors, failedResponses }
      },
      null,
      2
    )
  );

  await ctx.close();
  await browser.close();
  server.close();
  console.log('[v3.6B Review] ALL SCREENSHOTS & CONTACT SHEETS GENERATED AT:', REVIEW_DIR);
}

run().catch((err) => {
  console.error('[v3.6B Review] FAILED:', err);
  process.exit(1);
});
