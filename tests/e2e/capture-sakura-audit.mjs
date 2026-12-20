import { travelFromMap } from './travel-from-map.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const BASE_URL = process.env.PREVIEW_URL || 'http://127.0.0.1:4173';
const OUT_DIR = path.resolve(
  process.cwd(),
  process.env.AUDIT_OUT_DIR || 'tests/e2e/screenshots-v33-baseline'
);
const PERF_FILE = path.join(OUT_DIR, process.env.AUDIT_PERF_NAME || 'perf-baseline.json');

fs.mkdirSync(OUT_DIR, { recursive: true });

const VIEWPORTS = [
  { width: 360, height: 740, label: '360x740' },
  { width: 390, height: 844, label: '390x844' },
  { width: 844, height: 390, label: '844x390' },
  { width: 1024, height: 768, label: '1024x768' },
  { width: 1280, height: 720, label: '1280x720' },
  { width: 1440, height: 900, label: '1440x900' },
  { width: 1920, height: 1080, label: '1920x1080' }
];

async function advanceVnToEnd(page, maxSteps = 40) {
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
    await page.waitForTimeout(60);
  }
}

async function samplePerf(page, label) {
  return page.evaluate(async (tag) => {
    const nav = performance.getEntriesByType('navigation')[0];
    const frames = [];
    await new Promise((resolve) => {
      let last = performance.now();
      let count = 0;
      const tick = (now) => {
        if (count > 0) frames.push(now - last);
        last = now;
        count += 1;
        if (count <= 60) {
          requestAnimationFrame(tick);
        } else {
          resolve();
        }
      };
      requestAnimationFrame(tick);
    });
    const sorted = [...frames].sort((a, b) => a - b);
    const avg = frames.reduce((s, v) => s + v, 0) / Math.max(1, frames.length);
    const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0;
    const mem = performance.memory
      ? {
          usedJSHeapSizeMB: Number((performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(2)),
          totalJSHeapSizeMB: Number((performance.memory.totalJSHeapSize / (1024 * 1024)).toFixed(2))
        }
      : null;
    const dbg = window.__HSIABO_WORLD_DEBUG__ || null;
    return {
      tag,
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      loadEventEndMs: nav ? Math.round(nav.loadEventEnd) : null,
      frameCount: frames.length,
      avgFrameMs: Number(avg.toFixed(2)),
      p95FrameMs: Number(p95.toFixed(2)),
      fpsEstimate: avg > 0 ? Number((1000 / avg).toFixed(1)) : null,
      memory: mem,
      textureCount: dbg?.textureCount ?? null,
      worldDebug: dbg
    };
  }, label);
}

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
    if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
  });
  page.on('request', (req) => {
    const u = req.url();
    if (!u.startsWith('http://127.0.0.1') && !u.startsWith('data:') && !u.startsWith('blob:')) {
      externalRequests.push(u);
    }
  });

  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.getByTestId('landing-play-btn').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(OUT_DIR, 'landing_1280x720.png') });

  await page.getByTestId('landing-play-btn').click();
  await page.getByTestId('menu-open-newgame-flow-btn').waitFor({ state: 'visible' });
  await page.screenshot({ path: path.join(OUT_DIR, 'main_menu_1280x720.png') });

  await page.getByTestId('menu-open-newgame-flow-btn').click();
  await page.getByTestId('difficulty-card-normal').click();
  await page.getByTestId('newgame-step1-next').click();
  await page.getByTestId('newgame-step2-next').click();
  await page.getByTestId('menu-new-game-btn').click();

  await page.getByTestId('vn-overlay').waitFor({ state: 'visible' });
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT_DIR, 'vn_1280x720.png') });
  await advanceVnToEnd(page);

  await page.getByTestId('phaser-world-host').waitFor({ state: 'visible' });
  await page.waitForFunction(() => Boolean(window.__HSIABO_WORLD_DEBUG__));
  await page.waitForTimeout(250);

  const overflowReport = [];
  const perfSamples = [];

  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(240);
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    overflowReport.push({ viewport: vp.label, horizontalOverflow: hasOverflow });
    await page.screenshot({ path: path.join(OUT_DIR, `bedroom_${vp.label}.png`) });
    if (vp.label === '1280x720' || vp.label === '390x844') {
      perfSamples.push(await samplePerf(page, `bedroom_${vp.label}`));
    }
  }

  // Mobile Phone OS check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(180);
  await page.getByTestId('rail-btn-phone').click();
  await page.getByTestId('phone-os').waitFor({ state: 'visible' });
  await page.waitForTimeout(180);
  await page.screenshot({ path: path.join(OUT_DIR, 'phone_390x844.png') });
  await page.keyboard.press('Escape');

  // Desktop Modals + Classroom
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(180);

  for (const modalId of ['calendar', 'phone', 'social', 'items', 'menu', 'map']) {
    await page.getByTestId(`rail-btn-${modalId}`).click();
    await page.getByTestId(`modal-panel-${modalId}`).waitFor({ state: 'visible' });
    await page.waitForTimeout(220);
    await page.screenshot({ path: path.join(OUT_DIR, `${modalId}_1280x720.png`) });
  }

  await travelFromMap(page, 'campus', 'classroom');
  await advanceVnToEnd(page);
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(OUT_DIR, 'classroom_1280x720.png') });
  perfSamples.push(await samplePerf(page, 'classroom_1280x720'));

  const report = {
    capturedAtIso: new Date().toISOString(),
    baseUrl: BASE_URL,
    overflowReport,
    perfSamples,
    consoleErrors,
    pageErrors,
    failedResponses,
    externalRequests
  };
  fs.writeFileSync(PERF_FILE, JSON.stringify(report, null, 2));
  console.log('[Audit] Saved screenshots to:', OUT_DIR);
  console.log('[Audit] Perf & overflow summary:', JSON.stringify(report, null, 2));

  await browser.close();
}

run().catch((err) => {
  console.error('[Audit] FAILED:', err);
  process.exit(1);
});
