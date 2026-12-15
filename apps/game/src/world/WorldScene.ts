import Phaser from 'phaser';
import type { Facing } from '@hsiabo/game-core';
import { getNpcSchedules, useGameStore } from '../store/useGameStore';
import {
  ENRICHED_MAPS,
  getNearestWalkableCell,
  isCellBlocked,
  type EnrichedMapData
} from './mapCatalog';
import { findGridPath } from './pathfinding';

export function isoToScreen(col: number, row: number): { x: number; y: number } {
  return {
    x: (col - row) * 32,
    y: (col + row) * 16
  };
}

export function screenToIso(sx: number, sy: number): [number, number] {
  const col = Math.round((sx / 32 + sy / 16) / 2);
  const row = Math.round((sy / 16 - sx / 32) / 2);
  return [col, row];
}

interface PendingClickAction {
  kind: 'npc' | 'prop' | 'portal';
  id: string;
  label: string;
  interactionType?: string;
  portalTarget?: { to: string; spawn: [number, number] };
}

export class WorldScene extends Phaser.Scene {
  private currentMapId = '';
  private currentAssetTick = -1;
  private currentMemoryKey = '';
  private currentMinute = -1;

  private worldLayer!: Phaser.GameObjects.Container;
  private floorGraphics!: Phaser.GameObjects.Graphics;
  private pathGraphics!: Phaser.GameObjects.Graphics;

  private playerContainer!: Phaser.GameObjects.Container;
  private playerSprite!: Phaser.GameObjects.Image;
  private playerFallbackRect!: Phaser.GameObjects.Rectangle;
  private playerLabel!: Phaser.GameObjects.Text;

  private playerCell: [number, number] = [1, 10];
  private playerFacing: Facing = 'se';
  private activePath: Array<[number, number]> = [];
  private pendingAction: PendingClickAction | null = null;
  private moveCooldownMs = 0;
  private animTimerMs = 0;
  private walkFrame = 0;
  private idleFrame = 0;
  private isMoving = false;

  private npcContainers = new Map<string, Phaser.GameObjects.Container>();
  private propSprites = new Map<string, Phaser.GameObjects.GameObject>();
  private loadingKeys = new Set<string>();
  private failedKeys = new Set<string>();

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;

