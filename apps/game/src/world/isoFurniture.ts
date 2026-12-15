import Phaser from 'phaser';

export type PropVisualKind =
  | 'bed'
  | 'desk'
  | 'school_desk'
  | 'pc'
  | 'memory_shelf'
  | 'bookshelf'
  | 'cabinet'
  | 'blackboard'
  | 'teacher_desk'
  | 'workbench'
  | 'robot'
  | 'counter'
  | 'cafe_table'
  | 'cafe_chair'
  | 'chair'
  | 'books'
  | 'door'
  | 'window'
  | 'portal'
  | 'generic';

function matchPropToken(text: string): PropVisualKind | null {
  if (text.includes('memory_shelf')) return 'memory_shelf';
  if (text.includes('school_desk')) return 'school_desk';
  if (text.includes('teacher_desk')) return 'teacher_desk';
  if (text.includes('bookshelf')) return 'bookshelf';
  if (text.includes('blackboard')) return 'blackboard';
  if (text.includes('workbench')) return 'workbench';
  if (text.includes('cafe_table')) return 'cafe_table';
  if (text.includes('cafe_chair')) return 'cafe_chair';
  if (text.includes('cabinet') || text.includes('locker')) return 'cabinet';
  if (text.includes('counter')) return 'counter';
  if (text.includes('window')) return 'window';
  if (text.includes('door')) return 'door';
  if (text.includes('chair')) return 'chair';
  if (text.includes('desk')) return 'desk';
  if (text.includes('robot')) return 'robot';
  if (text.includes('books')) return 'books';
  if (text.includes('portal')) return 'portal';
  if (/\bpc\b/.test(text) || text.endsWith('_pc')) return 'pc';
  if (/\bbed\b/.test(text) || text.endsWith('_bed')) return 'bed';
  return null;
}

export function inferPropKind(assetKey: string, propId: string): PropVisualKind {
  const stem = assetKey.split('/').pop()?.replace(/\.[a-z0-9]+$/i, '').toLowerCase() ?? '';
  return matchPropToken(stem) ?? matchPropToken(propId.toLowerCase()) ?? 'generic';
}

function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  by: number,
  hw: number,
  hd: number,
  h: number,
  topCol: string,
  leftCol: string,
  rightCol: string,
  strokeCol = '#292638'
) {
  // Top face
  ctx.beginPath();
  ctx.moveTo(cx, by - h - hd * 2);
  ctx.lineTo(cx + hw, by - h - hd);
  ctx.lineTo(cx, by - h);
  ctx.lineTo(cx - hw, by - h - hd);
  ctx.closePath();
  ctx.fillStyle = topCol;
  ctx.fill();
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Left face
  ctx.beginPath();
  ctx.moveTo(cx - hw, by - h - hd);
  ctx.lineTo(cx, by - h);
  ctx.lineTo(cx, by);
  ctx.lineTo(cx - hw, by - hd);
  ctx.closePath();
  ctx.fillStyle = leftCol;
  ctx.fill();
  ctx.stroke();

  // Right face
  ctx.beginPath();
  ctx.moveTo(cx, by - h);
  ctx.lineTo(cx + hw, by - h - hd);
  ctx.lineTo(cx + hw, by - hd);
  ctx.lineTo(cx, by);
  ctx.closePath();
  ctx.fillStyle = rightCol;
  ctx.fill();
  ctx.stroke();
}

