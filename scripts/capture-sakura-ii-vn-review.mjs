import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const DIST_DIR = path.resolve(process.cwd(), 'apps/game/dist');
const BASE_OUT = '/Users/quentinchih/Documents/HSIABO_PRODUCTION/09_DEVELOPMENT_REPORTS/v3.6C_SAKURA_II';
const REF_DIR = path.join(BASE_OUT, 'DESIGN_REFERENCES');
const OUT_DIR = path.join(BASE_OUT, 'VN_VERTICAL_SLICE_REVIEW');

fs.mkdirSync(REF_DIR, { recursive: true });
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

function startServer(port = 4178) {
  const server = http.createServer((req, res) => {
    const reqUrl = (req.url || '/').split('?')[0];
    if (reqUrl.startsWith('/__refs__/')) {
      const rel = decodeURIComponent(reqUrl.slice('/__refs__/'.length));
      const fp = path.resolve(REF_DIR, rel);
      if (!fp.startsWith(REF_DIR + path.sep) || !fs.existsSync(fp)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
      return;
    }
    if (reqUrl.startsWith('/__out__/')) {
      const rel = decodeURIComponent(reqUrl.slice('/__out__/'.length));
      const fp = path.resolve(OUT_DIR, rel);
      if (!fp.startsWith(OUT_DIR + path.sep) || !fs.existsSync(fp)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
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
    await page.waitForTimeout(125);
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
    await page.waitForTimeout(135);
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(135);
  }

  // Ensure typing animation completes cleanly
  await page.waitForTimeout(550);
  await page.getByTestId('vn-advance-btn').click();
  await page.waitForTimeout(260);
}

async function exitReplayCleanly(page) {
  await page.evaluate(() => {
    window.__HSIABO_SET_VN_PROTO__?.('classic');
  });
  await page.waitForTimeout(120);
  await page.getByRole('button', { name: /退出/ }).click();
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(false));
  await page.waitForTimeout(160);
}

async function renderBoard(browser, outPath, { title, subtitle, columns, width, cards }) {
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
    body { margin: 0; padding: 28px; background: #141120; color: #FFF7EC; font-family: -apple-system, BlinkMacSystemFont, "PingFang TC", "Noto Sans TC", sans-serif; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #E5A9BD; padding-bottom: 12px; margin-bottom: 20px; }
    h1 { margin: 0; font-size: 23px; color: #FFF7EC; letter-spacing: 0.01em; }
    .subtitle { font-size: 13px; color: #9DBCD8; margin-top: 4px; }
    .grid { display: grid; grid-template-columns: repeat(${columns}, minmax(0, 1fr)); gap: 18px; align-items: stretch; }
    .card { background: #201C30; border: 1px solid rgba(255,247,236,0.16); border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; }
    .card.is-highlight { border-color: #E5A9BD; box-shadow: 0 0 0 1px rgba(229,169,189,0.4); }
    .thumb-wrap { background: #0E0C18; display: flex; align-items: center; justify-content: center; overflow: hidden; }
    .thumb-wrap img { width: 100%; height: auto; display: block; }
    .portrait-thumb img { max-height: 520px; width: auto; max-width: 100%; }
    .meta { padding: 12px 14px; display: flex; flex-direction: column; gap: 5px; border-top: 1px solid rgba(255,247,236,0.1); flex: 1; }
    .tag-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .title { font-size: 14px; font-weight: 700; color: #FFF7EC; }
    .badge { font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: #3D7CB3; color: #FFF; white-space: nowrap; }
    .badge.is-sakura { background: #C26486; }
    .badge.is-warn { background: #9C4246; }
    .metrics { font-size: 11.5px; font-family: ui-monospace, SFMono-Regular, monospace; color: #E8C65B; }
    .sub { font-size: 11.5px; color: #D7CEEA; line-height: 1.45; }
  </style></head>
  <body>
    <header>
      <div>
        <h1>${title}</h1>
        <div class="subtitle">${subtitle}</div>
      </div>
      <div class="subtitle">Project Sakura II · Phase 1 Reference-Driven VN Vertical Slice</div>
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
  const server = await startServer(4178);
  const baseUrl = 'http://127.0.0.1:4178';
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

  console.log('[Sakura II VN] 1. Booting /play into Day 1 Classroom world...');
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

  console.log('[Sakura II VN] 2. Capturing Big A Classroom VN (Existing v3.6B vs Aokana Glass vs Senren Silk)...');
  await replaySceneCleanly(page, 'big_a.daily.01', 'classic', 0);
  await page.screenshot({ path: path.join(OUT_DIR, '01_existing_v36b_classroom_vn.png') });

  // Switch live to Treatment A (aokana) on the exact same node!
  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('aokana'));
  await page.waitForTimeout(320);
  const hudHiddenCheck = await page.getByTestId('hud-location-pill').isVisible().catch(() => false);
  assert.equal(hudHiddenCheck, false, 'Simulator HUD must be completely hidden in Sakura II prototype');
  await page.screenshot({ path: path.join(OUT_DIR, '02a_proto_aokana_classroom_vn.png') });

  // Switch via Alt+V hotkey to Treatment B (senren) and verify attribute switch!
  await page.keyboard.press('Alt+v');
  await page.waitForTimeout(320);
  const protoTreat = await page.getByTestId('vn-overlay').getAttribute('data-vn-treatment');
  assert.equal(protoTreat, 'senren', 'Alt+V should toggle cleanly to senren treatment');
  await page.screenshot({ path: path.join(OUT_DIR, '02b_proto_senren_classroom_vn.png') });

  // Functional interaction parity check (Backlog modal opens/closes, Auto toggles, Drawer expands, Hide UI restores)
  await page.getByTestId('vn-history-btn').click();
  await page.getByTestId('vn-history-modal').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await page.getByTestId('vn-auto-btn').click();
  await page.getByTestId('vn-auto-btn').click();
  await page.getByRole('button', { name: '展開控制' }).click();
  await page.getByTestId('vn-hide-btn').click();
  await page.locator('.s2-restore-chip').waitFor({ state: 'visible' });
  await page.locator('.s2-restore-chip').click();
  await page.getByRole('button', { name: '展開控制' }).click();
  await page.waitForTimeout(160);

  // Mobile Portrait (390x844) & Landscape (844x390) on Big A Classroom
  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('aokana'));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, '07_proto_mobile_portrait_390x844.png') });

  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('senren'));
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(OUT_DIR, '07b_proto_senren_mobile_portrait_390x844.png') });

  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('aokana'));
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT_DIR, '08_proto_mobile_landscape_844x390.png') });

  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('senren'));
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(OUT_DIR, '08b_proto_senren_mobile_landscape_844x390.png') });

  await page.setViewportSize({ width: 1440, height: 900 });
  await exitReplayCleanly(page);

  console.log('[Sakura II VN] 3. Capturing Single-Char Daytime, Nighttime, Three-Char, and Choices...');
  // 3. Single-char Daytime (common.01 -> step 1 for Hsiabo portrait)
  await replaySceneCleanly(page, 'common.01', 'aokana', 0);
  await page.screenshot({ path: path.join(OUT_DIR, '03_proto_single_daytime_vn.png') });
  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('classic'));
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(OUT_DIR, '03_classic_single_daytime_vn.png') });
  await exitReplayCleanly(page);

  // 4. Nighttime VN (common.09 with dark presentation theme)
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(true));
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('theme-mode-select').selectOption('dark');
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(false));
  await page.keyboard.press('Escape');

  await replaySceneCleanly(page, 'common.09', 'aokana', 1);
  await page.screenshot({ path: path.join(OUT_DIR, '04_proto_nighttime_vn.png') });
  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('senren'));
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(OUT_DIR, '04b_proto_senren_nighttime_vn.png') });
  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('classic'));
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(OUT_DIR, '04_classic_nighttime_vn.png') });
  await exitReplayCleanly(page);

  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(true));
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('theme-mode-select').selectOption('follow_time');
  await page.evaluate(() => window.__HSIABO_SET_DEV_MODE__?.(false));
  await page.keyboard.press('Escape');

  // 5. Three-character VN (exp3.mixed.001)
  await replaySceneCleanly(page, 'exp3.mixed.001', 'aokana', 1);
  await page.screenshot({ path: path.join(OUT_DIR, '05_proto_three_character_vn.png') });
  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('classic'));
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(OUT_DIR, '05_classic_three_character_vn.png') });
  await exitReplayCleanly(page);

  // 6. Dialogue Choices VN (jj.mun.02)
  await replaySceneCleanly(page, 'jj.mun.02', 'aokana', 0);
  for (let i = 0; i < 16; i++) {
    if (await page.getByTestId('vn-choice-0').isVisible().catch(() => false)) break;
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(140);
  }
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(OUT_DIR, '06_proto_dialogue_choices_vn.png') });
  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('senren'));
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(OUT_DIR, '06b_proto_senren_choices_vn.png') });
  await page.evaluate(() => window.__HSIABO_SET_VN_PROTO__?.('classic'));
  await page.waitForTimeout(220);
  await page.screenshot({ path: path.join(OUT_DIR, '06_classic_dialogue_choices_vn.png') });
  await exitReplayCleanly(page);

  // Verify classic Big A mobile portrait & landscape for before/after sheet
  await replaySceneCleanly(page, 'big_a.daily.01', 'classic', 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(240);
  await page.screenshot({ path: path.join(OUT_DIR, '07_classic_mobile_portrait_390x844.png') });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(240);
  await page.screenshot({ path: path.join(OUT_DIR, '08_classic_mobile_landscape_844x390.png') });
  await page.setViewportSize({ width: 1440, height: 900 });
  await exitReplayCleanly(page);

  console.log('[Sakura II VN] 4. Rendering Reference Boards & Comparison Contact Sheets...');
  await renderBoard(browser, path.join(REF_DIR, 'COMMERCIAL_REFERENCE_BOARD.png'), {
    title: 'Commercial Japanese Visual Novel Reference Board',
    subtitle: 'Spatial composition targets measured directly from Aokana, Senren Banka & Riddle Joker',
    columns: 2,
    width: 2100,
    cards: [
      {
        src: `${baseUrl}/__refs__/ref_01_aokana_classroom_official.jpg`,
        label: 'Aokana — Single-Char Classroom (Steam App 1044620)',
        badge: 'PRIMARY COMP',
        metrics: 'BG: 100% | Char: ~92% | Box: ~22% frosted ruled glass | Top Chrome: 0%',
        sub: 'Full-bleed classroom, huge centered sprite flowing behind translucent lined white glass box, 4-dot pill nameplate, docked bottom-right vertical quick menu.'
      },
      {
        src: `${baseUrl}/__refs__/ref_03_aokana_classroom_twochar.jpg`,
        label: 'Aokana — Two-Char Classroom (Un-dimmed Cast)',
        badge: 'PRIMARY STAGING',
        metrics: 'BG: 100% | Chars: ~88–90% | Inactive Dim: None | Box: ~22% bottom glass',
        sub: 'Both speakers render brightly side-by-side extending down to viewport bottom behind the translucent box.'
      },
      {
        src: `${baseUrl}/__refs__/ref_05_senren_banka_nintendo_official.jpg`,
        label: 'Senren Banka — Edge-to-Edge Silk Wash & Mini-Bust',
        badge: 'DIALOGUE CRAFT',
        badgeClass: 'is-sakura',
        metrics: 'BG: 100% | Chars: ~87% | Wash: ~23% feathered silk | Bust: bottom-left 17%',
        sub: 'No hard card frame; edge-to-edge feathered wash with subtle geometric pattern, open shadowed text beside active mini-bust, top-left notched CHAPTER ribbon.'
      },
      {
        src: `${baseUrl}/__refs__/ref_08_riddle_joker_steam_official.jpg`,
        label: 'Riddle Joker — Outdoor Twilight Wash (Steam App 1277930)',
        badge: 'SUPPLEMENTARY',
        metrics: 'BG: 100% | Char: ~86% | Wash: ~21% violet edge gradient | Slim bottom controls',
        sub: 'Full-bleed outdoor setting, large expressive center bust, subtle hexagonal advance glyph & minimal bottom micro-toolbar.'
      }
    ]
  });

  await renderBoard(browser, path.join(REF_DIR, 'ANNOTATED_COMPARISON_V36B_VS_REFS.png'), {
    title: 'Annotated Critique: Existing v3.6B Anti-Reference vs. Commercial References',
    subtitle: 'Measuring structural composition gaps that triggered Project Sakura II redesign',
    columns: 2,
    width: 2100,
    cards: [
      {
        src: `${baseUrl}/__out__/01_existing_v36b_classroom_vn.png`,
        label: 'ANTI-REFERENCE — Existing v3.6B Classroom VN (1440×900)',
        badge: 'DEFICITS MEASURED',
        badgeClass: 'is-warn',
        metrics: 'BG: 69% (clipped!) | Black Void: 31% | Chars: ~55% (chopped) | Inactive: 0.66 dark',
        sub: 'Opaque 31% bottom box severs scene & truncates waist portraits; top toolbar chrome & web CTA button ("繼續 >") make scene feel like a school web dashboard.'
      },
      {
        src: `${baseUrl}/__refs__/ref_03_aokana_classroom_twochar.jpg`,
        label: 'TARGET ARCHITECTURE — Aokana Two-Character Classroom',
        badge: 'REFERENCE TARGET',
        metrics: 'BG: 100% | Black Void: 0% | Chars: ~88% flowing behind glass | Quick Menu: bottom-right',
        sub: '+33% portrait prominence, zero detached dark bottom void, luminous translucent glass overlay, integrated inline advance indicator.'
      }
    ]
  });

  await renderBoard(browser, path.join(OUT_DIR, 'SIDE_BY_SIDE_REF_VS_PROTOTYPE.png'), {
    title: 'Commercial Reference vs. Project Sakura II VN Prototypes (Big A Classroom)',
    subtitle: 'Direct composition comparison at 1440×900 using Hsiabo’s original Muse artwork & Sakura tokens',
    columns: 2,
    width: 2200,
    cards: [
      {
        src: `${baseUrl}/__refs__/ref_01_aokana_classroom_official.jpg`,
        label: 'Reference 1 — Aokana Classroom Glass (Official Steam)',
        badge: 'REF A',
        metrics: '100% BG · ~92% Sprite · Ruled Glass · Docked Right Quick Menu',
        sub: 'Originals remain untouched reference targets (no proprietary assets copied).'
      },
      {
        src: `${baseUrl}/__out__/02a_proto_aokana_classroom_vn.png`,
        label: 'Treatment A — Sakura II Aokana Glass (Big A Classroom)',
        badge: 'LIVE PROTOTYPE A',
        badgeClass: 'is-sakura',
        highlight: true,
        metrics: '100% BG · ~88% Sprites · Zero Sim HUD · Frosted Ruled Glass · Sakurairo Quick Menu',
        sub: 'Reconstructed cleanly in React/CSS with Big A & Hsiabo production WebPs, 4-dot character pill nameplate, and bottom-right quick menu.'
      },
      {
        src: `${baseUrl}/__refs__/ref_05_senren_banka_nintendo_official.jpg`,
        label: 'Reference 2 — Senren Banka Silk Wash (Official Nintendo)',
        badge: 'REF B',
        metrics: '100% BG · ~87% Sprites · Feathered Edge Wash · Mini-Bust · Top Ribbon',
        sub: 'Reference craftsmanship for open feathered dialogue & speaker mini-bust.'
      },
      {
        src: `${baseUrl}/__out__/02b_proto_senren_classroom_vn.png`,
        label: 'Treatment B — Sakura II Senren Silk Wash (Big A Classroom)',
        badge: 'LIVE PROTOTYPE B',
        badgeClass: 'is-sakura',
        highlight: true,
        metrics: '100% BG · ~88% Sprites · Geometric Asanoha Silk Wash · Live Speaker Mini-Bust',
        sub: 'Edge-to-edge feathered wash with inline SVG geometric weave, Hsiabo mini-bust, notched scene ribbon & collapsible drawer.'
      }
    ]
  });

  await renderBoard(browser, path.join(OUT_DIR, 'BEFORE_AFTER_CONTACT_SHEET.png'), {
    title: 'Before (v3.6B Classic) vs. After (Sakura II Prototype) Across All Scenarios',
    subtitle: 'Left: Existing v3.6B Presentation · Right: Sakura II Prototype A (Aokana Classroom Glass)',
    columns: 2,
    width: 2100,
    cards: [
      {
        src: `${baseUrl}/__out__/01_existing_v36b_classroom_vn.png`,
        label: '1. BEFORE — Classroom 2-Char (v3.6B)',
        sub: '1440×900 · 69% BG, detached 31% bottom box, top chrome'
      },
      {
        src: `${baseUrl}/__out__/02a_proto_aokana_classroom_vn.png`,
        label: '1. AFTER — Classroom 2-Char (Sakura II)',
        badge: 'AFTER',
        badgeClass: 'is-sakura',
        highlight: true,
        sub: '1440×900 · 100% BG, 87dvh sprites, ruled glass + quick menu'
      },
      {
        src: `${baseUrl}/__out__/03_classic_single_daytime_vn.png`,
        label: '2. BEFORE — Daytime Single-Char (v3.6B)',
        sub: '1440×900 · Bedroom morning'
      },
      {
        src: `${baseUrl}/__out__/03_proto_single_daytime_vn.png`,
        label: '2. AFTER — Daytime Single-Char (Sakura II)',
        badge: 'AFTER',
        badgeClass: 'is-sakura',
        highlight: true,
        sub: '1440×900 · 91dvh centered Hsiabo over 100% full-bleed bedroom'
      },
      {
        src: `${baseUrl}/__out__/04_classic_nighttime_vn.png`,
        label: '3. BEFORE — Nighttime VN (v3.6B)',
        sub: '1440×900 · Dark theme'
      },
      {
        src: `${baseUrl}/__out__/04_proto_nighttime_vn.png`,
        label: '3. AFTER — Nighttime VN (Sakura II)',
        badge: 'AFTER',
        badgeClass: 'is-sakura',
        highlight: true,
        sub: '1440×900 · Deep twilight frosted glass over full bedroom night sky'
      },
      {
        src: `${baseUrl}/__out__/05_classic_three_character_vn.png`,
        label: '4. BEFORE — 3-Character VN (v3.6B)',
        sub: '1440×900 · exp3.mixed.001'
      },
      {
        src: `${baseUrl}/__out__/05_proto_three_character_vn.png`,
        label: '4. AFTER — 3-Character VN (Sakura II)',
        badge: 'AFTER',
        badgeClass: 'is-sakura',
        highlight: true,
        sub: '1440×900 · 83dvh 3-cast staging (19%/50%/81%), luminous inactive clarity'
      },
      {
        src: `${baseUrl}/__out__/06_classic_dialogue_choices_vn.png`,
        label: '5. BEFORE — Dialogue Choices (v3.6B)',
        sub: '1440×900 · jj.mun.02'
      },
      {
        src: `${baseUrl}/__out__/06_proto_dialogue_choices_vn.png`,
        label: '5. AFTER — Dialogue Choices (Sakura II)',
        badge: 'AFTER',
        badgeClass: 'is-sakura',
        highlight: true,
        sub: '1440×900 · Frosted choice ribbons hovering cleanly over library scene'
      },
      {
        src: `${baseUrl}/__out__/07_classic_mobile_portrait_390x844.png`,
        label: '6. BEFORE — Mobile Portrait (v3.6B)',
        portrait: true,
        sub: '390×844 · Small busts pinned above opaque bottom strip'
      },
      {
        src: `${baseUrl}/__out__/07_proto_mobile_portrait_390x844.png`,
        label: '6. AFTER — Mobile Portrait (Sakura II)',
        badge: 'AFTER',
        badgeClass: 'is-sakura',
        highlight: true,
        portrait: true,
        sub: '390×844 · Active-speaker-forward 67dvh + recessed partner + clean bottom dock'
      },
      {
        src: `${baseUrl}/__out__/08_classic_mobile_landscape_844x390.png`,
        label: '7. BEFORE — Mobile Landscape (v3.6B)',
        sub: '844×390 · Short portraits + bulky top header controls'
      },
      {
        src: `${baseUrl}/__out__/08_proto_mobile_landscape_844x390.png`,
        label: '7. AFTER — Mobile Landscape (Sakura II)',
        badge: 'AFTER',
        badgeClass: 'is-sakura',
        highlight: true,
        sub: '844×390 · Switch/Vita handheld framing: 90dvh sprites + right 2-col icon rail'
      }
    ]
  });

  await renderBoard(browser, path.join(OUT_DIR, 'TREATMENT_A_VS_B_COMPARISON.png'), {
    title: 'Prototype Treatment A (Aokana Glass) vs. Treatment B (Senren Silk Wash)',
    subtitle: 'Both options run live via ?vnProto=aokana / ?vnProto=senren or Alt+V',
    columns: 2,
    width: 2100,
    cards: [
      {
        src: `${baseUrl}/__out__/02a_proto_aokana_classroom_vn.png`,
        label: 'A — Classroom Daytime (Aokana Glass)',
        sub: 'Bright frosted ruled notebook card + 4-dot speaker pill + bottom-right quick menu'
      },
      {
        src: `${baseUrl}/__out__/02b_proto_senren_classroom_vn.png`,
        label: 'B — Classroom Daytime (Senren Silk Wash)',
        sub: 'Full-width feathered wash + active speaker mini-bust + top notched chapter ribbon'
      },
      {
        src: `${baseUrl}/__out__/04_proto_nighttime_vn.png`,
        label: 'A — Bedroom Nighttime (Aokana Glass)',
        sub: 'Deep translucent twilight glass over night lighting'
      },
      {
        src: `${baseUrl}/__out__/04b_proto_senren_nighttime_vn.png`,
        label: 'B — Bedroom Nighttime (Senren Silk Wash)',
        sub: 'Midnight silk feather wash + Hsiabo mini-bust'
      },
      {
        src: `${baseUrl}/__out__/06_proto_dialogue_choices_vn.png`,
        label: 'A — Library Choices (Aokana Glass)',
        sub: 'Clear translucent ribbons with bottom prompt strip'
      },
      {
        src: `${baseUrl}/__out__/06b_proto_senren_choices_vn.png`,
        label: 'B — Library Choices (Senren Silk Wash)',
        sub: 'Shadowed prompt over silk wash + subtle chapter bookmark'
      }
    ]
  });

  assert.deepEqual(failedResponses, [], `HTTP >= 400 responses: ${failedResponses.join('; ')}`);
  assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
  assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);

  await ctx.close();
  await browser.close();
  server.close();
  console.log('[Sakura II VN] ALL SCREENSHOTS & BOARDS GENERATED CLEANLY AT:', OUT_DIR);
}

run().catch((err) => {
  console.error('[Sakura II VN] FAILED:', err);
  process.exit(1);
});
