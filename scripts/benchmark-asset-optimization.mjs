#!/usr/bin/env node
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateSyntheticPilotFixtures, writeRgbaPng } from './generate-pilot-fixtures.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function measureVariant(srcPath, workDir, name, args, targetW, targetH) {
  const outWebp = path.join(workDir, `${name}.webp`);
  const decodedRaw = path.join(workDir, `${name}.decoded.rgba`);
  const refRaw = path.join(workDir, `${name}.ref.rgba`);
  const decodedPng = path.join(workDir, `${name}.decoded.png`);
  let refPng = srcPath;

  execFileSync('cwebp', [...args, '-quiet', srcPath, '-o', outWebp], { stdio: 'pipe' });
  const compressedBytes = fs.statSync(outWebp).size;
  const decodedBytes = targetW * targetH * 4;

  execFileSync('dwebp', ['-quiet', outWebp, '-o', decodedPng], { stdio: 'pipe' });

  if (args.includes('-resize')) {
    refPng = path.join(workDir, `${name}.ref.png`);
    execFileSync(
      'ffmpeg',
      ['-v', 'error', '-y', '-i', srcPath, '-vf', `scale=${targetW}:${targetH}:flags=lanczos`, refPng],
      { stdio: 'pipe' }
    );
  }

  const ff = spawnSync(
    'ffmpeg',
    ['-i', decodedPng, '-i', refPng, '-lavfi', '[0:v][1:v]psnr;[0:v][1:v]ssim', '-f', 'null', '-'],
    { encoding: 'utf8' }
  );
  const metricsLog = ff.stderr || '';
  const psnrMatch = metricsLog.match(/average:([0-9.inf]+)/i);
  const ssimMatch = metricsLog.match(/All:([0-9.]+)/i);

  // Measure alpha max absolute diff directly from RGBA buffers
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', decodedPng, '-f', 'rawvideo', '-pix_fmt', 'rgba', decodedRaw], { stdio: 'pipe' });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', refPng, '-f', 'rawvideo', '-pix_fmt', 'rgba', refRaw], { stdio: 'pipe' });
  const decBuf = fs.readFileSync(decodedRaw);
  const refBuf = fs.readFileSync(refRaw);
  let maxAlphaDiff = 0;
  let alphaSumAbsDiff = 0;
  const pxCount = Math.min(decBuf.length, refBuf.length) / 4;
  for (let i = 0; i < pxCount; i += 1) {
    const diff = Math.abs(decBuf[i * 4 + 3] - refBuf[i * 4 + 3]);
    if (diff > maxAlphaDiff) maxAlphaDiff = diff;
    alphaSumAbsDiff += diff;
  }

  const srcBytes = fs.statSync(srcPath).size;
  return {
    variant: name,
    dimensions: `${targetW}x${targetH}`,
    sourceBytes: srcBytes,
    compressedBytes,
    savingsPct: Number(((1 - compressedBytes / srcBytes) * 100).toFixed(2)),
    decodedRgbaBytes: decodedBytes,
    decodedRgbaMb: Number((decodedBytes / (1024 * 1024)).toFixed(3)),
    psnrDb: psnrMatch ? (psnrMatch[1] === 'inf' ? 'inf' : Number(psnrMatch[1])) : null,
    ssim: ssimMatch ? Number(ssimMatch[1]) : null,
    alphaMaxDiff: maxAlphaDiff,
    alphaMeanDiff: Number((alphaSumAbsDiff / Math.max(1, pxCount)).toFixed(4))
  };
}

