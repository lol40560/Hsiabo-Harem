import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const DIST_DIR = path.resolve(process.cwd(), 'apps/game/dist');
const BASE_OUT = '/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6C_SAKURA_II';
const PHASE1_DIR = path.join(BASE_OUT, 'VN_VERTICAL_SLICE_REVIEW');
const REF_P1B_DIR = path.join(BASE_OUT, 'DESIGN_REFERENCES_PHASE1B');
const OUT_DIR = path.join(BASE_OUT, 'PHASE_1B_COMPACT_VN_REVIEW');

fs.mkdirSync(OUT_DIR, { recursive: true });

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

function startServer(port = 4179) {
  const server = http.createServer((req, res) => {
    const reqUrl = (req.url || '/').split('?')[0];
    const mounts = [
      ['/__refs_p1b__/', REF_P1B_DIR],
      ['/__phase1__/', PHASE1_DIR],
      ['/__out__/', OUT_DIR]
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
    const choiceVis = await page.getByTestId('vn-choice-0').isVisible().catch(() => false);
    if (choiceVis) {
      await page.getByTestId('vn-choice-0').click();
    } else {
      const adv = page.getByTestId('vn-advance-btn');
      if (await adv.isVisible().catch(() => false)) await adv.click();
    }
    await page.waitForTimeout(115);
  }
}

async function replaySceneCleanly(page, sceneId, mode = 'aokana', advanceSteps = 0) {
  await page.evaluate((m) => {
    window.__HSIABO_SET_DEV_MODE__?.(true);
    window.__HSIABO_SET_VN_PROTO__?.(m);
  }, mode);
  await page.getByTestId('rail-btn-menu').click();
  await page.getByTestId('open-dev-qa-btn').click();
  await page.getByTestId('qa-tab-scenes').click();
  await page.getByTestId('qa-scene-search').fill(sceneId);
  await page.getByTestId(`qa-replay-${sceneId}`).click();
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(false));

  for (let i = 0; i < advanceSteps; i++) {
    const choiceVis = await page.getByTestId('vn-choice-0').isVisible().catch(() => false);
    if (choiceVis) break;
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(120);
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(120);
  }

  // Finish typewriter reveal on the active node without advancing past it
  await page.waitForFunction(
    () => !(document.querySelector('.s2-aokana-text')?.textContent || '').includes('▌'),
    { timeout: 3000 }
  ).catch(async () => {
    if (await page.getByTestId('vn-advance-btn').isVisible().catch(() => false)) {
      await page.getByTestId('vn-advance-btn').click();
    }
  });
  await page.waitForTimeout(160);
}

async function exitReplayCleanly(page) {
  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('classic'));
  await page.waitForTimeout(120);
  await page.getByRole('button', { name: /退出/ }).click();
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(false));
  await page.waitForTimeout(160);
}

