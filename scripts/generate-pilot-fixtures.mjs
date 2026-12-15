#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function writeRgbaPng(filePath, width, height, rgba) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 6 });
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
  fs.writeFileSync(filePath, png);
}

function hashNoise(x, y, seed = 17) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) & 0xff;
}

function blendPixel(buf, width, height, x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= width || y >= height || a <= 0) return;
  const i = (y * width + x) * 4;
  if (a >= 255) {
    buf[i] = r;
    buf[i + 1] = g;
    buf[i + 2] = b;
    buf[i + 3] = 255;
    return;
  }
  const srcA = a / 255;
  const dstA = buf[i + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  buf[i] = Math.round((r * srcA + buf[i] * dstA * (1 - srcA)) / outA);
  buf[i + 1] = Math.round((g * srcA + buf[i + 1] * dstA * (1 - srcA)) / outA);
  buf[i + 2] = Math.round((b * srcA + buf[i + 2] * dstA * (1 - srcA)) / outA);
  buf[i + 3] = Math.round(outA * 255);
}

function drawClassroomBackground(width = 1920, height = 1080) {
  const buf = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const ny = y / height;
    for (let x = 0; x < width; x += 1) {
      const nx = x / width;
      const grain = ((hashNoise(x, y, 1) % 13) - 6);
      let r = 245 - Math.round(ny * 40);
      let g = 232 - Math.round(ny * 46);
      let b = 214 - Math.round(ny * 36);

      // Left sunlit window panes
      if (nx > 0.06 && nx < 0.34 && ny > 0.10 && ny < 0.58) {
        const isMullion =
          Math.abs(nx - 0.20) < 0.006 || Math.abs(ny - 0.34) < 0.008;
        if (isMullion) {
          r = 95; g = 82; b = 78;
        } else {
          r = 215 + Math.round((1 - ny) * 35);
          g = 232 + Math.round((1 - ny) * 18);
          b = 250;
          // Sakura blossom outside window
          if (Math.sin(nx * 45 + ny * 32) > 0.65) {
            r = 242; g = 185; b = 205;
          }
        }
      }
      // Chalkboard
      if (nx > 0.42 && nx < 0.90 && ny > 0.14 && ny < 0.50) {
        const border = nx < 0.435 || nx > 0.885 || ny < 0.16 || ny > 0.48;
        if (border) {
          r = 165; g = 118; b = 78;
        } else {
          r = 44 + Math.round(Math.sin(nx * 18) * 4);
          g = 76 + Math.round(Math.cos(ny * 12) * 4);
          b = 62;
        }
      }
      // Wooden classroom floor & desks in lower half
      if (ny >= 0.66) {
        const plank = Math.floor(y / 28) % 2 === 0 ? 8 : -8;
        r = 182 + plank; g = 136 + plank; b = 92 + plank;
        // Desk silhouettes
        if (ny > 0.72 && ny < 0.84 && ((nx > 0.18 && nx < 0.36) || (nx > 0.54 && nx < 0.72))) {
          r = 214; g = 176; b = 128;
        }
      }
      // Sunbeam diagonal gradient
      const beam = nx * 0.8 + ny * 0.45;
      if (beam > 0.25 && beam < 0.65 && ny > 0.15) {
        r = Math.min(255, r + 18);
        g = Math.min(255, g + 14);
        b = Math.min(255, b + 8);
      }
      const i = (y * width + x) * 4;
      buf[i] = Math.max(0, Math.min(255, r + grain));
      buf[i + 1] = Math.max(0, Math.min(255, g + grain));
      buf[i + 2] = Math.max(0, Math.min(255, b + grain));
      buf[i + 3] = 255;
    }
  }
  return buf;
}