  private readonly instanceId = `phaser_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  constructor() {
    super({ key: 'WorldScene' });
  }

  public create(): void {
    this.cameras.main.setBackgroundColor('#292638');
    this.worldLayer = this.add.container(0, 0);
    this.floorGraphics = this.add.graphics();
    this.pathGraphics = this.add.graphics();
    this.worldLayer.add([this.floorGraphics, this.pathGraphics]);

    // Player visual container (anchor at feet 0.5, 0.875)
    this.playerFallbackRect = this.add.rectangle(0, -24, 24, 42, 0xe5a9bd).setStrokeStyle(2, 0xfff7ec);
    this.playerSprite = this.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 0.875).setVisible(false);
    this.playerLabel = this.add
      .text(0, -58, 'Hsiabo', {
        fontSize: '11px',
        fontFamily: 'Noto Sans TC, sans-serif',
        color: '#FFF7EC',
        backgroundColor: 'rgba(41, 38, 56, 0.82)',
        padding: { x: 5, y: 2 }
      })
      .setOrigin(0.5, 1);

    this.playerContainer = this.add.container(0, 0, [
      this.playerFallbackRect,
      this.playerSprite,
      this.playerLabel
    ]);

    // Keyboard bindings (non-capturing when modal open)
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W, false);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A, false);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S, false);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D, false);
      this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E, false);
    }

    // Pointer click-to-move / click-to-interact
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const store = useGameStore.getState();
      if (store.activeModal !== 'none' || store.gameState?.activeScene || store.playScreen !== 'world') {
        return;
      }
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const [col, row] = screenToIso(worldPt.x, worldPt.y);
      this.handleTileClick(col, row);
    });

    // Mouse wheel zoom for follow maps
    this.input.on(
      'wheel',
      (_pointer: Phaser.Input.Pointer, _gos: unknown, _dx: number, dy: number) => {
        const store = useGameStore.getState();
        if (store.activeModal !== 'none') return;
        const map = ENRICHED_MAPS[this.currentMapId];
        if (map?.camera === 'follow') {
          const nextZoom = Phaser.Math.Clamp(this.cameras.main.zoom - dy * 0.001, 0.7, 1.6);
          this.cameras.main.setZoom(nextZoom);
        }
      }
    );

    this.scale.on('resize', () => {
      this.applyCameraMode();
    });

    this.syncFromStore(true);
  }

  private isGameplayInputActive(): boolean {
    const store = useGameStore.getState();
    if (store.playScreen !== 'world') return false;
    if (store.activeModal !== 'none') return false;
    if (store.gameState?.activeScene) return false;
    const activeEl = document.activeElement;
    if (
      activeEl &&
      (activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.tagName === 'SELECT')
    ) {
      return false;
    }
    return true;
  }

  private ensureAssetTexture(
    logicalKey: string,
    targetWidth: number,
    targetHeight: number,
    onReady: (textureKey: string) => void
  ): void {
    const store = useGameStore.getState();
    const resolved = store.resolveAsset(logicalKey);
    const texKey = `asset::${logicalKey}::${resolved.url}`;

    if (this.textures.exists(texKey)) {
      onReady(texKey);
      return;
    }
    if (this.failedKeys.has(texKey)) return;
    if (this.loadingKeys.has(texKey)) {
      this.load.once(`filecomplete-${texKey}`, () => onReady(texKey));
      return;
    }

    this.loadingKeys.add(texKey);
    if (resolved.mimeType === 'image/svg+xml') {
      this.load.svg(texKey, resolved.url, { width: targetWidth, height: targetHeight });
    } else {
      this.load.image(texKey, resolved.url);
    }

    this.load.once(`filecomplete-${texKey}`, () => {
      this.loadingKeys.delete(texKey);
      if (this.textures.exists(texKey)) {
        onReady(texKey);
        this.reportTextureMetrics();
      }
    });
    this.load.once('loaderror', (file: { key: string }) => {
      if (file?.key === texKey) {
        this.loadingKeys.delete(texKey);
        this.failedKeys.add(texKey);
      }
    });
    if (!this.load.isLoading()) {
      this.load.start();
    }
  }

  private reportTextureMetrics(): void {
    const keys = this.textures.getTextureKeys().filter((k) => k.startsWith('asset::'));
    useGameStore.getState().setPhaserTextureStats(keys.length, keys.slice(0, 40));
  }

  private getBlockedNpcCells(): Array<[number, number]> {
    const gs = useGameStore.getState().gameState;
    if (!gs) return [];
    return getNpcSchedules(gs)
      .filter((n) => n.mapId === this.currentMapId && n.cell)
      .map((n) => n.cell!);
  }

  private handleTileClick(col: number, row: number): void {
    const map = ENRICHED_MAPS[this.currentMapId];
    if (!map) return;
    const gs = useGameStore.getState().gameState;
    if (!gs) return;

    // 1. Check NPC hit
    const npcs = getNpcSchedules(gs).filter((n) => n.mapId === this.currentMapId && n.cell);
    const hitNpc = npcs.find(
      (n) => Math.abs(n.cell![0] - col) <= 0 && Math.abs(n.cell![1] - row) <= 0
    );
    if (hitNpc && hitNpc.cell) {
      const adj = getNearestWalkableCell(map, hitNpc.cell[0], hitNpc.cell[1], this.playerCell[0], this.playerCell[1]);
      if (adj) {
        this.pendingAction = { kind: 'npc', id: hitNpc.characterId, label: hitNpc.displayName };
        this.startPathTo(adj);
        return;
      }
    }

    // 2. Check Portal hit
    const hitPortal = map.portals.find(
      (p) => Math.abs(p.cell[0] - col) <= 1 && Math.abs(p.cell[1] - row) <= 1
    );
    if (hitPortal) {
      const adj = getNearestWalkableCell(map, hitPortal.cell[0], hitPortal.cell[1], this.playerCell[0], this.playerCell[1]);
      if (adj) {
        this.pendingAction = {
          kind: 'portal',
          id: hitPortal.to,
          label: `前往 ${ENRICHED_MAPS[hitPortal.to]?.labelZh ?? hitPortal.to}`,
          portalTarget: { to: hitPortal.to, spawn: hitPortal.spawn }
        };
        this.startPathTo(adj);
        return;
      }
    }

    // 3. Check Prop hit
    const hitProp = map.props.find((p) => {
      const [pc, pr] = p.cell;
      const [fw, fh] = p.footprint;
      return col >= pc && col < pc + fw && row >= pr && row < pr + fh;
    });
    if (hitProp && hitProp.interaction) {
      const adj = getNearestWalkableCell(map, hitProp.cell[0], hitProp.cell[1], this.playerCell[0], this.playerCell[1]);
      if (adj) {
        this.pendingAction = {
          kind: 'prop',
          id: hitProp.id,
          label: map.interactionLabels[hitProp.interaction] ?? hitProp.id,
          interactionType: hitProp.interaction
        };
        this.startPathTo(adj);
        return;
      }
    }

    // 4. Plain ground walk
    if (!isCellBlocked(map, col, row)) {
      this.pendingAction = null;
      this.startPathTo([col, row]);
    }
  }

  private startPathTo(goal: [number, number]): void {
    const map = ENRICHED_MAPS[this.currentMapId];
    if (!map) return;
    if (goal[0] === this.playerCell[0] && goal[1] === this.playerCell[1]) {
      this.activePath = [];
      this.executePendingActionIfArrived();
      return;
    }
    const path = findGridPath(map, this.playerCell, goal, this.getBlockedNpcCells());
    this.activePath = path;
    this.drawPathPreview();
  }

  private drawPathPreview(): void {
    this.pathGraphics.clear();
    if (this.activePath.length === 0) return;
    this.pathGraphics.fillStyle(0xe5a9bd, 0.55);
    for (const [c, r] of this.activePath) {
      const { x, y } = isoToScreen(c, r);
      this.pathGraphics.fillCircle(x, y, 4);
    }
  }

  private executePendingActionIfArrived(): void {
    if (!this.pendingAction) return;
    const act = this.pendingAction;
    this.pendingAction = null;
    const store = useGameStore.getState();

    if (act.kind === 'portal' && act.portalTarget) {
      store.moveToMap(act.portalTarget.to, act.portalTarget.spawn, true);
      return;
    }
    if (act.kind === 'prop' && act.interactionType === 'travel') {
      store.openModal('map');
      return;
    }
    store.setInteractionTarget({
      kind: act.kind,
      id: act.id,
      label: act.label,
      interactionType: act.interactionType
    });
    store.openModal('interaction');
  }

  private syncFromStore(forceRebuild = false): void {
    const store = useGameStore.getState();
    const gs = store.gameState;
    if (!gs) return;

    const memKey = JSON.stringify(gs.inventory.shelfPlacements);
    const mapChanged = gs.currentMapId !== this.currentMapId;
    const assetChanged = store.assetTick !== this.currentAssetTick;
    const memChanged = memKey !== this.currentMemoryKey;
    const timeChanged = gs.virtualMinute !== this.currentMinute;

    if (mapChanged) {
      this.playerCell = [...gs.playerCell] as [number, number];
      this.playerFacing = gs.playerFacing;
      this.activePath = [];
      this.pendingAction = null;
    }

    if (forceRebuild || mapChanged || assetChanged || memChanged) {
      this.currentMapId = gs.currentMapId;
      this.currentAssetTick = store.assetTick;
      this.currentMemoryKey = memKey;
      this.rebuildMapVisuals(ENRICHED_MAPS[gs.currentMapId] ?? ENRICHED_MAPS.bedroom);
      this.syncNpcs();
    } else if (timeChanged) {
      this.syncNpcs();
    }

    this.currentMinute = gs.virtualMinute;
    this.updatePlayerVisualPosition();
    this.updateNearbyPrompt();

    if (typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>).__HSIABO_WORLD_DEBUG__ = {
        instanceId: this.instanceId,
        mapId: this.currentMapId,
        playerCell: this.playerCell,
        facing: this.playerFacing,
        textureCount: store.phaserTextureStats.count
      };
    }
  }

  private rebuildMapVisuals(map: EnrichedMapData): void {
    // Clear previous props/labels
    for (const obj of this.propSprites.values()) {
      obj.destroy();
    }
    this.propSprites.clear();
    this.floorGraphics.clear();
    this.pathGraphics.clear();

    const [cols, rows] = map.size;
    // Draw isometric floor tiles & walls
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const { x, y } = isoToScreen(c, r);
        const blocked = isCellBlocked(map, c, r);
        const alt = (c + r) % 2 === 0;
        const fill = blocked
          ? 0x3b354f
          : map.region === 'home'
          ? alt
            ? 0x564c69
            : 0x4b425c
          : map.region === 'campus'
          ? alt
            ? 0x45536b
            : 0x3d4a60
          : map.region === 'japan'
          ? alt
            ? 0x4e526b
            : 0x44485e
          : alt
          ? 0x4a4860
          : 0x413f55;

        this.floorGraphics.lineStyle(1, 0x9dbcd8, 0.25);
        this.floorGraphics.fillStyle(fill, 0.96);
        this.floorGraphics.beginPath();
        this.floorGraphics.moveTo(x, y - 16);
        this.floorGraphics.lineTo(x + 32, y);
        this.floorGraphics.lineTo(x, y + 16);
        this.floorGraphics.lineTo(x - 32, y);
        this.floorGraphics.closePath();
        this.floorGraphics.fillPath();
        this.floorGraphics.strokePath();
      }
    }

    // Room title banner in world
    const topCorner = isoToScreen(Math.floor(cols / 2), 0);
    const titleObj = this.add
      .text(topCorner.x, topCorner.y - 46, `${map.labelZh} [${map.id}]`, {
        fontSize: '14px',
        fontFamily: 'Noto Sans TC, sans-serif',
        fontStyle: 'bold',
        color: '#FFF7EC',
        backgroundColor: 'rgba(41, 38, 56, 0.85)',
        padding: { x: 10, y: 4 }
      })
      .setOrigin(0.5, 1)
      .setDepth(5000);
    this.worldLayer.add(titleObj);
    this.propSprites.set('__room_title', titleObj);

    // Draw portals
    map.portals.forEach((p, idx) => {
      const { x, y } = isoToScreen(p.cell[0], p.cell[1]);
      const ring = this.add
        .ellipse(x, y, 42, 22, 0x9dbcd8, 0.35)
        .setStrokeStyle(2, 0xe5a9bd)
        .setDepth(y + 1);
      const lbl = this.add
        .text(x, y - 18, `→ ${ENRICHED_MAPS[p.to]?.labelZh ?? p.to}`, {
          fontSize: '10px',
          fontFamily: 'Noto Sans TC, sans-serif',
          color: '#FFF7EC',
          backgroundColor: 'rgba(41, 38, 56, 0.85)',
          padding: { x: 4, y: 2 }
        })
        .setOrigin(0.5, 1)
        .setDepth(y + 2);
      this.worldLayer.add([ring, lbl]);
      this.propSprites.set(`portal_ring_${idx}`, ring);
      this.propSprites.set(`portal_lbl_${idx}`, lbl);
    });

    // Draw props
    map.props.forEach((prop) => {
      const centerCol = prop.cell[0] + (prop.footprint[0] - 1) * 0.5;
      const centerRow = prop.cell[1] + (prop.footprint[1] - 1) * 0.5;
      const { x, y } = isoToScreen(centerCol, centerRow);

      const box = this.add
        .rectangle(x, y - 10, 34, 24, prop.interaction ? 0xb5a3d1 : 0x6f688a, 0.75)
        .setStrokeStyle(1.5, prop.interaction ? 0xfff7ec : 0x9dbcd8)
        .setDepth(y + 4);
      const img = this.add.image(x, y + 6, '__DEFAULT').setOrigin(0.5, 0.875).setVisible(false).setDepth(y + 5);
      this.worldLayer.add([box, img]);
      this.propSprites.set(`prop_box_${prop.id}`, box);
      this.propSprites.set(`prop_img_${prop.id}`, img);

      this.ensureAssetTexture(prop.assetKey, 80, 80, (texKey) => {
        if (!img.scene) return;
        img.setTexture(texKey).setDisplaySize(54, 54).setVisible(true);
        box.setVisible(false);
      });

      if (prop.interaction) {
        const tag = this.add
          .text(x, y - 34, prop.id, {
            fontSize: '10px',
            fontFamily: 'Noto Sans TC, sans-serif',
            color: '#FFF7EC',
            backgroundColor: 'rgba(41, 38, 56, 0.78)',
            padding: { x: 4, y: 1 }
          })
          .setOrigin(0.5, 1)
          .setDepth(y + 6);
        this.worldLayer.add(tag);
        this.propSprites.set(`prop_tag_${prop.id}`, tag);
      }
    });

    // Draw Bedroom 20-anchor Memory Shelf icons
    if (map.id === 'bedroom') {
      const gs = useGameStore.getState().gameState;
      const placements = gs?.inventory.shelfPlacements ?? {};
      const entries = Object.entries(placements);
      entries.forEach(([anchorId, memoryId], idx) => {
        const shelfX = isoToScreen(2, 8).x - 24 + (idx % 10) * 10;
        const shelfY = isoToScreen(2, 8).y - 26 - Math.floor(idx / 10) * 10;
        const dot = this.add
          .circle(shelfX, shelfY, 4, 0xe5a9bd)
          .setStrokeStyle(1, 0xfff7ec)
          .setDepth(isoToScreen(2, 8).y + 20);
        this.worldLayer.add(dot);
        this.propSprites.set(`mem_${anchorId}`, dot);
        this.ensureAssetTexture(`memory.${memoryId}`, 24, 24, (texKey) => {
          if (!dot.scene) return;
          const mImg = this.add.image(shelfX, shelfY, texKey).setDisplaySize(14, 14).setDepth(dot.depth + 1);
          this.worldLayer.add(mImg);
          this.propSprites.set(`mem_img_${anchorId}`, mImg);
        });
      });
    }

    this.applyCameraMode();
  }

  private syncNpcs(): void {
    const gs = useGameStore.getState().gameState;
    if (!gs) return;
    const npcs = getNpcSchedules(gs).filter((n) => n.mapId === this.currentMapId && n.cell);
    const activeIds = new Set(npcs.map((n) => n.characterId));

    // Remove departed NPCs
    for (const [id, cont] of this.npcContainers.entries()) {
      if (!activeIds.has(id)) {
        cont.destroy();
        this.npcContainers.delete(id);
      }
    }

    for (const npc of npcs) {
      if (!npc.cell) continue;
      const { x, y } = isoToScreen(npc.cell[0], npc.cell[1]);
      let cont = this.npcContainers.get(npc.characterId);
      if (!cont) {
        const isBro = npc.characterId.startsWith('bro_');
        const pillColor = isBro ? 0x9dbcd8 : 0xb5a3d1;
        const rect = this.add.rectangle(0, -22, 22, 38, pillColor).setStrokeStyle(1.5, 0xfff7ec);
        const sprite = this.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 0.875).setVisible(false);
        const label = this.add
          .text(0, -56, npc.displayName, {
            fontSize: '10px',
            fontFamily: 'Noto Sans TC, sans-serif',
            color: '#FFF7EC',
            backgroundColor: 'rgba(41, 38, 56, 0.85)',
            padding: { x: 4, y: 2 }
          })
          .setOrigin(0.5, 1);

        cont = this.add.container(x, y, [rect, sprite, label]);
        this.npcContainers.set(npc.characterId, cont);

        const chibiCharKey = isBro ? 'npc_male_gray' : npc.characterId;
        const assetKey = `characters/${chibiCharKey}/chibi/se/idle_00.png`;
        this.ensureAssetTexture(assetKey, 96, 96, (texKey) => {
          if (!sprite.scene) return;
          sprite.setTexture(texKey).setDisplaySize(54, 54).setVisible(true);
          rect.setVisible(false);
        });
      }
      cont.setPosition(x, y);
      cont.setDepth(y + 10);
    }
  }

  private updatePlayerVisualPosition(): void {
    const { x, y } = isoToScreen(this.playerCell[0], this.playerCell[1]);
    this.playerContainer.setPosition(x, y);
    this.playerContainer.setDepth(y + 12);
    this.updatePlayerTexture();
  }

  private updatePlayerTexture(): void {
    const pose = this.isMoving ? `walk_0${this.walkFrame % 6}` : `idle_0${this.idleFrame % 4}`;
    const key = `characters/hsiabo/chibi/${this.playerFacing}/${pose}.png`;
    this.ensureAssetTexture(key, 96, 96, (texKey) => {
      if (!this.playerSprite.scene) return;
      this.playerSprite.setTexture(texKey).setDisplaySize(56, 56).setVisible(true);
      this.playerFallbackRect.setVisible(false);
    });
  }

  private applyCameraMode(): void {
    const map = ENRICHED_MAPS[this.currentMapId];
    if (!map) return;
    const cam = this.cameras.main;
    const [cols, rows] = map.size;

    const top = isoToScreen(0, 0).y - 60;
    const bottom = isoToScreen(cols - 1, rows - 1).y + 60;
    const left = isoToScreen(0, rows - 1).x - 60;
    const right = isoToScreen(cols - 1, 0).x + 60;
    const mapW = right - left;
    const mapH = bottom - top;

    if (map.camera === 'fixed') {
      cam.stopFollow();
      const zoomX = (this.scale.width * 0.78) / mapW;
      const zoomY = (this.scale.height * 0.78) / mapH;
      cam.setZoom(Phaser.Math.Clamp(Math.min(zoomX, zoomY), 0.65, 1.35));
      cam.centerOn((left + right) / 2, (top + bottom) / 2);
    } else {
      cam.setZoom(1.05);
      cam.startFollow(this.playerContainer, true, 0.12, 0.12);
    }
  }

  private updateNearbyPrompt(): void {
    const map = ENRICHED_MAPS[this.currentMapId];
    const gs = useGameStore.getState().gameState;
    if (!map || !gs) return;

    const [pc, pr] = this.playerCell;
    // Check NPC within Manhattan distance 2
    const nearNpc = getNpcSchedules(gs).find(
      (n) =>
        n.mapId === this.currentMapId &&
        n.cell &&
        Math.abs(n.cell[0] - pc) + Math.abs(n.cell[1] - pr) <= 2
    );
    if (nearNpc) {
      useGameStore.getState().setNearbyInteraction({
        kind: 'npc',
        id: nearNpc.characterId,
        label: `對話：${nearNpc.displayName}`
      });
      return;
    }

    // Check Portal within distance 2
    const nearPortal = map.portals.find(
      (p) => Math.abs(p.cell[0] - pc) + Math.abs(p.cell[1] - pr) <= 2
    );
    if (nearPortal) {
      useGameStore.getState().setNearbyInteraction({
        kind: 'portal',
        id: nearPortal.to,
        label: `前往 ${ENRICHED_MAPS[nearPortal.to]?.labelZh ?? nearPortal.to}`
      });
      return;
    }

    // Check Prop within distance 2 of prop footprint
    const nearProp = map.props.find((p) => {
      if (!p.interaction) return false;
      const cx = p.cell[0];
      const cy = p.cell[1];
      return Math.abs(cx - pc) + Math.abs(cy - pr) <= 2;
    });
    if (nearProp && nearProp.interaction) {
      useGameStore.getState().setNearbyInteraction({
        kind: 'prop',
        id: nearProp.id,
        label: map.interactionLabels[nearProp.interaction] ?? nearProp.id,
        interactionType: nearProp.interaction
      });
      return;
    }

    useGameStore.getState().setNearbyInteraction(null);
  }

  private triggerNearbyInteraction(): void {
    const map = ENRICHED_MAPS[this.currentMapId];
    const nearby = useGameStore.getState().nearbyInteraction;
    if (!map || !nearby) return;
    if (nearby.kind === 'portal') {
      const p = map.portals.find((pt) => pt.to === nearby.id);
      if (p) {
        useGameStore.getState().moveToMap(p.to, p.spawn, true);
        return;
      }
    }
    if (nearby.kind === 'prop' && nearby.interactionType === 'travel') {
      useGameStore.getState().openModal('map');
      return;
    }
    useGameStore.getState().setInteractionTarget(nearby);
    useGameStore.getState().openModal('interaction');
  }

  public update(_time: number, delta: number): void {
    this.syncFromStore(false);

    // Independent idle/walk visual animation clock (runs while time paused)
    this.animTimerMs += delta;
    if (this.animTimerMs >= 180) {
      this.animTimerMs = 0;
      if (this.isMoving) {
        this.walkFrame = (this.walkFrame + 1) % 6;
      } else {
        this.idleFrame = (this.idleFrame + 1) % 4;
      }
      this.updatePlayerTexture();
    }

    if (!this.isGameplayInputActive()) {
      this.isMoving = false;
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keyE)) {
      this.triggerNearbyInteraction();
      return;
    }

    this.moveCooldownMs -= delta;
    if (this.moveCooldownMs > 0) return;

    const map = ENRICHED_MAPS[this.currentMapId];
    if (!map) return;

    let dc = 0;
    let dr = 0;
    if (this.keyW?.isDown || this.cursors?.up.isDown) dr = -1;
    else if (this.keyS?.isDown || this.cursors?.down.isDown) dr = 1;
    else if (this.keyA?.isDown || this.cursors?.left.isDown) dc = -1;
    else if (this.keyD?.isDown || this.cursors?.right.isDown) dc = 1;

    if (dc !== 0 || dr !== 0) {
      this.activePath = [];
      this.pendingAction = null;
      this.drawPathPreview();
      this.stepTowardCell(this.playerCell[0] + dc, this.playerCell[1] + dr, map);
      this.moveCooldownMs = 135;
      return;
    }

    if (this.activePath.length > 0) {
      const next = this.activePath.shift()!;
      this.drawPathPreview();
      this.stepTowardCell(next[0], next[1], map);
      this.moveCooldownMs = 120;
      if (this.activePath.length === 0) {
        this.executePendingActionIfArrived();
      }
    } else {
      this.isMoving = false;
    }
  }

  private stepTowardCell(nc: number, nr: number, map: EnrichedMapData): void {
    const dc = nc - this.playerCell[0];
    const dr = nr - this.playerCell[1];
    if (dc > 0) this.playerFacing = 'se';
    else if (dc < 0) this.playerFacing = 'nw';
    else if (dr > 0) this.playerFacing = 'sw';
    else if (dr < 0) this.playerFacing = 'ne';

    const blockedNpc = this.getBlockedNpcCells().some(([c, r]) => c === nc && r === nr);
    if (isCellBlocked(map, nc, nr) || blockedNpc) {
      this.isMoving = false;
      this.activePath = [];
      this.drawPathPreview();
      return;
    }

    this.isMoving = true;
    this.playerCell = [nc, nr];
    this.updatePlayerVisualPosition();
    useGameStore.getState().updatePlayerPosition([nc, nr], this.playerFacing);

    // Auto-step onto exact portal cell
    const portal = map.portals.find((p) => p.cell[0] === nc && p.cell[1] === nr);
    if (portal && !this.pendingAction) {
      useGameStore.getState().moveToMap(portal.to, portal.spawn, true);
    }
  }
}