async function measureCompactBox(page) {
  return page.evaluate(() => {
    const box = document.querySelector('.s2-aokana-box');
    const txt = document.querySelector('.s2-aokana-text');
    const rail = document.querySelector('.s2-unified-rail');
    const plate = document.querySelector('.s2-aokana-nameplate');
    const rect = box?.getBoundingClientRect();
    const plateRect = plate?.getBoundingClientRect();
    const railRect = rail?.getBoundingClientRect();
    const cs = txt ? getComputedStyle(txt) : null;
    const vh = window.innerHeight;
    return {
      width: rect ? Math.round(rect.width) : 0,
      height: rect ? Math.round(rect.height) : 0,
      heightPct: rect ? Number(((rect.height / vh) * 100).toFixed(2)) : 0,
      fontSizePx: cs ? parseFloat(cs.fontSize) : 0,
      lineHeightPx: cs ? parseFloat(cs.lineHeight) : 0,
      railPlateGapPx: plateRect && railRect ? Math.round(railRect.left - plateRect.right) : 0,
      textSample: txt?.textContent?.trim() ?? ''
    };
  });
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
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #E5A9BD; padding-bottom: 12px; margin-bottom: 18px; }
    h1 { margin: 0; font-size: 22px; color: #FFF7EC; }
    .subtitle { font-size: 12.5px; color: #9DBCD8; margin-top: 4px; }
    .grid { display: grid; grid-template-columns: repeat(${columns}, minmax(0, 1fr)); gap: 16px; align-items: stretch; }
    .card { background: #201C30; border: 1px solid rgba(255,247,236,0.16); border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; }
    .card.is-highlight { border-color: #E5A9BD; box-shadow: 0 0 0 1px rgba(229,169,189,0.45); }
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
  const server = await startServer(4179);
  const baseUrl = 'http://127.0.0.1:4179';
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

  console.log('[Phase 1B] 1. Booting /play into Day 1 Classroom world...');
  await page.goto(`${baseUrl}/play`, { waitUntil: 'networkidle' });
  await page.getByTestId('menu-open-newgame-flow-btn').waitFor({ state: 'visible' });
  await page.getByTestId('menu-open-newgame-flow-btn').click();
  await page.getByTestId('difficulty-card-normal').click();
  await page.getByTestId('newgame-step1-next').click();
  await page.getByTestId('newgame-step2-next').click();
  await page.getByTestId('menu-new-game-btn').click();
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await advanceVnToEnd(page);
  await page.getByTestId('phaser-world-host').waitFor({ state: 'visible' });

  console.log('[Phase 1B] 2. Capturing Short 1-Line Classroom Dialogue...');
  await replaySceneCleanly(page, 'big_a.daily.01', 'aokana', 0);
  const shortMetrics = await measureCompactBox(page);
  console.log('[Metrics] Short Classroom Box:', shortMetrics);
  assert.ok(shortMetrics.heightPct >= 12 && shortMetrics.heightPct <= 18, `Short dialogue height ${shortMetrics.heightPct}% must be within 12–18%`);
  assert.ok(shortMetrics.fontSizePx >= 22 && shortMetrics.fontSizePx <= 26, `Font size ${shortMetrics.fontSizePx}px must be 22–26px`);
  await page.screenshot({ path: path.join(OUT_DIR, '01_short_one_line_classroom.png') });

  // Mobile Portrait (390x844) & Landscape (844x390) on Big A Classroom
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const mobilePortraitMetrics = await measureCompactBox(page);
  console.log('[Metrics] Mobile Portrait:', mobilePortraitMetrics);
  assert.ok(mobilePortraitMetrics.railPlateGapPx > 20, `Mobile nameplate/rail gap ${mobilePortraitMetrics.railPlateGapPx}px must have clean clearance`);
  await page.screenshot({ path: path.join(OUT_DIR, '09_mobile_portrait_390x844.png') });

  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(300);
  const mobileLandMetrics = await measureCompactBox(page);
  console.log('[Metrics] Mobile Landscape:', mobileLandMetrics);
  await page.screenshot({ path: path.join(OUT_DIR, '10_mobile_landscape_844x390.png') });

  // Back to desktop for Dialogue History Drawer (08_dialogue_history)
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(220);
  if (await page.getByTestId('vn-advance-btn').isVisible().catch(() => false)) {
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(220);
  }
  await page.getByTestId('vn-history-btn').click();
  await page.getByTestId('vn-history-modal').waitFor({ state: 'visible' });
  await page.waitForTimeout(180);
  await page.screenshot({ path: path.join(OUT_DIR, '08_dialogue_history.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(150);
  await exitReplayCleanly(page);

  console.log('[Phase 1B] 3. Capturing Longer Multiline Dialogue (adaptive expansion)...');
  await replaySceneCleanly(page, 'gia.route.02', 'aokana', 0);
  let multiMetrics = await measureCompactBox(page);
  for (let step = 0; step < 6 && multiMetrics.height <= shortMetrics.height; step++) {
    const advBtn = page.getByTestId('vn-advance-btn');
    if (!(await advBtn.isVisible().catch(() => false))) break;
    await advBtn.click();
    await page.waitForTimeout(140);
    if (await advBtn.isVisible().catch(() => false)) {
      await advBtn.click();
    }
    await page.waitForFunction(
      () => !(document.querySelector('.s2-aokana-text')?.textContent || '').includes('▌'),
      { timeout: 2500 }
    ).catch(() => {});
    await page.waitForTimeout(180);
    multiMetrics = await measureCompactBox(page);
  }
  if (multiMetrics.height <= shortMetrics.height) {
    await exitReplayCleanly(page);
    await replaySceneCleanly(page, 'jj.mun.05', 'aokana', 0);
    for (let step = 0; step < 6 && multiMetrics.height <= shortMetrics.height; step++) {
      const advBtn = page.getByTestId('vn-advance-btn');
      if (!(await advBtn.isVisible().catch(() => false))) break;
      await advBtn.click();
      await page.waitForTimeout(140);
      if (await advBtn.isVisible().catch(() => false)) {
        await advBtn.click();
      }
      await page.waitForFunction(
        () => !(document.querySelector('.s2-aokana-text')?.textContent || '').includes('▌'),
        { timeout: 2500 }
      ).catch(() => {});
      await page.waitForTimeout(180);
      multiMetrics = await measureCompactBox(page);
    }
  }
  console.log('[Metrics] Multiline Adaptive Box:', multiMetrics);
  await page.screenshot({ path: path.join(OUT_DIR, '02_longer_multiline_dialogue.png') });
  await exitReplayCleanly(page);

  console.log('[Phase 1B] 4. Capturing Single-Char, Two-Char, Choices, Nighttime, and Three-Char Scenes...');
  await replaySceneCleanly(page, 'common.01', 'aokana', 0);
  await page.screenshot({ path: path.join(OUT_DIR, '03_single_character_daytime.png') });
  await exitReplayCleanly(page);

  // Two-character dialogue & Choice selection (jj.mun.02)
  await replaySceneCleanly(page, 'jj.mun.02', 'aokana', 0);
  await page.screenshot({ path: path.join(OUT_DIR, '05_two_character_dialogue.png') });
  for (let i = 0; i < 16; i++) {
    if (await page.getByTestId('vn-choice-0').isVisible().catch(() => false)) break;
    const advBtn = page.getByTestId('vn-advance-btn');
    if (!(await advBtn.isVisible().catch(() => false))) break;
    await advBtn.click();
    await page.waitForTimeout(140);
  }
  await page.getByTestId('vn-choice-0').waitFor({ state: 'visible' });
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(OUT_DIR, '07_choice_selection.png') });
  await exitReplayCleanly(page);

  // Nighttime scene
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(true));
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('theme-mode-select').selectOption('dark');
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(false));
  await page.keyboard.press('Escape');

  await replaySceneCleanly(page, 'common.09', 'aokana', 1);
  await page.screenshot({ path: path.join(OUT_DIR, '04_nighttime_scene.png') });
  await exitReplayCleanly(page);

  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(true));
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('theme-mode-select').selectOption('follow_time');
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(false));
  await page.keyboard.press('Escape');

  // Three-character scene
  await replaySceneCleanly(page, 'exp3.mixed.001', 'aokana', 1);
  await page.screenshot({ path: path.join(OUT_DIR, '06_three_character_dialogue.png') });
  await exitReplayCleanly(page);

  console.log('[Phase 1B] 5. Recording short interactive gameplay clip (.webm)...');
  const videoDir = path.join(OUT_DIR, '_video_tmp');
  fs.mkdirSync(videoDir, { recursive: true });
  const recCtx = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } }
  });
  const recPage = await recCtx.newPage();
  await recPage.goto(`${baseUrl}/play?vnProto=aokana`, { waitUntil: 'networkidle' });
  await recPage.getByTestId('menu-open-newgame-flow-btn').click();
  await recPage.getByTestId('difficulty-card-normal').click();
  await recPage.getByTestId('newgame-step1-next').click();
  await recPage.getByTestId('newgame-step2-next').click();
  await recPage.getByTestId('menu-new-game-btn').click();
  await recPage.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await recPage.waitForTimeout(800);
  await recPage.getByTestId('vn-advance-btn').click();
  await recPage.waitForTimeout(600);
  await recPage.getByTestId('vn-advance-btn').click();
  await recPage.waitForTimeout(600);
  await recPage.getByTestId('vn-history-btn').click();
  await recPage.waitForTimeout(700);
  await recPage.keyboard.press('Escape');
  await recPage.waitForTimeout(450);
  await recPage.getByTestId('vn-auto-btn').click();
  await recPage.waitForTimeout(900);
  const video = recPage.video();
  await recCtx.close();
  const recordedPath = await video.path();
  const clipDest = path.join(OUT_DIR, 'compact_vn_gameplay_clip.webm');
  fs.copyFileSync(recordedPath, clipDest);
  fs.rmSync(videoDir, { recursive: true, force: true });
  console.log('[Phase 1B] Saved gameplay video:', clipDest);

  console.log('[Phase 1B] 6. Rendering 3-Way Comparison Sheet, Contact Sheet, and Reference Board...');
  await renderBoard(browser, path.join(OUT_DIR, 'THREE_WAY_COMPARISON_SHEET.png'), {
    title: 'SAKURA II — THREE-WAY CLASSROOM VN EVOLUTION (CLASSIC -> PHASE 1 -> PHASE 1B COMPACT)',
    subtitle: 'Identical Big A Classroom Scene · 1440×900 · Measured Viewport Footprint & Layout Evolution',
    footerTag: 'Hsiabo\'s Harem · Project Sakura II Phase 1B',
    columns: 3,
    width: 1920,
    cards: [
      {
        src: `${baseUrl}/__phase1__/01_existing_v36b_classroom_vn.png`,
        label: '1. Classic UI (v3.6B Baseline)',
        badge: 'Legacy Default',
        badgeClass: 'is-warn',
        metrics: 'Bottom-docked dark slab (~29% band) + HUD chrome',
        sub: 'Detached web card inside dark bottom zone; small framed sprites; simulator controls visible during narrative.'
      },
      {
        src: `${baseUrl}/__phase1__/02a_proto_aokana_classroom_vn.png`,
        label: '2. Phase 1 Treatment A (Initial Glass Box)',
        badge: 'Phase 1 Gate',
        metrics: '~24% height (~214px) + 174px right column of circles & pills',
        sub: 'Full-bleed portraits achieved, but tall dialogue dock & duplicate right-hand circle+pill columns still feel bottom-heavy.'
      },
      {
        src: `${baseUrl}/__out__/01_short_one_line_classroom.png`,
        label: '3. Phase 1B Compact Treatment A (New)',
        badge: 'Compact Floating',
        badgeClass: 'is-sakura',
        highlight: true,
        metrics: `${shortMetrics.height}px (${shortMetrics.heightPct}% viewport height) · ${shortMetrics.fontSizePx}px type · Unified Lip Rail`,
        sub: 'ATRI-scaled centered stationery glass overlay; background breathes around & beneath; single unified control rail straddling top-right lip.'
      }
    ]
  });

  await renderBoard(browser, path.join(OUT_DIR, 'COMPACT_VN_CONTACT_SHEET.png'), {
    title: 'PROJECT SAKURA II — PHASE 1B COMPACT FLOATING VN CONTACT SHEET',
    subtitle: 'All 10 Mandatory Rendered Scenes · Production Assets + Adaptive Expansion + Responsive Stagings',
    footerTag: 'Compact Floating Treatment A (Classic remains default)',
    columns: 3,
    width: 1920,
    cards: [
      { src: `${baseUrl}/__out__/01_short_one_line_classroom.png`, label: '01 · Short 1-Line Classroom (1440×900)', badge: `${shortMetrics.heightPct}% VH`, badgeClass: 'is-sakura', highlight: true, sub: `Box ${shortMetrics.width}×${shortMetrics.height}px, ${shortMetrics.fontSizePx}px font, zero HUD chrome.` },
      { src: `${baseUrl}/__out__/02_longer_multiline_dialogue.png`, label: '02 · Multiline Adaptive Expansion', badge: `${multiMetrics.heightPct}% VH`, metrics: `${multiMetrics.height}px expanded height`, sub: 'Expands upward organically while sprites & camera stay locked.' },
      { src: `${baseUrl}/__out__/03_single_character_daytime.png`, label: '03 · Single-Char Daytime', badge: 'Daytime', sub: 'Centered 85dvh protagonist over warm ivory ruled glass.' },
      { src: `${baseUrl}/__out__/04_nighttime_scene.png`, label: '04 · Nighttime VN', badge: 'Twilight Plum', sub: 'High-contrast cream ink on plum glass with sakura top accent.' },
      { src: `${baseUrl}/__out__/05_two_character_dialogue.png`, label: '05 · Two-Character Dialogue', badge: '2-Char', sub: 'Balanced bilateral spacing with subtle inactive dimming.' },
      { src: `${baseUrl}/__out__/06_three_character_dialogue.png`, label: '06 · Three-Character Dialogue', badge: '3-Char', sub: 'Foregrounded active speaker over full classroom vista.' },
      { src: `${baseUrl}/__out__/07_choice_selection.png`, label: '07 · Choice Selection', badge: 'Choices', sub: 'Stationery choice ribbons centered cleanly above floating dialogue.' },
      { src: `${baseUrl}/__out__/08_dialogue_history.png`, label: '08 · Dialogue Backlog Drawer', badge: 'History', sub: 'Clean Sakura reader modal replacing legacy generic box.' },
      { src: `${baseUrl}/__out__/09_mobile_portrait_390x844.png`, label: '09 · Mobile Portrait (390×844)', badge: 'Portrait', badgeClass: 'is-sakura', portrait: true, sub: `26%/72% wide sprite spacing (faces clear) + ${mobilePortraitMetrics.railPlateGapPx}px lip gap.` },
      { src: `${baseUrl}/__out__/10_mobile_landscape_844x390.png`, label: '10 · Mobile Landscape (844×390)', badge: 'Landscape', badgeClass: 'is-sakura', sub: `${mobileLandMetrics.height}px sleek bottom bar keeping eyes & classroom high.` }
    ]
  });

  await renderBoard(browser, path.join(REF_P1B_DIR, 'NON_VN_FUTURE_SURFACES_REFERENCE_BOARD.png'), {
    title: 'PROJECT SAKURA II — PHASE 1B COMMERCIAL REFERENCE BOARD (VN + FUTURE NON-VN SURFACES)',
    subtitle: 'Curated Target Benchmarks Used Strictly for Composition & UX Architecture (Zero Copied Assets)',
    footerTag: 'Design Audit Only — Pending Owner Sign-Off Before Implementation',
    columns: 3,
    width: 1920,
    cards: [
      {
        src: `${baseUrl}/__refs_p1b__/ref_atri_compact_vn.jpg`,
        label: 'ATRI -My Dear Moments- (Compact VN Benchmark)',
        badge: 'Implemented in 1B',
        badgeClass: 'is-sakura',
        highlight: true,
        sub: 'Target: Minimal floating dialogue footprint over live environment without a dark bottom band; background & torso visible beneath.'
      },
      {
        src: `${baseUrl}/__refs_p1b__/ref_littlewood_hud.jpg`,
        label: 'Littlewood (Minimal World HUD)',
        badge: 'Future Phase 2A',
        sub: 'Target: Ultra-quiet corner Day/Clock/Stamina badges giving >85% screen space back to world exploration & chibi sprites.'
      },
      {
        src: `${baseUrl}/__refs_p1b__/ref_death_becomes_you_saveload.jpg`,
        label: 'Death Becomes You (Save / Load Gallery)',
        badge: 'Future Phase 2A',
        sub: 'Target: Visual scene-thumbnail memory cards per save slot + timestamp/chapter badge (0 new Muse art needed).'
      },
      {
        src: `${baseUrl}/__refs_p1b__/ref_acnh_nookphone.jpg`,
        label: 'ACNH NookPhone (Diegetic Handheld Phone)',
        badge: 'Future Phase 2B',
        sub: 'Target: Slide-up rounded handheld UI over blurred world without outer OS modal window chrome or double headers.'
      },
      {
        src: `${baseUrl}/__refs_p1b__/ref_p5r_classroom.jpg`,
        label: 'Persona 5 Royal (Calendar & Daily Rhythm)',
        badge: 'Future Phase 2B/C',
        sub: 'Target: Unmistakable graphic date/phase identity + slim planner flow rather than spreadsheet dashboard tables.'
      },
      {
        src: `${baseUrl}/__refs_p1b__/ref_p5r_cafe.jpg`,
        label: 'Persona 5 Royal (Expressive Confidants & Map)',
        badge: 'Future Phase 2B/C',
        sub: 'Target: Character-first Bond spreads with prominent portraits & live location presence badges on campus/city travel.'
      }
    ]
  });

  await browser.close();
  server.close();

  assert.equal(pageErrors.length, 0, `Page errors found: ${pageErrors.join(' | ')}`);
  assert.equal(failedResponses.length, 0, `HTTP >=400 responses: ${failedResponses.join(' | ')}`);
  console.log('[Phase 1B] All captures & boards generated cleanly! Console errors:', consoleErrors.length);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