function drawVnPortrait(width = 1664, height = 2496, expression = 'neutral') {
  const buf = Buffer.alloc(width * height * 4);
  const cx = width / 2;
  const headCy = Math.round(height * 0.26);
  const headRx = Math.round(width * 0.17);
  const headRy = Math.round(height * 0.145);

  for (let y = 0; y < height; y += 1) {
    const ny = y / height;
    for (let x = 0; x < width; x += 1) {
      const dx = x - cx;
      const noise = (hashNoise(x, y, 9) % 7) - 3;

      // Torso (strictly identical silhouette across all expressions -> 0px drift)
      if (ny >= 0.39 && ny <= 0.995) {
        const torsoT = (ny - 0.39) / 0.605;
        const halfW = width * (0.14 + Math.sin(Math.min(1, torsoT * 1.4) * Math.PI * 0.5) * 0.20);
        const absDx = Math.abs(dx);
        if (absDx <= halfW + 4) {
          const edgeAlpha = absDx <= halfW ? 255 : Math.max(0, Math.round((1 - (absDx - halfW) / 4) * 255));
          const isOutline = absDx >= halfW - 6;
          // School blazer + Hsiabo yellow ribbon accent
          let r = 52; let g = 46; let b = 74;
          if (isOutline) {
            r = 35; g = 28; b = 48;
          } else if (absDx < width * 0.055 && ny < 0.72) {
            // Shirt + Sakura/Gold tie
            r = 252; g = 246; b = 238;
            if (absDx < width * 0.018 && ny > 0.44 && ny < 0.65) {
              r = 232; g = 198; b = 91;
            }
          } else {
            // Subtle fabric shading
            const fold = Math.round(Math.sin(dx * 0.025 + ny * 12) * 10);
            r += fold + noise;
            g += fold + noise;
            b += fold + 8 + noise;
          }
          blendPixel(buf, width, height, x, y, Math.max(0, Math.min(255, r)), Math.max(0, Math.min(255, g)), Math.max(0, Math.min(255, b)), edgeAlpha);
        }
      }

      // Neck
      if (ny >= 0.35 && ny <= 0.44 && Math.abs(dx) < width * 0.055) {
        const isEdge = Math.abs(dx) > width * 0.050;
        blendPixel(buf, width, height, x, y, isEdge ? 45 : 246, isEdge ? 32 : 212, isEdge ? 42 : 186, 255);
      }

      // Hair back & Head oval
      const hNorm = (dx * dx) / (headRx * headRx) + ((y - headCy) * (y - headCy)) / (headRy * headRy);
      if (hNorm <= 1.18) {
        const inFace = hNorm <= 0.88 && y > headCy - headRy * 0.35;
        const isEdge = hNorm > 1.08;
        if (isEdge) {
          const edgeA = Math.max(0, Math.round((1.18 - hNorm) / 0.10 * 255));
          blendPixel(buf, width, height, x, y, 36, 28, 44, edgeA);
        } else if (inFace) {
          let r = 252 + noise;
          let g = 222 + noise;
          let b = 198 + noise;
          // Expression-specific blush cheeks
          if (expression === 'embarrassed' || expression === 'smile') {
            const cheekL = Math.hypot(x - (cx - headRx * 0.45), y - (headCy + headRy * 0.18));
            const cheekR = Math.hypot(x - (cx + headRx * 0.45), y - (headCy + headRy * 0.18));
            const minCheek = Math.min(cheekL, cheekR);
            const radius = expression === 'embarrassed' ? headRx * 0.24 : headRx * 0.16;
            if (minCheek < radius) {
              const strength = 1 - minCheek / radius;
              g -= Math.round(strength * (expression === 'embarrassed' ? 58 : 30));
              b -= Math.round(strength * (expression === 'embarrassed' ? 42 : 20));
            }
          }
          blendPixel(buf, width, height, x, y, Math.max(0, Math.min(255, r)), Math.max(0, Math.min(255, g)), Math.max(0, Math.min(255, b)), 255);
        } else {
          // Hair strands (warm chestnut plum)
          const strand = Math.round(Math.sin(dx * 0.08 + y * 0.01) * 14);
          blendPixel(buf, width, height, x, y, 68 + strand, 52 + strand, 78 + strand, 255);
        }
      }

      // Crisp eyes & mouth line-art for visual sharpness evaluation
      const eyeY = headCy + Math.round(headRy * 0.02);
      const eyeOffsetX = Math.round(headRx * 0.36);
      for (const side of [-1, 1]) {
        const ex = cx + side * eyeOffsetX;
        const edx = (x - ex) / (headRx * 0.14);
        const edy = (y - eyeY) / (headRy * 0.11);
        const d2 = edx * edx + edy * edy;
        if (d2 <= 1.0) {
          if (expression === 'smile' && edy > -0.2) {
            // Happy curved eye line
            if (Math.abs(edy + 0.1 - 0.35 * edx * edx) < 0.25) {
              blendPixel(buf, width, height, x, y, 36, 28, 48, 255);
            }
          } else if (d2 > 0.55) {
            blendPixel(buf, width, height, x, y, 42, 32, 56, 255);
          } else {
            blendPixel(buf, width, height, x, y, 232, 180, 74, 255);
          }
        }
      }

      // Mouth
      const mouthY = headCy + Math.round(headRy * 0.42);
      const mdx = (x - cx) / (headRx * 0.22);
      if (Math.abs(mdx) <= 1) {
        const targetY =
          expression === 'smile'
            ? mouthY + Math.round((1 - mdx * mdx) * 26)
            : expression === 'embarrassed'
            ? mouthY + Math.round(Math.sin(mdx * Math.PI * 2) * 8)
            : mouthY;
        if (Math.abs(y - targetY) <= 4) {
          blendPixel(buf, width, height, x, y, 165, 76, 92, 255);
        }
      }
    }
  }
  return buf;
}