function drawGroundShadow(ctx: CanvasRenderingContext2D, cx: number, by: number, rx: number, ry: number) {
  ctx.save();
  ctx.fillStyle = 'rgba(18, 14, 28, 0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, by, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Generates crisp anime-styled isometric schematic furniture textures on demand.
 */
export function ensureSchematicPropTexture(
  scene: Phaser.Scene,
  kind: PropVisualKind
): string {
  const texKey = `proc_prop::${kind}`;
  if (scene.textures.exists(texKey)) return texKey;

  const w = 144;
  const h = 144;
  const canvasTex = scene.textures.createCanvas(texKey, w, h);
  if (!canvasTex) return '__DEFAULT';
  const ctx = canvasTex.getContext();
  ctx.clearRect(0, 0, w, h);

  const cx = w / 2;
  const by = h - 18;

  switch (kind) {
    case 'bed': {
      drawGroundShadow(ctx, cx, by + 2, 48, 22);
      // Wooden frame
      drawIsoBox(ctx, cx, by, 44, 21, 14, '#c79b76', '#9a7150', '#7c583c');
      // Ivory mattress
      drawIsoBox(ctx, cx, by - 10, 41, 19, 10, '#fff7ec', '#eae0d2', '#d7cbb9');
      // Sakura blanket covering lower half
      drawIsoBox(ctx, cx - 10, by - 5, 30, 14, 12, '#e5a9bd', '#cf8ea5', '#b5748c');
      // Headboard
      drawIsoBox(ctx, cx + 22, by - 14, 18, 9, 24, '#b88b67', '#8f6748', '#735035');
      // Pillow
      drawIsoBox(ctx, cx + 16, by - 20, 13, 7, 6, '#ffffff', '#e6eef5', '#cddce9');
      break;
    }
    case 'desk': {
      drawGroundShadow(ctx, cx, by + 2, 42, 18);
      // Legs / side panels
      drawIsoBox(ctx, cx - 22, by, 12, 6, 26, '#b88b67', '#8c6445', '#6e4d34');
      drawIsoBox(ctx, cx + 22, by, 12, 6, 26, '#b88b67', '#8c6445', '#6e4d34');
      // Desk top
      drawIsoBox(ctx, cx, by - 24, 42, 19, 7, '#f2d9be', '#cfaf8f', '#b28f6e');
      // Open notebook on desk
      drawIsoBox(ctx, cx - 8, by - 31, 12, 6, 3, '#fff7ec', '#dcd3c4', '#c2b9aa');
      break;
    }
    case 'school_desk': {
      drawGroundShadow(ctx, cx, by + 2, 24, 11);
      // Slender legs
      ctx.strokeStyle = '#3f3852';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - 12, by - 4);
      ctx.lineTo(cx - 12, by - 16);
      ctx.moveTo(cx + 12, by - 4);
      ctx.lineTo(cx + 12, by - 16);
      ctx.moveTo(cx, by + 2);
      ctx.lineTo(cx, by - 10);
      ctx.stroke();
      // Desk tabletop & cubby drawer
      drawIsoBox(ctx, cx + 1, by - 11, 18, 9, 7, '#edd0ae', '#c8a37e', '#a4825f');
      // Open notebook
      drawIsoBox(ctx, cx + 1, by - 18, 8, 4, 2, '#fff7ec', '#e5a9bd', '#c78aa0');
      // Small chair seat tucked SW side
      drawIsoBox(ctx, cx - 10, by - 2, 7, 4, 9, '#9dbcd8', '#7595b4', '#587491');
      break;
    }
    case 'pc': {
      drawGroundShadow(ctx, cx, by, 24, 11);
      // Monitor stand & glowing screen
      drawIsoBox(ctx, cx, by - 2, 6, 3, 8, '#5f5878', '#413b56', '#2c283d');
      drawIsoBox(ctx, cx + 2, by - 10, 18, 5, 22, '#4c4666', '#9dbcd8', '#2c283d');
      // Screen glow inner
      ctx.fillStyle = '#cbe6ff';
      ctx.beginPath();
      ctx.moveTo(cx - 12, by - 32);
      ctx.lineTo(cx + 1, by - 25);
      ctx.lineTo(cx + 1, by - 12);
      ctx.lineTo(cx - 12, by - 19);
      ctx.closePath();
      ctx.fill();
      // Keyboard
      drawIsoBox(ctx, cx - 10, by + 2, 12, 5, 3, '#fff7ec', '#cfc8de', '#aba2bd');
      break;
    }
    case 'memory_shelf': {
      drawGroundShadow(ctx, cx, by + 2, 36, 16);
      drawIsoBox(ctx, cx, by, 34, 14, 52, '#c89b74', '#9e7452', '#7a5639');
      // 3 shelf compartments
      for (let tier = 0; tier < 3; tier++) {
        const ty = by - 10 - tier * 14;
        ctx.fillStyle = '#3c2c22';
        ctx.beginPath();
        ctx.moveTo(cx - 26, ty - 14);
        ctx.lineTo(cx - 2, ty - 2);
        ctx.lineTo(cx - 2, ty + 6);
        ctx.lineTo(cx - 26, ty - 6);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case 'bookshelf':
    case 'cabinet': {
      drawGroundShadow(ctx, cx, by + 2, 32, 14);
      const isCabinet = kind === 'cabinet';
      drawIsoBox(
        ctx,
        cx,
        by,
        30,
        13,
        60,
        isCabinet ? '#9dbcd8' : '#b8865e',
        isCabinet ? '#7695b3' : '#8f6342',
        isCabinet ? '#5c7894' : '#6c492e'
      );
      if (!isCabinet) {
        const colors = ['#e5a9bd', '#9dbcd8', '#b5a3d1', '#fff7ec'];
        for (let row = 0; row < 3; row++) {
          for (let b = 0; b < 4; b++) {
            ctx.fillStyle = colors[(row + b) % colors.length];
            ctx.fillRect(cx - 24 + b * 5, by - 22 - row * 15 + b * 2, 4, 10);
          }
        }
      }
      break;
    }
    case 'blackboard': {
      // Wall-mounted flat chalkboard aligned to NE wall slope (+x, +y/2)
      ctx.fillStyle = '#9c724d';
      ctx.strokeStyle = '#292638';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 46, by - 96);
      ctx.lineTo(cx + 46, by - 50);
      ctx.lineTo(cx + 46, by - 16);
      ctx.lineTo(cx - 46, by - 62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Deep green slate inside wood trim
      ctx.fillStyle = '#265340';
      ctx.beginPath();
      ctx.moveTo(cx - 42, by - 91);
      ctx.lineTo(cx + 42, by - 49);
      ctx.lineTo(cx + 42, by - 21);
      ctx.lineTo(cx - 42, by - 63);
      ctx.closePath();
      ctx.fill();

      // Chalk tray ledge
      ctx.fillStyle = '#d7b28c';
      ctx.beginPath();
      ctx.moveTo(cx - 46, by - 62);
      ctx.lineTo(cx + 46, by - 16);
      ctx.lineTo(cx + 42, by - 13);
      ctx.lineTo(cx - 50, by - 59);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Chalk handwriting lines
      ctx.strokeStyle = 'rgba(255, 247, 236, 0.82)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 30, by - 79);
      ctx.lineTo(cx + 8, by - 60);
      ctx.moveTo(cx - 30, by - 69);
      ctx.lineTo(cx + 20, by - 44);
      ctx.stroke();
      break;
    }
    case 'teacher_desk': {
      drawGroundShadow(ctx, cx, by + 2, 32, 14);
      drawIsoBox(ctx, cx, by, 30, 13, 30, '#d8b08a', '#ab815d', '#876243');
      drawIsoBox(ctx, cx - 4, by - 30, 10, 5, 4, '#b5a3d1', '#8d7aae', '#6c5c8a');
      break;
    }
    case 'workbench': {
      drawGroundShadow(ctx, cx, by + 2, 38, 16);
      drawIsoBox(ctx, cx, by, 36, 15, 26, '#9dbcd8', '#5f738a', '#46576b');
      drawIsoBox(ctx, cx + 8, by - 26, 12, 6, 8, '#e5a9bd', '#be7d94', '#945b70');
      break;
    }
    case 'robot': {
      drawGroundShadow(ctx, cx, by + 2, 26, 12);
      // Chassis + wheels + intake tower
      drawIsoBox(ctx, cx, by - 3, 22, 11, 12, '#d9dce6', '#7b849c', '#586178');
      drawIsoBox(ctx, cx + 4, by - 15, 10, 6, 18, '#e5a9bd', '#b8768d', '#8e5469');
      ctx.fillStyle = '#292638';
      ctx.beginPath();
      ctx.arc(cx - 12, by - 3, 5, 0, Math.PI * 2);
      ctx.arc(cx + 12, by - 3, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'counter': {
      drawGroundShadow(ctx, cx, by + 2, 38, 16);
      drawIsoBox(ctx, cx, by, 36, 15, 28, '#fff7ec', '#d5c6b6', '#b8a594');
      drawIsoBox(ctx, cx - 8, by - 28, 10, 5, 10, '#e5a9bd', '#c2849a', '#9c6377');
      break;
    }
    case 'cafe_table': {
      drawGroundShadow(ctx, cx, by + 2, 26, 12);
      drawIsoBox(ctx, cx, by, 6, 3, 18, '#665b73', '#494054', '#383042');
      drawIsoBox(ctx, cx, by - 18, 24, 12, 5, '#fff7ec', '#e0d3c3', '#c4b4a2');
      break;
    }
    case 'cafe_chair':
    case 'chair': {
      drawGroundShadow(ctx, cx, by + 2, 16, 8);
      drawIsoBox(ctx, cx, by, 13, 7, 13, '#e5a9bd', '#b88094', '#915f71');
      drawIsoBox(ctx, cx + 6, by - 13, 6, 4, 14, '#e5a9bd', '#b88094', '#915f71');
      break;
    }
    case 'books': {
      drawGroundShadow(ctx, cx, by, 18, 9);
      drawIsoBox(ctx, cx, by, 15, 8, 12, '#9dbcd8', '#7898b6', '#5c7c9a');
      drawIsoBox(ctx, cx - 2, by - 12, 12, 6, 6, '#e5a9bd', '#be7d94', '#965d71');
      break;
    }
    case 'door': {
      // Flush isometric door aligned to NW wall slope (-x, +y/2)
      ctx.fillStyle = '#5a3f2d';
      ctx.strokeStyle = '#292638';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 18, by - 56);
      ctx.lineTo(cx + 14, by - 72);
      ctx.lineTo(cx + 14, by - 14);
      ctx.lineTo(cx - 18, by + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#c49670';
      ctx.beginPath();
      ctx.moveTo(cx - 14, by - 53);
      ctx.lineTo(cx + 10, by - 65);
      ctx.lineTo(cx + 10, by - 13);
      ctx.lineTo(cx - 14, by - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#8b6343';
      ctx.beginPath();
      ctx.moveTo(cx - 2, by - 58);
      ctx.lineTo(cx - 2, by - 7);
      ctx.stroke();

      ctx.fillStyle = '#ffe5bc';
      ctx.beginPath();
      ctx.arc(cx + 5, by - 36, 2.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'window': {
      // Flush isometric window aligned to NE wall slope (+x, +y/2)
      ctx.fillStyle = '#fff7ec';
      ctx.strokeStyle = '#6f5c4d';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 26, by - 74);
      ctx.lineTo(cx + 26, by - 48);
      ctx.lineTo(cx + 26, by - 14);
      ctx.lineTo(cx - 26, by - 40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#9dbcd8';
      ctx.beginPath();
      ctx.moveTo(cx - 22, by - 68);
      ctx.lineTo(cx + 22, by - 46);
      ctx.lineTo(cx + 22, by - 19);
      ctx.lineTo(cx - 22, by - 41);
      ctx.closePath();
      ctx.fill();

      // Glint + cross mullion bars
      ctx.fillStyle = 'rgba(255, 247, 236, 0.45)';
      ctx.beginPath();
      ctx.moveTo(cx - 16, by - 65);
      ctx.lineTo(cx - 4, by - 59);
      ctx.lineTo(cx - 12, by - 36);
      ctx.lineTo(cx - 20, by - 40);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#fff7ec';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx, by - 57);
      ctx.lineTo(cx, by - 30);
      ctx.moveTo(cx - 22, by - 55);
      ctx.lineTo(cx + 22, by - 33);
      ctx.stroke();
      break;
    }
    case 'portal': {
      ctx.fillStyle = 'rgba(157, 188, 216, 0.35)';
      ctx.strokeStyle = '#e5a9bd';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(cx, by - 4, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    default: {
      drawGroundShadow(ctx, cx, by + 2, 22, 10);
      drawIsoBox(ctx, cx, by, 20, 10, 22, '#b5a3d1', '#8d7aae', '#6c5c8a');
    }
  }

  canvasTex.refresh();
  return texKey;
}
