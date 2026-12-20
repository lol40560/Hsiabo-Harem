import { travelFromMap } from './travel-from-map.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const DIST_DIR = path.resolve(process.cwd(), 'apps/game/dist');
const OUT_DIR = path.resolve(process.cwd(), 'tests/e2e/screenshots-v36b-pilot');
fs.mkdirSync(OUT_DIR, { recursive: true });

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png'
};

function startDistServer(port = 4176) {
  const server = http.createServer((req, res) => {
    const reqUrl = (req.url || '/').split('?')[0];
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

  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => resolve(server));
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
    await page.waitForTimeout(125);
  }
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
    const assetRequests = resources.filter((r) => r.name.includes('/assets/')).length;
    const runtimeWebpRequests = resources
      .filter((r) => r.name.includes('/assets/runtime/'))
      .map((r) => ({
        name: r.name.split('/assets/runtime/')[1],
        transferSize: r.transferSize || 0,
        encodedBodySize: r.encodedBodySize || 0
      }));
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
      assetRequestsCount: assetRequests,
      runtimeWebpRequestsCount: runtimeWebpRequests.length,
      worldDebug: window.__HSIABO_WORLD_DEBUG__ ?? null,
      assetTelemetry: window.__HSIABO_ASSET_TELEMETRY__ ? window.__HSIABO_ASSET_TELEMETRY__() : null
    };
  }, label);
}

async function enterFreshWorld(page, baseUrl) {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.getByTestId('landing-play-btn').click();
  await page.getByTestId('menu-open-newgame-flow-btn').waitFor({ state: 'visible' });
  await page.getByTestId('menu-open-newgame-flow-btn').click();
  await page.getByTestId('difficulty-card-normal').click();
  await page.getByTestId('newgame-step1-next').click();
  await page.getByTestId('newgame-step2-next').click();
  await page.getByTestId('menu-new-game-btn').click();
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await advanceVnToEnd(page);
  await page.getByTestId('phaser-world-host').waitFor({ state: 'visible' });
  await page.waitForFunction(() => Boolean(window.__HSIABO_WORLD_DEBUG__));
  await page.waitForTimeout(300);
}

async function openDevReplayScene(page, sceneId) {
  await page.getByTestId('rail-btn-menu').click();
  await page.getByTestId('open-dev-qa-btn').click();
  await page.getByTestId('qa-tab-scenes').click();
  await page.getByTestId('qa-scene-search').fill(sceneId);
  await page.getByTestId(`qa-replay-${sceneId}`).click();
  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await page.waitForTimeout(350);
}

async function measureVnStage(page, speakerId = 'hsiabo') {
  return page.evaluate((spk) => {
    const card = document.querySelector(`[data-testid="vn-portrait-${spk}"]`);
    const img = card?.querySelector('img');
    const bg = document.querySelector('.vn-bg');
    const overlay = document.querySelector('[data-testid="vn-overlay"]');
    const rect = img?.getBoundingClientRect();
    const otherCards = Array.from(document.querySelectorAll('[data-testid^="vn-portrait-"]'))
      .filter((el) => el.getAttribute('data-testid') !== `vn-portrait-${spk}`)
      .map((el) => {
        const oimg = el.querySelector('img');
        return {
          testId: el.getAttribute('data-testid'),
          approved: oimg?.getAttribute('data-asset-approved'),
          tier: oimg?.getAttribute('data-asset-tier'),
          logicalKey: oimg?.getAttribute('data-logical-key')
        };
      });
    return {
      toneClass: overlay?.className ?? '',
      approved: img?.getAttribute('data-asset-approved'),
      tier: img?.getAttribute('data-asset-tier'),
      logicalKey: img?.getAttribute('data-logical-key'),
      src: img?.getAttribute('src'),
      bgApproved: bg?.getAttribute('data-asset-approved'),
      bgTier: bg?.getAttribute('data-asset-tier'),
      bgLogicalKey: bg?.getAttribute('data-logical-key'),
      bgSrc: bg?.getAttribute('src'),
      bgNaturalWidth: bg ? bg.naturalWidth : 0,
      bgNaturalHeight: bg ? bg.naturalHeight : 0,
      anchor: card?.getAttribute('data-portrait-anchor'),
      naturalWidth: img?.naturalWidth ?? 0,
      naturalHeight: img?.naturalHeight ?? 0,
      rect: rect
        ? { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) }
        : null,
      otherPortraits: otherCards
    };
  }, speakerId);
}