function drawChibiFrame(pose, frameIdx, size = 256) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = 128;
  const footY = 224; // Exact foot anchor (128, 224)
  const bob = pose === 'idle' ? (frameIdx % 2 === 0 ? 0 : -2) : (frameIdx % 2 === 0 ? -3 : 0);
  const legStride = pose === 'walk' ? Math.round(Math.sin((frameIdx / 6) * Math.PI * 2) * 9) : 0;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = x - cx;
      // Legs anchored so bottom-most pixels sit precisely at y = 223 (footY = 224)
      const leftLegX = cx - 10 + legStride;
      const rightLegX = cx + 10 - legStride;
      if (y >= 186 + bob && y < footY) {
        if (Math.abs(x - leftLegX) <= 6 || Math.abs(x - rightLegX) <= 6) {
          const isShoe = y >= 214;
          blendPixel(buf, size, size, x, y, isShoe ? 48 : 244, isShoe ? 38 : 210, isShoe ? 58 : 186, 255);
        }
      }
      // Torso (jacket)
      if (y >= 134 + bob && y <= 188 + bob && Math.abs(dx) <= 24) {
        const isRibbon = Math.abs(dx) <= 6 && y <= 160 + bob;
        blendPixel(buf, size, size, x, y, isRibbon ? 232 : 58, isRibbon ? 198 : 50, isRibbon ? 91 : 82, 255);
      }
      // Head
      const headCy = 96 + bob;
      const hNorm = (dx * dx) / (36 * 36) + ((y - headCy) * (y - headCy)) / (34 * 34);
      if (hNorm <= 1.0) {
        const isHair = y < headCy - 4 || Math.abs(dx) > 28;
        blendPixel(buf, size, size, x, y, isHair ? 68 : 252, isHair ? 52 : 222, isHair ? 78 : 198, 255);
        // Eyes
        if (y >= headCy + 2 && y <= headCy + 10 && (Math.abs(dx + 12) <= 3 || Math.abs(dx - 12) <= 3)) {
          blendPixel(buf, size, size, x, y, 42, 32, 56, 255);
        }
      }
    }
  }
  return buf;
}

function drawRizzFrame(frameIdx, size = 1024) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2 + frameIdx * 8;
  for (let y = Math.round(size * 0.12); y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = x - cx;
      const ny = y / size;
      if (ny > 0.45 && Math.abs(dx) < size * 0.22) {
        blendPixel(buf, size, size, x, y, 229, 169, 189, 255);
      }
      const d2 = (dx * dx) / ((size * 0.14) ** 2) + ((y - size * 0.28) ** 2) / ((size * 0.14) ** 2);
      if (d2 <= 1) {
        blendPixel(buf, size, size, x, y, 252, 224, 200, 255);
      }
    }
  }
  return buf;
}