function buildHorizontalStripPng(framePaths, outPng, frameSize = 256) {
  const totalW = framePaths.length * frameSize;
  const totalH = frameSize;
  const sheetBuf = Buffer.alloc(totalW * totalH * 4);
  framePaths.forEach((fp, idx) => {
    const raw = execFileSync(
      'ffmpeg',
      ['-v', 'error', '-i', fp, '-f', 'rawvideo', '-pix_fmt', 'rgba', 'pipe:1'],
      { maxBuffer: frameSize * frameSize * 4 + 4096 }
    );
    for (let y = 0; y < frameSize; y += 1) {
      const srcRow = y * frameSize * 4;
      const dstRow = (y * totalW + idx * frameSize) * 4;
      raw.copy(sheetBuf, dstRow, srcRow, srcRow + frameSize * 4);
    }
  });
  writeRgbaPng(outPng, totalW, totalH, sheetBuf);
}

async function main() {
  const fixtureDir = path.join(ROOT_DIR, '.private-staging/benchmark-masters');
  const workDir = path.join(ROOT_DIR, '.private-staging/benchmark-work');
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(workDir, { recursive: true });

  generateSyntheticPilotFixtures({ outDir: '.private-staging/benchmark-masters', includeRizzSample: true });

  const vnSrc = path.join(fixtureDir, 'characters/hsiabo/vn/neutral.png');
  const bgSrc = path.join(fixtureDir, 'backgrounds/vn/classroom_morning.png');
  const chibiSrc = path.join(fixtureDir, 'characters/hsiabo/chibi/se/idle_00.png');
  const rizzSrc = path.join(fixtureDir, 'characters/qvb/rizz/turn_00.png');

  const portraitComparisons = [
    measureVariant(vnSrc, workDir, 'vn_1664x2496_lossless_webp', ['-lossless', '-exact', '-z', '6', '-m', '6'], 1664, 2496),
    measureVariant(vnSrc, workDir, 'vn_1024x1536_q90_a100', ['-q', '90', '-alpha_q', '100', '-sharp_yuv', '-m', '6', '-resize', '1024', '1536'], 1024, 1536),
    measureVariant(vnSrc, workDir, 'vn_832x1248_lossless_webp', ['-lossless', '-exact', '-z', '6', '-m', '6', '-resize', '832', '1248'], 832, 1248),
    measureVariant(vnSrc, workDir, 'vn_832x1248_q90_a100_recommended_desktop', ['-q', '90', '-alpha_q', '100', '-sharp_yuv', '-m', '6', '-resize', '832', '1248'], 832, 1248),
    measureVariant(vnSrc, workDir, 'vn_832x1248_q80_a90', ['-q', '80', '-alpha_q', '90', '-sharp_yuv', '-m', '6', '-resize', '832', '1248'], 832, 1248),
    measureVariant(vnSrc, workDir, 'vn_512x768_q88_a100_recommended_mobile', ['-q', '88', '-alpha_q', '100', '-sharp_yuv', '-m', '6', '-resize', '512', '768'], 512, 768)
  ];

  const backgroundComparisons = [
    measureVariant(bgSrc, workDir, 'bg_1920x1080_q92', ['-q', '92', '-sharp_yuv', '-m', '6'], 1920, 1080),
    measureVariant(bgSrc, workDir, 'bg_1920x1080_q85_recommended_desktop', ['-q', '85', '-sharp_yuv', '-m', '6'], 1920, 1080),
    measureVariant(bgSrc, workDir, 'bg_1920x1080_q72', ['-q', '72', '-sharp_yuv', '-m', '6'], 1920, 1080),
    measureVariant(bgSrc, workDir, 'bg_1280x720_q82_recommended_mobile', ['-q', '82', '-sharp_yuv', '-m', '6', '-resize', '1280', '720'], 1280, 720)
  ];

  const chibiComparisons = [
    measureVariant(chibiSrc, workDir, 'chibi_256x256_lossless_recommended', ['-lossless', '-exact', '-z', '6', '-m', '6'], 256, 256),
    measureVariant(chibiSrc, workDir, 'chibi_256x256_q90_a100', ['-q', '90', '-alpha_q', '100', '-sharp_yuv', '-m', '6'], 256, 256),
    measureVariant(chibiSrc, workDir, 'chibi_128x128_lossless', ['-lossless', '-exact', '-z', '6', '-m', '6', '-resize', '128', '128'], 128, 128)
  ];

  // Atlas strip comparison for Hsiabo SE (4 idle + 6 walk = 10 frames)
  const idlePaths = [0, 1, 2, 3].map((i) => path.join(fixtureDir, `characters/hsiabo/chibi/se/idle_0${i}.png`));
  const walkPaths = [0, 1, 2, 3, 4, 5].map((i) => path.join(fixtureDir, `characters/hsiabo/chibi/se/walk_0${i}.png`));
  const perFrameWebpBytes = [...idlePaths, ...walkPaths].reduce((sum, fp, idx) => {
    const out = path.join(workDir, `frame_${idx}.webp`);
    execFileSync('cwebp', ['-lossless', '-z', '6', '-m', '6', '-quiet', fp, '-o', out], { stdio: 'pipe' });
    return sum + fs.statSync(out).size;
  }, 0);
  const idleStripPng = path.join(workDir, 'idle_strip.png');
  const walkStripPng = path.join(workDir, 'walk_strip.png');
  buildHorizontalStripPng(idlePaths, idleStripPng, 256);
  buildHorizontalStripPng(walkPaths, walkStripPng, 256);
  const idleStripWebp = path.join(workDir, 'idle_strip.webp');
  const walkStripWebp = path.join(workDir, 'walk_strip.webp');
  execFileSync('cwebp', ['-lossless', '-z', '6', '-m', '6', '-quiet', idleStripPng, '-o', idleStripWebp], { stdio: 'pipe' });
  execFileSync('cwebp', ['-lossless', '-z', '6', '-m', '6', '-quiet', walkStripPng, '-o', walkStripWebp], { stdio: 'pipe' });
  const atlasWebpBytes = fs.statSync(idleStripWebp).size + fs.statSync(walkStripWebp).size;

  const rizzComparisons = [
    measureVariant(rizzSrc, workDir, 'rizz_1024x1024_lossless', ['-lossless', '-exact', '-z', '6', '-m', '6'], 1024, 1024),
    measureVariant(rizzSrc, workDir, 'rizz_512x512_q90_a100_recommended', ['-q', '90', '-alpha_q', '100', '-sharp_yuv', '-m', '6', '-resize', '512', '512'], 512, 512)
  ];

  const report = {
    schemaVersion: 1,
    milestone: 'v3.6A',
    generatedAtIso: new Date().toISOString(),
    sourceNote: 'Measured via cwebp 1.6.0, dwebp, and ffmpeg 9.0.2 PSNR/SSIM + raw RGBA alpha diff on deterministic high-res synthetic source masters.',
    portraitComparisons,
    backgroundComparisons,
    chibiComparisons,
    chibiAtlasEvaluation: {
      sequenceFrameCount: 10,
      individualLosslessWebpTotalBytes: perFrameWebpBytes,
      stripAtlasLosslessWebpTotalBytes: atlasWebpBytes,
      atlasTransferSavingsPct: Number(((1 - atlasWebpBytes / perFrameWebpBytes) * 100).toFixed(2)),
      individualDecodedRgbaBytes: 10 * 256 * 256 * 4,
      stripAtlasDecodedRgbaBytes: (1024 * 256 + 1536 * 256) * 4,
      note: 'Same total decoded GPU texel area (2.50 MiB); strip atlas reduces HTTP requests from 10 to 2 (or 1 per character).'
    },
    rizzComparisons
  };

  const outReportPath = path.join(ROOT_DIR, 'reports/v36a-optimization-benchmark.json');
  fs.mkdirSync(path.dirname(outReportPath), { recursive: true });
  fs.writeFileSync(outReportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(`[benchmark:assets] Saved ${path.relative(ROOT_DIR, outReportPath)}`);
}

main().catch((err) => {
  console.error('[benchmark:assets] ERROR:', err);
  process.exit(1);
});