async function run() {
  const server = await startDistServer(4176);
  const baseUrl = 'http://127.0.0.1:4176';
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

  console.log('[v3.6B Pilot] 1. Entering world & enabling Developer Mode + Real Production Pack (preferGreybox=false)...');
  await enterFreshWorld(page, baseUrl);

  // Enable Developer Mode & uncheck preferGreybox so the built 24-file assets/production-pack.json activates
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('toggle-developer-mode').check();
  await page.getByTestId('toggle-prefer-greybox').uncheck();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(450);

  // ==================== PERFORMANCE SAMPLES (EQUIVALENT TO v3.6A) ====================
  console.log('[v3.6B Pilot] 2. Collecting desktop, mobile & scene-transition perf metrics...');
  const perfSamples = [];
  perfSamples.push(await samplePerf(page, 'bedroom_1280x720'));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(mobileOverflow, false, 'Mobile world must not overflow horizontally');
  perfSamples.push(await samplePerf(page, 'bedroom_390x844'));

  // Screenshot 6b: Mobile World Exploration (real Hsiabo SE chibi)
  await page.screenshot({ path: path.join(OUT_DIR, '06b_world_exploration_mobile_390x844.png') });

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(260);
  // Screenshot 6a: Desktop World Exploration (overview)
  await page.screenshot({ path: path.join(OUT_DIR, '06a_world_exploration_desktop.png') });

  const travelTo = async (mapId) => {
    await page.getByTestId('rail-btn-map').click();
    await travelFromMap(page, mapId === 'bedroom' ? 'home' : 'campus', mapId);
    await advanceVnToEnd(page);
    await page.waitForTimeout(280);
  };
  await travelTo('classroom');
  perfSamples.push(await samplePerf(page, 'classroom_1280x720'));
  await travelTo('courtyard');
  await travelTo('corridor');
  await travelTo('bedroom');
  const postCachePerf = await samplePerf(page, 'bedroom_after_cache_cycle');

  // ==================== SCREENSHOT 5: CHIBI IDLE & WALKING ====================
  console.log('[v3.6B Pilot] 3. Testing real chibi SE idle & walking + ground anchor...');
  await page.getByTestId('camera-mode-toggle').click(); // follow
  await page.getByTestId('camera-zoom-in').click();
  await page.getByTestId('camera-zoom-in').click();
  await page.waitForTimeout(260);

  const chibiBefore = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
  assert.deepEqual(chibiBefore.playerAnchor, [0.5, 0.875], 'Chibi anchor must remain (0.5, 0.875)');
  assert.match(chibiBefore.playerAnimState, /^idle_0[0-3]$/);
  await page.screenshot({ path: path.join(OUT_DIR, '05a_chibi_se_idle.png') });

  await page.keyboard.down('d');
  await page.waitForTimeout(260);
  const chibiWalking = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
  await page.screenshot({ path: path.join(OUT_DIR, '05b_chibi_se_walk.png') });
  await page.keyboard.up('d');
  await page.waitForTimeout(280);
  const chibiAfterStop = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
  assert.notDeepEqual(chibiAfterStop.playerCell, chibiBefore.playerCell, 'SE walk must move cell');
  assert.match(chibiAfterStop.playerAnimState, /^idle_0[0-3]$/, 'Stopping must restore idle_00..03');

  // Reset camera back to auto/overview
  await page.getByTestId('camera-reset').click();
  await page.waitForTimeout(160);

  // ==================== SCREENSHOT 1, 3, 4: VN DAYTIME, EXPRESSIONS & MOBILE ====================
  console.log('[v3.6B Pilot] 4. Testing real VN daytime, expressions & mobile...');
  await openDevReplayScene(page, 'big_a.daily.01');
  for (let i = 0; i < 6; i++) {
    const isHsiaboActive = await page
      .locator('[data-testid="vn-portrait-hsiabo"].active-speaker')
      .isVisible()
      .catch(() => false);
    if (isHsiaboActive) break;
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(150);
  }
  await page.getByTestId('vn-portrait-hsiabo').waitFor({ state: 'visible' });
  await page.waitForTimeout(350);

  const vnDaytime = await measureVnStage(page, 'hsiabo');
  assert.equal(vnDaytime.bgApproved, 'true');
  assert.equal(vnDaytime.bgNaturalWidth, 1920);
  assert.equal(vnDaytime.approved, 'true');
  assert.equal(vnDaytime.tier, 'desktop');
  assert.equal(vnDaytime.naturalWidth, 832);
  assert.equal(vnDaytime.naturalHeight, 1248);
  assert.ok(vnDaytime.toneClass.includes('vn-tone-light'), 'Daytime VN should use vn-tone-light');
  // Missing-asset fallback check on Big A in same scene
  const bigAFallback = vnDaytime.otherPortraits.find((p) => p.testId === 'vn-portrait-big_a');
  assert.equal(bigAFallback?.approved, 'false', 'Unimported Big A must fall back cleanly to greybox SVG');

  await page.screenshot({ path: path.join(OUT_DIR, '01_vn_daytime_desktop.png') });
  await page.screenshot({ path: path.join(OUT_DIR, '03a_vn_hsiabo_neutral.png') });

  // Mobile portrait VN (390x844) -> must pick 512x768 portrait & 1280x720 BG
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(320);
  const vnMobile = await measureVnStage(page, 'hsiabo');
  const vnMobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(vnMobileOverflow, false, 'Mobile portrait VN must not overflow');
  assert.equal(vnMobile.tier, 'mobile');
  assert.equal(vnMobile.naturalWidth, 512);
  assert.equal(vnMobile.naturalHeight, 768);
  assert.equal(vnMobile.bgTier, 'mobile');
  assert.equal(vnMobile.bgNaturalWidth, 1280);
  await page.screenshot({ path: path.join(OUT_DIR, '04_vn_mobile_portrait_390x844.png') });

  // Restore desktop for expression comparisons (smile & embarrassed) on exact same stage
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(260);
  await page.evaluate(() => {
    const img = document.querySelector('[data-testid="vn-portrait-hsiabo"] img');
    if (img) img.setAttribute('src', './assets/runtime/characters/hsiabo/vn/smile.desktop.webp');
  });
  await page.waitForTimeout(260);
  const vnSmileStage = await measureVnStage(page, 'hsiabo');
  assert.deepEqual(vnSmileStage.rect, vnDaytime.rect, 'VN smile must have 0px drift vs neutral');
  await page.screenshot({ path: path.join(OUT_DIR, '03b_vn_hsiabo_smile.png') });

  await page.evaluate(() => {
    const img = document.querySelector('[data-testid="vn-portrait-hsiabo"] img');
    if (img) img.setAttribute('src', './assets/runtime/characters/hsiabo/vn/embarrassed.desktop.webp');
  });
  await page.waitForTimeout(260);
  const vnEmbarrassedStage = await measureVnStage(page, 'hsiabo');
  assert.deepEqual(vnEmbarrassedStage.rect, vnDaytime.rect, 'VN embarrassed must have 0px drift vs neutral');
  await page.screenshot({ path: path.join(OUT_DIR, '03c_vn_hsiabo_embarrassed.png') });

  await page.getByRole('button', { name: /退出/ }).click();
  await page.waitForTimeout(180);

  // Also test natural smile expression transition in real scene jj.mun.07 (neutral -> smile)
  await openDevReplayScene(page, 'jj.mun.07');
  for (let i = 0; i < 20; i++) {
    const smileKey = await page.evaluate(() =>
      document.querySelector('[data-testid="vn-portrait-hsiabo"] img')?.getAttribute('data-logical-key')
    );
    if (smileKey === 'characters/hsiabo/vn/smile.png') break;
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(150);
  }
  const vnNaturalSmile = await measureVnStage(page, 'hsiabo');
  assert.equal(vnNaturalSmile.logicalKey, 'characters/hsiabo/vn/smile.png');
  assert.equal(vnNaturalSmile.approved, 'true');
  await page.getByRole('button', { name: /退出/ }).click();
  await page.waitForTimeout(180);

  // ==================== SCREENSHOT 2: VN NIGHTTIME PRESENTATION ====================
  console.log('[v3.6B Pilot] 5. Testing real VN nighttime presentation...');
  // Switch presentation theme to dark so night tone renders with real bedroom_night.webp
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('theme-mode-select').selectOption('dark');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(160);

  await openDevReplayScene(page, 'common.09');
  for (let i = 0; i < 10; i++) {
    const isHsiaboActive = await page
      .locator('[data-testid="vn-portrait-hsiabo"].active-speaker')
      .isVisible()
      .catch(() => false);
    if (isHsiaboActive) break;
    await page.getByTestId('vn-advance-btn').click();
    await page.waitForTimeout(150);
  }
  await page.waitForTimeout(320);
  const vnNighttime = await measureVnStage(page, 'hsiabo');
  assert.equal(vnNighttime.bgLogicalKey, 'backgrounds/vn/bedroom_night.webp');
  assert.equal(vnNighttime.bgApproved, 'true');
  assert.equal(vnNighttime.bgNaturalWidth, 1920);
  assert.equal(vnNighttime.approved, 'true');
  assert.ok(vnNighttime.toneClass.includes('vn-tone-dark'), `Night VN should use vn-tone-dark, got ${vnNighttime.toneClass}`);
  await page.screenshot({ path: path.join(OUT_DIR, '02_vn_nighttime_desktop.png') });
  await page.getByRole('button', { name: /退出/ }).click();
  await page.waitForTimeout(180);

  // Restore follow_time theme mode
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('theme-mode-select').selectOption('follow_time');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(160);

  // ==================== SCREENSHOT 7: QVB RIZZ & TIMING VALIDATION ====================
  console.log('[v3.6B Pilot] 6. Testing QVB Rizz real art, turn_04 progression & engine cue timing...');
  await travelTo('classroom');
  await page.keyboard.down('w');
  for (let s = 0; s < 25; s++) {
    const row = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__?.playerCell?.[1] ?? 10);
    if (row <= 3) break;
    await page.waitForTimeout(140);
  }
  await page.keyboard.up('w');
  await page.waitForTimeout(180);
  await page.getByTestId('context-interact-btn').click();
  await page.getByRole('button', { name: /Rizz/ }).click();
  await page.getByTestId('rizz-minigame').waitFor({ state: 'visible' });
  await page.waitForTimeout(260);

  const rizzInitial = await page.evaluate(() => {
    const stage = document.querySelector('.mg-rizz-stage');
    const imgs = Array.from(stage?.querySelectorAll('img') ?? []);
    return {
      phase: stage?.getAttribute('data-rizz-phase'),
      frame: stage?.getAttribute('data-rizz-frame'),
      images: imgs.map((im) => ({
        key: im.getAttribute('data-logical-key'),
        approved: im.getAttribute('data-asset-approved'),
        tier: im.getAttribute('data-asset-tier'),
        w: im.naturalWidth,
        h: im.naturalHeight
      }))
    };
  });
  assert.equal(rizzInitial.images[0]?.key, 'backgrounds/pov/classroom_forward.webp');
  assert.equal(rizzInitial.images[0]?.approved, 'true');
  assert.equal(rizzInitial.images[1]?.key, 'characters/qvb/rizz/turn_00.png');
  assert.equal(rizzInitial.images[1]?.approved, 'true');
  assert.equal(rizzInitial.images[1]?.w, 512);
  await page.screenshot({ path: path.join(OUT_DIR, '07a_rizz_qvb_idle.png') });

  // Preload turn_01..05 and classroom_target so frame transitions show immediately without decode jitter
  await page.evaluate(async () => {
    const urls = [
      './assets/runtime/backgrounds/pov/classroom_target.desktop.webp',
      './assets/runtime/characters/qvb/rizz/turn_01.desktop.webp',
      './assets/runtime/characters/qvb/rizz/turn_02.desktop.webp',
      './assets/runtime/characters/qvb/rizz/turn_03.desktop.webp',
      './assets/runtime/characters/qvb/rizz/turn_04.desktop.webp',
      './assets/runtime/characters/qvb/rizz/turn_05.desktop.webp'
    ];
    await Promise.all(
      urls.map(
        (u) =>
          new Promise((resolve) => {
            const im = new Image();
            im.onload = resolve;
            im.onerror = resolve;
            im.src = u;
          })
      )
    );
  });

  // Start round & observe real unpaused engine transitions for timing measurement
  await page.evaluate(() => {
    window.__rizzEvents = [];
    const stage = document.querySelector('.mg-rizz-stage');
    const record = () => {
      window.__rizzEvents.push({
        t: performance.now(),
        phase: stage?.getAttribute('data-rizz-phase'),
        frame: stage?.getAttribute('data-rizz-frame')
      });
    };
    const obs = new MutationObserver(record);
    obs.observe(stage, { attributes: true, attributeFilter: ['data-rizz-phase', 'data-rizz-frame'] });
    window.__rizzObs = obs;
  });

  await page.getByTestId('rizz-start-btn').click();
  // Hold Space until we observe turning(3), turning(4), turned(5)
  await page.keyboard.down('Space');
  const timingResult = await page.waitForFunction(
    () => {
      const evs = window.__rizzEvents || [];
      const has3 = evs.some((e) => e.phase === 'turning' && e.frame === '3');
      const has4 = evs.some((e) => e.phase === 'turning' && e.frame === '4');
      const has5 = evs.some((e) => e.phase === 'turned' && e.frame === '5');
      return has3 && has4 && has5 ? evs : null;
    },
    { timeout: 15000 }
  );
  await page.keyboard.up('Space');
  const events = await timingResult.jsonValue();
  await page.evaluate(() => window.__rizzObs?.disconnect());

  // Compute first real turning cycle timing
  const t3 = events.find((e) => e.phase === 'turning' && e.frame === '3');
  const t4 = events.find((e) => e.phase === 'turning' && e.frame === '4' && e.t >= t3.t);
  const t5 = events.find((e) => e.phase === 'turned' && e.frame === '5' && e.t >= t4.t);
  const rizzTimingMeasured = {
    sourceFpsArtistAuthorized: null,
    engineTurningDurationConfigMs: 420,
    measuredTurn3StartMs: Math.round(t3.t),
    measuredTurn4StartMs: Math.round(t4.t),
    measuredTurned5StartMs: Math.round(t5.t),
    measuredTurn3SubDurationMs: Math.round(t4.t - t3.t),
    measuredTurn4SubDurationMs: Math.round(t5.t - t4.t),
    measuredTotalTurningCueMs: Math.round(t5.t - t3.t)
  };
  assert.ok(rizzTimingMeasured.measuredTurn3SubDurationMs > 120, 'turn_03 must stay visible for ~half of turning window');
  assert.ok(rizzTimingMeasured.measuredTurn4SubDurationMs > 120, 'turn_04 must stay visible for ~half of turning window');
  assert.ok(
    rizzTimingMeasured.measuredTotalTurningCueMs >= 380 && rizzTimingMeasured.measuredTotalTurningCueMs <= 540,
    `Total turning cue duration must preserve ~420ms engine timing, got ${rizzTimingMeasured.measuredTotalTurningCueMs}ms`
  );

  // Now capture visual screenshots of turn_03, turn_04, and turn_05 using a synchronous browser-side pause on target frame
  await page.keyboard.press('Escape');
  await page.getByTestId('context-interact-btn').click();
  await page.getByRole('button', { name: /Rizz/ }).click();
  await page.getByTestId('rizz-minigame').waitFor({ state: 'visible' });
  await page.getByTestId('rizz-start-btn').click();

  const captureRizzFrame = async (targetFrame, shotName, holdSpace = true) => {
    await page.evaluate((tf) => {
      window.__rizzTargetDone = new Promise((resolve) => {
        const stage = document.querySelector('.mg-rizz-stage');
        const check = () => {
          if (stage?.getAttribute('data-rizz-frame') === String(tf)) {
            const btns = Array.from(document.querySelectorAll('button'));
            const pauseBtn = btns.find((b) => b.textContent?.includes('暫停'));
            pauseBtn?.click();
            obs.disconnect();
            resolve(true);
            return true;
          }
          return false;
        };
        const obs = new MutationObserver(() => check());
        if (!check()) {
          obs.observe(stage, { attributes: true, attributeFilter: ['data-rizz-frame'] });
        }
      });
    }, targetFrame);
    if (holdSpace) {
      await page.keyboard.down('Space');
    }
    await page.evaluate(() => window.__rizzTargetDone);
    if (holdSpace) {
      await page.keyboard.up('Space');
    }
    await page.waitForTimeout(180);
    const frameAttr = await page.evaluate(() => document.querySelector('.mg-rizz-stage')?.getAttribute('data-rizz-frame'));
    assert.equal(frameAttr, String(targetFrame), `Captured Rizz screenshot must be on frame ${targetFrame}`);
    await page.screenshot({ path: path.join(OUT_DIR, shotName) });
    const resumeBtn = page.getByRole('button', { name: '繼續' });
    if (await resumeBtn.isVisible().catch(() => false)) {
      await resumeBtn.click();
    }
  };

  await captureRizzFrame(3, '07b_rizz_qvb_turning_03.png', true);
  await captureRizzFrame(4, '07c_rizz_qvb_turning_04.png', true);
  await captureRizzFrame(5, '07d_rizz_qvb_turned_05.png', true);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(180);

  // ==================== SCREENSHOT 8: GREYBOX FALLBACK ====================
  console.log('[v3.6B Pilot] 7. Testing preferGreybox toggle revert...');
  await travelTo('bedroom');
  await page.getByTestId('rail-btn-menu').click();
  await page.getByRole('button', { name: '遊戲設定' }).click();
  await page.getByTestId('toggle-prefer-greybox').check();
  await page.keyboard.press('Escape');
  await page.waitForTimeout(420);
  const worldAfterGreyboxRevert = await page.evaluate(() => ({
    worldDebug: window.__HSIABO_WORLD_DEBUG__,
    assetTelemetry: window.__HSIABO_ASSET_TELEMETRY__?.()
  }));
  assert.ok(
    (worldAfterGreyboxRevert.worldDebug?.evictions ?? 0) > 0,
    'preferGreybox toggle must evict WebP textures and restore greybox SVGs'
  );
  await page.screenshot({ path: path.join(OUT_DIR, '08_greybox_fallback_desktop.png') });

  // Also verify VN UI resolves greybox SVG (approved='false') when preferGreybox is ON
  await openDevReplayScene(page, 'big_a.daily.01');
  const vnGreyboxCheck = await measureVnStage(page, 'hsiabo');
  assert.equal(vnGreyboxCheck.bgApproved, 'false', 'preferGreybox ON must revert VN background to greybox SVG');
  assert.equal(vnGreyboxCheck.approved, 'false', 'preferGreybox ON must revert VN portrait to greybox SVG');
  assert.ok(vnGreyboxCheck.bgSrc?.includes('/assets/greybox/'), 'VN background src must point to greybox SVG');
  await page.getByRole('button', { name: /退出/ }).click();
  await page.waitForTimeout(160);

  assert.deepEqual(failedResponses, [], `HTTP >= 400 responses: ${failedResponses.join('; ')}`);
  assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
  assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
  assert.deepEqual(externalRequests, [], `External requests: ${externalRequests.join('; ')}`);
  assert.deepEqual(
    worldAfterGreyboxRevert.assetTelemetry?.missingDiagnostics ?? [],
    [],
    'Pilot run must have zero missing-asset load diagnostics'
  );

  const summary = {
    milestone: 'v3.6B — Real Production Art Pilot (24 Files)',
    timestamp: new Date().toISOString(),
    baseUrl,
    mobileOverflow,
    vnMobileOverflow,
    perfSamples,
    postCachePerf,
    browserChecks: {
      chibiBefore,
      chibiWalking,
      chibiAfterStop,
      vnDaytime,
      vnSmileStage,
      vnEmbarrassedStage,
      vnNaturalSmile,
      vnMobile,
      vnNighttime,
      rizzInitial,
      rizzTimingMeasured,
      worldAfterGreyboxRevert,
      vnGreyboxCheck
    },
    runtimeHealth: {
      consoleErrorCount: consoleErrors.length,
      pageErrorCount: pageErrors.length,
      failedHttpCount: failedResponses.length,
      externalRequestCount: externalRequests.length
    }
  };

  fs.writeFileSync(path.join(OUT_DIR, 'perf-v36b-pilot.json'), JSON.stringify(summary, null, 2));
  await context.close();
  await browser.close();
  server.close();
  console.log('[v3.6B Pilot] ALL REAL-ART PILOT CHECKS & SCREENSHOTS PASSED!');
}

run().catch((err) => {
  console.error('[v3.6B Pilot] FAILED:', err);
  process.exit(1);
});