export function generateSyntheticPilotFixtures(opts = {}) {
  const outRoot = path.resolve(ROOT_DIR, opts.outDir ?? '.private-staging/pilot-synthetic-masters');
  fs.rmSync(outRoot, { recursive: true, force: true });
  fs.mkdirSync(outRoot, { recursive: true });

  // 1. One VN background (1920x1080)
  writeRgbaPng(
    path.join(outRoot, 'backgrounds/vn/classroom_morning.png'),
    1920,
    1080,
    drawClassroomBackground(1920, 1080)
  );

  // 2. One character VN master + 3 expressions (1664x2496)
  for (const expr of ['master', 'neutral', 'smile', 'embarrassed']) {
    writeRgbaPng(
      path.join(outRoot, `characters/hsiabo/vn/${expr}.png`),
      1664,
      2496,
      drawVnPortrait(1664, 2496, expr)
    );
  }

  // 3. One chibi complete idle (4) + complete walk (6) sequence (256x256, anchor x=128, y=224)
  for (let i = 0; i < 4; i += 1) {
    writeRgbaPng(
      path.join(outRoot, `characters/hsiabo/chibi/se/idle_0${i}.png`),
      256,
      256,
      drawChibiFrame('idle', i, 256)
    );
  }
  for (let i = 0; i < 6; i += 1) {
    writeRgbaPng(
      path.join(outRoot, `characters/hsiabo/chibi/se/walk_0${i}.png`),
      256,
      256,
      drawChibiFrame('walk', i, 256)
    );
  }

  // 4. Optional Rizz frame benchmark sample (if requested)
  if (opts.includeRizzSample) {
    writeRgbaPng(
      path.join(outRoot, 'characters/qvb/rizz/turn_00.png'),
      1024,
      1024,
      drawRizzFrame(0, 1024)
    );
  }

  // 5. Optional negative test fixtures for pipeline rejection testing
  if (opts.withNegatives) {
    const negRoot = path.resolve(ROOT_DIR, opts.negOutDir ?? '.private-staging/pilot-negative-masters');
    fs.rmSync(negRoot, { recursive: true, force: true });
    // Wrong dimension portrait
    writeRgbaPng(
      path.join(negRoot, 'characters/qvb/vn/neutral.png'),
      800,
      800,
      drawVnPortrait(800, 800, 'neutral')
    );
    // Opaque painted checkerboard portrait (no real alpha)
    const checker = Buffer.alloc(1664 * 2496 * 4);
    for (let y = 0; y < 2496; y += 1) {
      for (let x = 0; x < 1664; x += 1) {
        const i = (y * 1664 + x) * 4;
        const c = ((Math.floor(x / 16) + Math.floor(y / 16)) % 2 === 0) ? 240 : 192;
        checker[i] = c; checker[i + 1] = c; checker[i + 2] = c; checker[i + 3] = 255;
      }
    }
    writeRgbaPng(path.join(negRoot, 'characters/big_c/vn/neutral.png'), 1664, 2496, checker);
    // Shifted chibi foot anchor (y=252 instead of 224)
    const shifted = Buffer.alloc(256 * 256 * 4);
    for (let y = 160; y < 252; y += 1) {
      for (let x = 110; x < 146; x += 1) {
        blendPixel(shifted, 256, 256, x, y, 229, 169, 189, 255);
      }
    }
    writeRgbaPng(path.join(negRoot, 'characters/qvb/chibi/se/idle_00.png'), 256, 256, shifted);
  }

  return outRoot;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const includeRizzSample = args.includes('--include-rizz');
  const withNegatives = args.includes('--with-negatives');
  const out = generateSyntheticPilotFixtures({ includeRizzSample, withNegatives });
  console.log(`[generate-pilot-fixtures] Generated synthetic source masters in ${path.relative(ROOT_DIR, out)}`);
}
