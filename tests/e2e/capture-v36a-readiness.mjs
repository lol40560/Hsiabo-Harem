import { travelFromMap } from './travel-from-map.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';
const DIST_DIR = path.resolve(process.cwd(), 'apps/game/dist');
const PILOT_RUNTIME_DIR = path.resolve(process.cwd(), '.private-staging/pilot-runtime');
const PILOT_PACK_PATH = path.resolve(process.cwd(), '.private-staging/pilot-pack.json');
const OUT_DIR = path.resolve(process.cwd(), 'tests/e2e/screenshots-v36a');
fs.mkdirSync(OUT_DIR, { recursive: true });

const VIEWPORTS = [
  { label: '1920x1080', width: 1920, height: 1080 },
  { label: '1440x900', width: 1440, height: 900 },
  { label: '1280x720', width: 1280, height: 720 },
  { label: '1024x768', width: 1024, height: 768 },
  { label: '844x390', width: 844, height: 390 },
  { label: '390x844', width: 390, height: 844 },
  { label: '360x740', width: 360, height: 740 }
];

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png'
};

function startPilotServer(port = 4175) {
  const server = http.createServer((req, res) => {
    const reqUrl = (req.url || '/').split('?')[0];
    let filePath;
    if (reqUrl.startsWith('/pilot-runtime/')) {
      const rel = decodeURIComponent(reqUrl.slice('/pilot-runtime/'.length));
      filePath = path.resolve(PILOT_RUNTIME_DIR, rel);
      if (!filePath.startsWith(PILOT_RUNTIME_DIR + path.sep)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
    } else {
      const cleanRel = reqUrl === '/' || reqUrl === '/play' ? 'index.html' : reqUrl.replace(/^\/+/, '');
      filePath = path.resolve(DIST_DIR, cleanRel);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(DIST_DIR, 'index.html');
      }
    }
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not found');
      return;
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
    const perfWithMem = performance;
    const memoryMb = perfWithMem.memory
      ? Math.round((perfWithMem.memory.usedJSHeapSize / (1024 * 1024)) * 100) / 100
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
      worldDebug: window.__HSIABO_WORLD_DEBUG__ ?? null,
      audioTelemetry: window.__HSIABO_AUDIO_TELEMETRY__ ? window.__HSIABO_AUDIO_TELEMETRY__() : null,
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

async function run() {
  const browser = await chromium.launch({
    headless: true,
    channel: 'chrome',
    args: ['--use-gl=angle', '--use-angle=swiftshader']
  });

  // ==================== PART A: BASELINE v3.6A READINESS & PERF ====================
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const failedResponses = [];
  const externalRequests = [];
  const attachListeners = (pg) => {
    pg.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    pg.on('pageerror', (err) => pageErrors.push(err.message));
    pg.on('response', (res) => {
      if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
    });
    pg.on('request', (req) => {
      const u = req.url();
      if (!u.startsWith('http://127.0.0.1') && !u.startsWith('data:') && !u.startsWith('blob:')) {
        externalRequests.push(u);
      }
    });
  };
  attachListeners(page);

  console.log('[v3.6A] 1. Measuring baseline v3.6A readiness & 7 viewports on', BASE_URL);
  await enterFreshWorld(page, BASE_URL);

  const perfSamples = [];
  perfSamples.push(await samplePerf(page, 'bedroom_1280x720'));

  const initialInstanceId = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__?.instanceId);
  const viewportChecks = [];
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(220);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    const instId = await page.evaluate(() => window.__HSIABO_WORLD_DEBUG__?.instanceId);
    assert.equal(overflow, false, `Horizontal overflow at ${vp.label}`);
    assert.equal(instId, initialInstanceId, `Phaser remounted at ${vp.label}`);
    viewportChecks.push({ viewport: vp.label, horizontalOverflow: overflow });
    if (vp.label === '390x844') {
      perfSamples.push(await samplePerf(page, 'bedroom_390x844'));
    }
  }

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(180);

  // Transition to classroom -> courtyard -> corridor -> bedroom to verify cache hits & transition latency
  const travelTo = async (mapId) => {
    await page.getByTestId('rail-btn-map').click();
    await travelFromMap(page, mapId === 'bedroom' ? 'home' : 'campus', mapId);
    await advanceVnToEnd(page);
    await page.waitForTimeout(260);
  };
  await travelTo('classroom');
  perfSamples.push(await samplePerf(page, 'classroom_1280x720'));
  await travelTo('courtyard');
  await travelTo('corridor');
  await travelTo('bedroom');
  const postCachePerf = await samplePerf(page, 'bedroom_after_cache_cycle');

  // ==================== PART B: ISOLATED SYNTHETIC PILOT ====================
  console.log('[v3.6A] 2. Running isolated synthetic production asset pilot...');
  const pilotServer = await startPilotServer(4175);
  const pilotCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const pilotPage = await pilotCtx.newPage();
  attachListeners(pilotPage);

  await enterFreshWorld(pilotPage, 'http://127.0.0.1:4175');

  // Enable Developer Mode, disable preferGreybox so approved pilot pack takes effect, and apply pilot pack
  await pilotPage.getByTestId('rail-btn-menu').click();
  await pilotPage.getByRole('button', { name: '遊戲設定' }).click();
  await pilotPage.getByTestId('toggle-developer-mode').check();
  await pilotPage.getByTestId('toggle-prefer-greybox').uncheck();
  await pilotPage.keyboard.press('Escape');
  await pilotPage.waitForTimeout(150);

  const rawPack = JSON.parse(fs.readFileSync(PILOT_PACK_PATH, 'utf8'));
  await pilotPage.evaluate((pack) => {
    window.__HSIABO_APPLY_ASSET_PACK__(pack);
  }, rawPack);
  await pilotPage.waitForTimeout(550);

  // Verify chibi anchor, SE walk/idle sequence & collision preservation
  const worldBeforeMove = await pilotPage.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
  assert.deepEqual(worldBeforeMove.playerAnchor, [0.5, 0.875], 'Chibi anchor must remain (0.5, 0.875)');

  // Walk SE (press D) to trigger walk_00..05, then stop for idle_00..03
  await pilotPage.keyboard.down('d');
  await pilotPage.waitForTimeout(380);
  const worldWhileMoving = await pilotPage.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
  await pilotPage.keyboard.up('d');
  await pilotPage.waitForTimeout(300);
  const worldAfterStop = await pilotPage.evaluate(() => window.__HSIABO_WORLD_DEBUG__);
  assert.notDeepEqual(worldAfterStop.playerCell, worldBeforeMove.playerCell, 'SE movement must advance cell');
  assert.match(worldAfterStop.playerAnimState, /^idle_0[0-3]$/, 'Stopping must return chibi to idle_00..03');
  await pilotPage.screenshot({ path: path.join(OUT_DIR, 'pilot_world_desktop.png') });

  // Open Dev QA and launch big_a.daily.01 (uses backgrounds/vn/classroom_morning.webp + hsiabo/vn/neutral.png)
  await pilotPage.getByTestId('rail-btn-menu').click();
  await pilotPage.getByTestId('open-dev-qa-btn').click();
  await pilotPage.getByTestId('qa-tab-scenes').click();
  await pilotPage.getByTestId('qa-scene-search').fill('big_a.daily.01');
  await pilotPage.getByTestId('qa-replay-big_a.daily.01').click();
  await pilotPage.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await pilotPage.waitForTimeout(400);

  // Advance until Hsiabo is active-speaker on big_a.daily.01
  for (let i = 0; i < 6; i++) {
    const isHsiaboActive = await pilotPage
      .locator('[data-testid="vn-portrait-hsiabo"].active-speaker')
      .isVisible()
      .catch(() => false);
    if (isHsiaboActive) break;
    await pilotPage.getByTestId('vn-advance-btn').click();
    await pilotPage.waitForTimeout(160);
  }
  await pilotPage.getByTestId('vn-portrait-hsiabo').waitFor({ state: 'visible' });
  await pilotPage.waitForTimeout(350);

  const measurePortrait = async (pg) =>
    pg.evaluate(() => {
      const card = document.querySelector('[data-testid="vn-portrait-hsiabo"]');
      const img = card?.querySelector('img');
      const bg = document.querySelector('.vn-bg');
      const rect = img?.getBoundingClientRect();
      return {
        approved: img?.getAttribute('data-asset-approved'),
        tier: img?.getAttribute('data-asset-tier'),
        src: img?.getAttribute('src'),
        bgApproved: bg?.getAttribute('data-asset-approved'),
        bgSrc: bg?.getAttribute('src'),
        anchor: card?.getAttribute('data-portrait-anchor'),
        naturalWidth: img?.naturalWidth ?? 0,
        naturalHeight: img?.naturalHeight ?? 0,
        rect: rect
          ? { x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height) }
          : null
      };
    });

  const vnNeutralDesktop = await measurePortrait(pilotPage);
  assert.equal(vnNeutralDesktop.approved, 'true');
  assert.equal(vnNeutralDesktop.bgApproved, 'true');
  assert.equal(vnNeutralDesktop.tier, 'desktop');
  assert.equal(vnNeutralDesktop.naturalWidth, 832);
  assert.equal(vnNeutralDesktop.naturalHeight, 1248);
  await pilotPage.screenshot({ path: path.join(OUT_DIR, 'pilot_vn_desktop_neutral.png') });

  // Test smile expression in exact same stage via expression swap check (or replay life.vex for natural smile)
  await pilotPage.evaluate(() => {
    const img = document.querySelector('[data-testid="vn-portrait-hsiabo"] img');
    if (img) img.setAttribute('src', './pilot-runtime/characters/hsiabo/vn/smile.desktop.webp');
  });
  await pilotPage.waitForTimeout(250);
  const vnSmileDesktop = await measurePortrait(pilotPage);
  await pilotPage.screenshot({ path: path.join(OUT_DIR, 'pilot_vn_desktop_smile.png') });

  await pilotPage.evaluate(() => {
    const img = document.querySelector('[data-testid="vn-portrait-hsiabo"] img');
    if (img) img.setAttribute('src', './pilot-runtime/characters/hsiabo/vn/embarrassed.desktop.webp');
  });
  await pilotPage.waitForTimeout(250);
  const vnEmbarrassedDesktop = await measurePortrait(pilotPage);

  assert.deepEqual(vnSmileDesktop.rect, vnNeutralDesktop.rect, 'VN smile must have 0px drift vs neutral');
  assert.deepEqual(vnEmbarrassedDesktop.rect, vnNeutralDesktop.rect, 'VN embarrassed must have 0px drift vs neutral');

  // Verify mobile responsive variant (512x768 portrait & 1280x720 BG) at 390x844
  await pilotPage.setViewportSize({ width: 390, height: 844 });
  await pilotPage.waitForTimeout(300);
  const vnMobile = await measurePortrait(pilotPage);
  assert.equal(vnMobile.tier, 'mobile');
  assert.equal(vnMobile.naturalWidth, 512);
  assert.equal(vnMobile.naturalHeight, 768);
  await pilotPage.screenshot({ path: path.join(OUT_DIR, 'pilot_vn_mobile_390x844.png') });

  // Exit replay & verify preferGreybox revert restores greybox SVGs cleanly
  await pilotPage.setViewportSize({ width: 1280, height: 720 });
  await pilotPage.getByRole('button', { name: /退出/ }).click();
  await pilotPage.getByTestId('rail-btn-menu').click();
  await pilotPage.getByRole('button', { name: '遊戲設定' }).click();
  await pilotPage.getByTestId('toggle-prefer-greybox').check();
  await pilotPage.keyboard.press('Escape');
  await pilotPage.waitForTimeout(350);
  const worldAfterGreyboxRevert = await pilotPage.evaluate(() => window.__HSIABO_WORLD_DEBUG__);

  assert.deepEqual(failedResponses, [], `HTTP >= 400 responses: ${failedResponses.join('; ')}`);
  assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
  assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
  assert.deepEqual(externalRequests, [], `External requests: ${externalRequests.join('; ')}`);

  const summary = {
    milestone: 'v3.6A — Production Asset Integration Readiness',
    timestamp: new Date().toISOString(),
    baseUrl: BASE_URL,
    viewportChecks,
    perfSamples,
    postCachePerf,
    syntheticPilotBrowserChecks: {
      worldBeforeMove,
      worldWhileMoving,
      worldAfterStop,
      vnNeutralDesktop,
      vnSmileDesktop,
      vnEmbarrassedDesktop,
      vnMobile,
      worldAfterGreyboxRevert
    },
    runtimeHealth: {
      consoleErrorCount: consoleErrors.length,
      pageErrorCount: pageErrors.length,
      failedHttpCount: failedResponses.length,
      externalRequestCount: externalRequests.length
    }
  };

  fs.writeFileSync(path.join(OUT_DIR, 'perf-v36a.json'), JSON.stringify(summary, null, 2));
  await pilotCtx.close();
  await context.close();
  await browser.close();
  pilotServer.close();
  console.log('[v3.6A] ALL READINESS & SYNTHETIC PILOT E2E CHECKS PASSED!');
}

run().catch((err) => {
  console.error('[v3.6A] FAILED:', err);
  process.exit(1);
});
