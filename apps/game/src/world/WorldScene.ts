import Phaser from 'phaser';
import type { Facing } from '@hsiabo/game-core';
import { getNpcSchedules, useGameStore } from '../store/useGameStore';
import { resolvePresentationTheme, type ResolvedPresentationTheme } from '../ui/theme/themeResolver';
import { ensureSchematicPropTexture, inferPropKind } from './isoFurniture';
import { TextureCacheManager } from './textureCacheManager';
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

const INDOOR_MAPS = new Set([
  'bedroom',
  'classroom',
  'corridor',
  'school_library',
  'cafeteria',
  'science_lab',
  'english_classroom',
  'vex_lab',
  'cafe',
  'cinema',
  'arcade',
  'restaurant',
  'mall',
  'mun_venue',
  'airport'
]);

export class WorldScene extends Phaser.Scene {
  private currentMapId = '';
  private currentAssetTick = -1;
  private currentMemoryKey = '';
  private currentMinute = -1;
  private currentDevDebugKey = '';
  private currentThemeKey = '';
  private currentCameraKey = '';
  private currentWorldRenderTick = -1;
  private effectiveCameraMode: 'follow' | 'overview' = 'overview';

  private floorGraphics!: Phaser.GameObjects.Graphics;
  private wallGraphics!: Phaser.GameObjects.Graphics;
  private windowBeamGraphics!: Phaser.GameObjects.Graphics;
  private debugGraphics!: Phaser.GameObjects.Graphics;
  private pathGraphics!: Phaser.GameObjects.Graphics;
  private ambientTintOverlay!: Phaser.GameObjects.Rectangle;
  private proximityRing!: Phaser.GameObjects.Ellipse;
  private heldKeys = new Set<string>();
  private cleanupWindowListeners: (() => void) | null = null;

  private playerContainer!: Phaser.GameObjects.Container;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private playerSprite!: Phaser.GameObjects.Image;
  private playerFallbackBody!: Phaser.GameObjects.Rectangle;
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
  private npcSpriteMeta = new Map<
    string,
    {
      sprite: Phaser.GameObjects.Image;
      rect: Phaser.GameObjects.Rectangle;
      chibiCharKey: string;
      facing: Facing;
      phaseOffset: number;
    }
  >();
  private sceneObjects: Phaser.GameObjects.GameObject[] = [];
  private propHoverTags = new Map<string, Phaser.GameObjects.Text>();
  private occludableProps: Array<{
    img: Phaser.GameObjects.Image;
    minCol: number;
    maxCol: number;
    minRow: number;
    maxRow: number;
    baseDepth: number;
  }> = [];
  private loadingKeys = new Set<string>();
  private failedKeys = new Set<string>();
  private readonly textureCache = new TextureCacheManager();
  private activeSceneTextureKeys = new Set<string>();
  private lastSceneTransitionMs = 0;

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
    this.cameras.main.setBackgroundColor('#ebe0d2');
    this.floorGraphics = this.add.graphics().setDepth(-1000);
    this.wallGraphics = this.add.graphics().setDepth(-900);
    this.windowBeamGraphics = this.add.graphics().setDepth(-840);
    this.pathGraphics = this.add.graphics().setDepth(-500);
    this.proximityRing = this.add
      .ellipse(0, 0, 52, 26, 0xe8c65b, 0.24)
      .setStrokeStyle(2, 0xe8c65b, 0.95)
      .setVisible(false);
    this.ambientTintOverlay = this.add
      .rectangle(-400, -400, 6000, 6000, 0x1b1828, 0)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(4400);
    this.debugGraphics = this.add.graphics().setDepth(4900);

    // Player visual container (anchor at feet 0.5, 0.875)
    this.playerShadow = this.add.ellipse(0, 2, 34, 14, 0x110d1b, 0.42);
    this.playerFallbackBody = this.add
      .rectangle(0, -32, 26, 52, 0xe5a9bd)
      .setStrokeStyle(2, 0xfff7ec);
    this.playerSprite = this.add.image(0, 6, '__DEFAULT').setOrigin(0.5, 0.875).setVisible(false);
    this.playerLabel = this.add
      .text(0, -68, 'Hsiabo', {
        fontSize: '11px',
        fontFamily: 'Noto Sans TC, sans-serif',
        fontStyle: 'bold',
        color: '#FFF7EC',
        backgroundColor: 'rgba(34, 30, 48, 0.86)',
        padding: { x: 7, y: 2 }
      })
      .setOrigin(0.5, 1);

    this.playerContainer = this.add.container(0, 0, [
      this.playerShadow,
      this.playerFallbackBody,
      this.playerSprite,
      this.playerLabel
    ]);

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W, false);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A, false);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S, false);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D, false);
      this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E, false);
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const store = useGameStore.getState();
      if (store.activeModal !== 'none' || store.gameState?.activeScene || store.playScreen !== 'world') {
        return;
      }
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const [col, row] = screenToIso(worldPt.x, worldPt.y);
      this.handleTileClick(col, row);
    });

    this.input.on(
      'wheel',
      (_pointer: Phaser.Input.Pointer, _gos: unknown, _dx: number, dy: number) => {
        const store = useGameStore.getState();
        if (store.activeModal !== 'none' || store.gameState?.activeScene) return;
        const step = dy > 0 ? -0.08 : 0.08;
        store.nudgeCameraZoom(step);
      }
    );

    this.scale.on('resize', () => {
      this.applyCameraMode();
    });

    // Expose touch D-pad step handler + reliable window key tracking
    if (typeof window !== 'undefined') {
      const keyDirMap: Record<string, [number, number]> = {
        KeyW: [0, -1],
        ArrowUp: [0, -1],
        KeyS: [0, 1],
        ArrowDown: [0, 1],
        KeyA: [-1, 0],
        ArrowLeft: [-1, 0],
        KeyD: [1, 0],
        ArrowRight: [1, 0]
      };
      const onKeyDown = (e: KeyboardEvent) => {
        if (!this.isGameplayInputActive()) return;
        this.heldKeys.add(e.code);
        if (e.code === 'KeyE') {
          e.preventDefault();
          this.triggerNearbyInteraction();
          return;
        }
        const dir = keyDirMap[e.code];
        if (dir && this.moveCooldownMs <= 0) {
          const map = ENRICHED_MAPS[this.currentMapId];
          if (!map) return;
          this.activePath = [];
          this.pendingAction = null;
          this.drawPathPreview();
          this.stepTowardCell(this.playerCell[0] + dir[0], this.playerCell[1] + dir[1], map);
          this.moveCooldownMs = 135;
        }
      };
      const onKeyUp = (e: KeyboardEvent) => {
        this.heldKeys.delete(e.code);
        if (e.code === 'KeyW') this.keyW?.reset();
        if (e.code === 'KeyA') this.keyA?.reset();
        if (e.code === 'KeyS') this.keyS?.reset();
        if (e.code === 'KeyD') this.keyD?.reset();
        if (e.code === 'ArrowUp') this.cursors?.up?.reset();
        if (e.code === 'ArrowDown') this.cursors?.down?.reset();
        if (e.code === 'ArrowLeft') this.cursors?.left?.reset();
        if (e.code === 'ArrowRight') this.cursors?.right?.reset();
        if (this.heldKeys.size === 0 && this.activePath.length === 0 && this.isMoving) {
          this.isMoving = false;
          this.updatePlayerTexture();
          this.syncDebugSnapshot();
        }
      };
      const onBlur = () => {
        this.heldKeys.clear();
      };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onBlur);
      this.cleanupWindowListeners = () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', onBlur);
      };
      this.events.once('shutdown', () => this.cleanupWindowListeners?.());
      this.events.once('destroy', () => this.cleanupWindowListeners?.());

      (window as unknown as Record<string, unknown>).__HSIABO_MOVE_STEP__ = (
        dc: number,
        dr: number
      ) => {
        if (!this.isGameplayInputActive()) return;
        const map = ENRICHED_MAPS[this.currentMapId];
        if (!map) return;
        this.activePath = [];
        this.pendingAction = null;
        this.drawPathPreview();
        this.stepTowardCell(this.playerCell[0] + dc, this.playerCell[1] + dr, map);
      };
    }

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

  private getViewportTier(): 'desktop' | 'mobile' {
    return this.scale.width <= 767 || this.scale.height <= 500 ? 'mobile' : 'desktop';
  }

  private ensureAssetTexture(
    logicalKey: string,
    targetWidth: number,
    targetHeight: number,
    onReady: (textureKey: string) => void,
    pinned = false
  ): void {
    const store = useGameStore.getState();
    const tier = this.getViewportTier();
    const resolved = store.resolveAsset(logicalKey, tier);
    const texKey = `asset::${logicalKey}::${resolved.url}`;
    this.activeSceneTextureKeys.add(texKey);

    if (this.textures.exists(texKey)) {
      this.textureCache.touch(texKey, this.currentMapId);
      onReady(texKey);
      this.textureCache.evictStaleForKey(this.textures, logicalKey, texKey);
      this.reportTextureMetrics();
      return;
    }
    if (this.failedKeys.has(texKey)) return;
    const evPrefix = resolved.mimeType === 'image/svg+xml' ? 'filecomplete-svg-' : 'filecomplete-image-';
    if (this.loadingKeys.has(texKey)) {
      this.load.once(`${evPrefix}${texKey}`, () => {
        if (this.textures.exists(texKey)) {
          onReady(texKey);
          this.textureCache.evictStaleForKey(this.textures, logicalKey, texKey);
        }
      });
      return;
    }

    this.textureCache.recordMiss();
    this.loadingKeys.add(texKey);
    if (resolved.mimeType === 'image/svg+xml') {
      this.load.svg(texKey, resolved.url, { width: targetWidth, height: targetHeight });
    } else {
      this.load.image(texKey, resolved.url);
    }

    this.load.once(`${evPrefix}${texKey}`, () => {
      this.loadingKeys.delete(texKey);
      if (this.textures.exists(texKey)) {
        const tex = this.textures.get(texKey);
        const srcImg = tex?.getSourceImage() as { width?: number; height?: number } | undefined;
        const w = srcImg?.width || (resolved.mimeType === 'image/svg+xml' ? targetWidth : resolved.width);
        const h = srcImg?.height || (resolved.mimeType === 'image/svg+xml' ? targetHeight : resolved.height);
        this.textureCache.registerLoaded({
          textureKey: texKey,
          logicalKey,
          width: w,
          height: h,
          mapId: this.currentMapId,
          pinned
        });
        onReady(texKey);
        this.textureCache.evictStaleForKey(this.textures, logicalKey, texKey);
        this.reportTextureMetrics();
      }
    });
    this.load.once('loaderror', (file: { key: string }) => {
      if (file?.key === texKey) {
        this.loadingKeys.delete(texKey);
        this.failedKeys.add(texKey);
        this.textureCache.recordFailure();
        this.reportTextureMetrics();
      }
    });
    if (!this.load.isLoading()) {
      this.load.start();
    }
  }

  private preloadPlayerFacingSequence(): void {
    const facing = this.playerFacing;
    for (let i = 0; i < 4; i += 1) {
      this.ensureAssetTexture(`characters/hsiabo/chibi/${facing}/idle_0${i}.png`, 110, 110, () => {}, true);
    }
    for (let i = 0; i < 6; i += 1) {
      this.ensureAssetTexture(`characters/hsiabo/chibi/${facing}/walk_0${i}.png`, 110, 110, () => {}, true);
    }
  }

  private reportTextureMetrics(): void {
    const metrics = this.textureCache.getMetrics();
    useGameStore.getState().setPhaserTextureStats(metrics);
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

    const npcs = getNpcSchedules(gs).filter((n) => n.mapId === this.currentMapId && n.cell);
    const hitNpc = npcs.find((n) => n.cell![0] === col && n.cell![1] === row);
    if (hitNpc && hitNpc.cell) {
      const adj = getNearestWalkableCell(map, hitNpc.cell[0], hitNpc.cell[1], this.playerCell[0], this.playerCell[1]);
      if (adj) {
        this.pendingAction = { kind: 'npc', id: hitNpc.characterId, label: hitNpc.displayName };
        this.startPathTo(adj);
        return;
      }
    }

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
    this.activePath = findGridPath(map, this.playerCell, goal, this.getBlockedNpcCells());
    this.drawPathPreview();
  }

  private drawPathPreview(): void {
    this.pathGraphics.clear();
    if (this.activePath.length === 0) return;
    this.pathGraphics.fillStyle(0xe5a9bd, 0.7);
    for (const [c, r] of this.activePath) {
      const { x, y } = isoToScreen(c, r);
      this.pathGraphics.fillCircle(x, y, 4.5);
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

  public forceRecoverVisuals(): void {
    this.syncFromStore(true);
  }

  private syncFromStore(forceRebuild = false): void {
    const store = useGameStore.getState();
    const gs = store.gameState;
    if (!gs) return;

    const theme = resolvePresentationTheme(
      gs.virtualMinute,
      gs.inJapan,
      store.accountMeta.settings.presentationThemeMode ?? 'follow_time'
    );
    const themeKey = `${theme.timeTheme}:${theme.colorMode}`;
    const cameraKey = `${store.cameraMode}:${store.cameraZoomOffset}:${store.cameraControlTick}:${store.rightRailCollapsed}`;
    const memKey = JSON.stringify(gs.inventory.shelfPlacements);
    const devDebugKey = `${store.developerMode}:${store.showWorldDebug}`;
    const mapChanged = gs.currentMapId !== this.currentMapId;
    const assetChanged = store.assetTick !== this.currentAssetTick;
    const memChanged = memKey !== this.currentMemoryKey;
    const timeChanged = gs.virtualMinute !== this.currentMinute;
    const devChanged = devDebugKey !== this.currentDevDebugKey;
    const themeChanged = themeKey !== this.currentThemeKey;
    const cameraChanged = cameraKey !== this.currentCameraKey;
    const modalRecovered = store.worldRenderTick !== this.currentWorldRenderTick;
    const missingSceneObjects = Boolean(this.currentMapId && this.sceneObjects.length === 0);

    if (mapChanged) {
      this.playerCell = [...gs.playerCell] as [number, number];
      this.playerFacing = gs.playerFacing;
      this.activePath = [];
      this.pendingAction = null;
    }

    const activeMap = ENRICHED_MAPS[gs.currentMapId] ?? ENRICHED_MAPS.bedroom;
    const showDebug = store.developerMode && store.showWorldDebug;
    this.playerLabel.setVisible(showDebug);

    if (forceRebuild || mapChanged || assetChanged || memChanged || devChanged || missingSceneObjects) {
      const t0 = performance.now();
      this.currentMapId = gs.currentMapId;
      this.currentAssetTick = store.assetTick;
      this.currentMemoryKey = memKey;
      this.currentDevDebugKey = devDebugKey;
      this.currentThemeKey = themeKey;
      this.currentCameraKey = cameraKey;
      this.currentWorldRenderTick = store.worldRenderTick;
      this.activeSceneTextureKeys.clear();
      this.rebuildMapVisuals(activeMap, theme);
      this.syncNpcs(forceRebuild || assetChanged);
      this.preloadPlayerFacingSequence();
      const isMobile = this.getViewportTier() === 'mobile';
      const keepKeys = new Set(this.activeSceneTextureKeys);
      if (this.playerSprite?.texture?.key) keepKeys.add(this.playerSprite.texture.key);
      this.textureCache.evictUnused(this.textures, this.currentMapId, keepKeys, {
        maxTextures: isMobile ? 24 : 48,
        maxDecodedBytes: isMobile ? 16 * 1024 * 1024 : 32 * 1024 * 1024
      });
      this.lastSceneTransitionMs = Number((performance.now() - t0).toFixed(2));
      this.reportTextureMetrics();
    } else {
      if (timeChanged) {
        this.syncNpcs();
      }
      if (themeChanged) {
        this.currentThemeKey = themeKey;
        this.applyWorldThemeLighting(activeMap, theme);
      }
      if (cameraChanged || modalRecovered) {
        this.currentCameraKey = cameraKey;
        this.currentWorldRenderTick = store.worldRenderTick;
        this.applyCameraMode();
        this.syncNpcs();
      }
    }

    this.currentMinute = gs.virtualMinute;
    this.updatePlayerVisualPosition();
    this.updateNearbyPrompt();
    this.syncDebugSnapshot(theme);
  }

  private syncDebugSnapshot(theme?: ResolvedPresentationTheme): void {
    const store = useGameStore.getState();
    const gs = store.gameState;
    const resolvedTheme =
      theme ??
      resolvePresentationTheme(
        gs?.virtualMinute ?? 420,
        gs?.inJapan ?? false,
        store.accountMeta.settings.presentationThemeMode ?? 'follow_time'
      );
    if (typeof window !== 'undefined') {
      const cacheMetrics = this.textureCache.getMetrics();
      const currentPose = this.isMoving ? `walk_0${this.walkFrame % 6}` : `idle_0${this.idleFrame % 4}`;
      (window as unknown as Record<string, unknown>).__HSIABO_WORLD_DEBUG__ = {
        instanceId: this.instanceId,
        mapId: this.currentMapId,
        playerCell: [...this.playerCell],
        facing: this.playerFacing,
        playerAnchor: [0.5, 0.875],
        playerAnimState: currentPose,
        isMoving: this.isMoving,
        textureCount: cacheMetrics.count,
        estimatedDecodedTextureBytes: cacheMetrics.estimatedDecodedBytes,
        estimatedDecodedTextureMb: cacheMetrics.estimatedDecodedMb,
        cacheHits: cacheMetrics.cacheHits,
        cacheMisses: cacheMetrics.cacheMisses,
        evictions: cacheMetrics.evictions,
        lastSceneTransitionMs: this.lastSceneTransitionMs,
        viewportTier: this.getViewportTier(),
        cameraMode: store.cameraMode,
        effectiveCameraMode: this.effectiveCameraMode,
        zoom: Number(this.cameras.main.zoom.toFixed(2)),
        timePhase: resolvedTheme.timeTheme,
        colorMode: resolvedTheme.colorMode
      };
    }
  }

  private applyWorldThemeLighting(map: EnrichedMapData, theme: ResolvedPresentationTheme): void {
    this.cameras.main.setBackgroundColor(theme.world.canvasBg);
    this.ambientTintOverlay.setFillStyle(
      theme.world.ambientTintColor,
      theme.world.ambientTintAlpha
    );
    this.windowBeamGraphics.clear();
    if (!INDOOR_MAPS.has(map.id)) return;
    const [cols] = map.size;
    const winCenter = isoToScreen(Math.min(cols - 3, 6), 1);
    this.windowBeamGraphics.fillStyle(theme.world.windowBeamColor, theme.world.windowBeamAlpha);
    this.windowBeamGraphics.beginPath();
    this.windowBeamGraphics.moveTo(winCenter.x - 28, winCenter.y - 14);
    this.windowBeamGraphics.lineTo(winCenter.x + 28, winCenter.y - 14);
    this.windowBeamGraphics.lineTo(winCenter.x - 10, winCenter.y + 62);
    this.windowBeamGraphics.lineTo(winCenter.x - 74, winCenter.y + 42);
    this.windowBeamGraphics.closePath();
    this.windowBeamGraphics.fillPath();
  }

  private rebuildMapVisuals(map: EnrichedMapData, theme: ResolvedPresentationTheme): void {
    for (const obj of this.sceneObjects) obj.destroy();
    this.sceneObjects = [];
    this.propHoverTags.clear();
    this.occludableProps = [];
    this.floorGraphics.clear();
    this.wallGraphics.clear();
    this.windowBeamGraphics.clear();
    this.debugGraphics.clear();
    this.pathGraphics.clear();

    const store = useGameStore.getState();
    const showDebug = store.developerMode && store.showWorldDebug;
    const [cols, rows] = map.size;
    const isIndoor = INDOOR_MAPS.has(map.id);

    // 1. Floor tiles with warm interior wood / campus stone / grass finishes
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const { x, y } = isoToScreen(c, r);
        const alt = (c + r) % 2 === 0;
        let fill = 0x5c514c;
        if (map.region === 'home') fill = alt ? 0x7c604c : 0x715644;
        else if (isIndoor && map.region === 'campus') fill = alt ? 0xd9cbb8 : 0xcfc0ac;
        else if (!isIndoor && map.region === 'campus') fill = alt ? 0x577564 : 0x4f6b5b;
        else if (map.region === 'japan') fill = alt ? 0x62667a : 0x565a6e;
        else fill = isIndoor ? (alt ? 0xcabca8 : 0xbfb09c) : alt ? 0x4f5b6b : 0x465160;

        this.floorGraphics.fillStyle(fill, 1);
        this.floorGraphics.beginPath();
        this.floorGraphics.moveTo(x, y - 16);
        this.floorGraphics.lineTo(x + 32, y);
        this.floorGraphics.lineTo(x, y + 16);
        this.floorGraphics.lineTo(x - 32, y);
        this.floorGraphics.closePath();
        this.floorGraphics.fillPath();

        // Subtle plank / tile seam
        this.floorGraphics.lineStyle(1, 0x292638, 0.14);
        this.floorGraphics.strokePath();
      }
    }

    // Drop floor thickness skirt around SE & SW edges for isometric diorama look
    const bottomCorner = isoToScreen(cols - 1, rows - 1);
    const leftCorner = isoToScreen(0, rows - 1);
    const rightCorner = isoToScreen(cols - 1, 0);
    this.floorGraphics.fillStyle(0x292638, 0.92);
    this.floorGraphics.beginPath();
    this.floorGraphics.moveTo(leftCorner.x - 32, leftCorner.y);
    this.floorGraphics.lineTo(bottomCorner.x, bottomCorner.y + 16);
    this.floorGraphics.lineTo(bottomCorner.x, bottomCorner.y + 30);
    this.floorGraphics.lineTo(leftCorner.x - 32, leftCorner.y + 14);
    this.floorGraphics.closePath();
    this.floorGraphics.fillPath();

    this.floorGraphics.fillStyle(0x1f1c2b, 0.96);
    this.floorGraphics.beginPath();
    this.floorGraphics.moveTo(bottomCorner.x, bottomCorner.y + 16);
    this.floorGraphics.lineTo(rightCorner.x + 32, rightCorner.y);
    this.floorGraphics.lineTo(rightCorner.x + 32, rightCorner.y + 14);
    this.floorGraphics.lineTo(bottomCorner.x, bottomCorner.y + 30);
    this.floorGraphics.closePath();
    this.floorGraphics.fillPath();

    // 2. Indoor architectural walls (NW & NE back walls + wainscoting + sunbeam)
    if (isIndoor) {
      const wallH = 84;
      const topC = isoToScreen(0, 0);
      const nwEnd = isoToScreen(cols - 1, 0);
      const swEnd = isoToScreen(0, rows - 1);

      const upperColor = map.region === 'home' ? 0xf5e8d6 : 0xe9e2d6;
      const lowerColor = map.region === 'home' ? 0xd9bfa5 : 0xc3cbd6;

      // Left-back wall (NW along c=0, r=0..rows-1)
      this.wallGraphics.fillStyle(upperColor, 1);
      this.wallGraphics.beginPath();
      this.wallGraphics.moveTo(topC.x, topC.y - 16 - wallH);
      this.wallGraphics.lineTo(swEnd.x - 32, swEnd.y - wallH);
      this.wallGraphics.lineTo(swEnd.x - 32, swEnd.y);
      this.wallGraphics.lineTo(topC.x, topC.y - 16);
      this.wallGraphics.closePath();
      this.wallGraphics.fillPath();
      this.wallGraphics.lineStyle(1.5, 0x292638, 0.45);
      this.wallGraphics.strokePath();

      // Wainscoting on NW wall
      this.wallGraphics.fillStyle(lowerColor, 0.95);
      this.wallGraphics.beginPath();
      this.wallGraphics.moveTo(topC.x, topC.y - 16 - 30);
      this.wallGraphics.lineTo(swEnd.x - 32, swEnd.y - 30);
      this.wallGraphics.lineTo(swEnd.x - 32, swEnd.y);
      this.wallGraphics.lineTo(topC.x, topC.y - 16);
      this.wallGraphics.closePath();
      this.wallGraphics.fillPath();

      // Right-back wall (NE along r=0, c=0..cols-1)
      this.wallGraphics.fillStyle(map.region === 'home' ? 0xeadac5 : 0xded6c8, 1);
      this.wallGraphics.beginPath();
      this.wallGraphics.moveTo(topC.x, topC.y - 16 - wallH);
      this.wallGraphics.lineTo(nwEnd.x + 32, nwEnd.y - wallH);
      this.wallGraphics.lineTo(nwEnd.x + 32, nwEnd.y);
      this.wallGraphics.lineTo(topC.x, topC.y - 16);
      this.wallGraphics.closePath();
      this.wallGraphics.fillPath();
      this.wallGraphics.lineStyle(1.5, 0x292638, 0.45);
      this.wallGraphics.strokePath();

      // Wainscoting on NE wall
      this.wallGraphics.fillStyle(lowerColor, 0.85);
      this.wallGraphics.beginPath();
      this.wallGraphics.moveTo(topC.x, topC.y - 16 - 30);
      this.wallGraphics.lineTo(nwEnd.x + 32, nwEnd.y - 30);
      this.wallGraphics.lineTo(nwEnd.x + 32, nwEnd.y);
      this.wallGraphics.lineTo(topC.x, topC.y - 16);
      this.wallGraphics.closePath();
      this.wallGraphics.fillPath();

      // Window glow beam rendered in dedicated time-of-day graphics layer
    }
    this.applyWorldThemeLighting(map, theme);

    // 3. Portals
    map.portals.forEach((p) => {
      const { x, y } = isoToScreen(p.cell[0], p.cell[1]);
      const ring = this.add
        .ellipse(x, y, 44, 22, 0x9dbcd8, 0.35)
        .setStrokeStyle(2, 0xe5a9bd)
        .setDepth(y + 1);
      const lbl = this.add
        .text(x, y - 20, `前往 ${ENRICHED_MAPS[p.to]?.labelZh ?? p.to}`, {
          fontSize: '11px',
          fontFamily: 'Noto Sans TC, sans-serif',
          fontStyle: 'bold',
          color: '#FFF7EC',
          backgroundColor: 'rgba(34, 30, 48, 0.84)',
          padding: { x: 6, y: 2 }
        })
        .setOrigin(0.5, 1)
        .setDepth(y + 2);
      this.sceneObjects.push(ring, lbl);
    });

    // 4. Furniture & Environmental Props (isometric schematics or swapped approved images)
    map.props.forEach((prop) => {
      const centerCol = prop.cell[0] + (prop.footprint[0] - 1) * 0.5;
      const centerRow = prop.cell[1] + (prop.footprint[1] - 1) * 0.5;
      const { x } = isoToScreen(centerCol, centerRow);
      const footY = isoToScreen(prop.cell[0] + prop.footprint[0] - 1, prop.cell[1] + prop.footprint[1] - 1).y;
      const resolved = store.resolveAsset(prop.assetKey);

      const kind = inferPropKind(prop.assetKey, prop.id);
      const procTexKey = ensureSchematicPropTexture(this, kind);
      const isTabletop = kind === 'pc' || kind === 'books';
      const isWallMount = kind === 'blackboard' || kind === 'window';
      const depth = isWallMount ? -850 : isTabletop ? footY + 42 : footY + 6;
      const img = this.add
        .image(x, isTabletop ? footY + 2 : footY + 14, procTexKey)
        .setOrigin(0.5, 0.88)
        .setDepth(depth);

      if (
        !isWallMount &&
        ['bookshelf', 'cabinet', 'desk', 'bed', 'robot', 'counter', 'workbench', 'teacher_desk'].includes(kind)
      ) {
        this.occludableProps.push({
          img,
          minCol: prop.cell[0],
          maxCol: prop.cell[0] + prop.footprint[0] - 1,
          minRow: prop.cell[1],
          maxRow: prop.cell[1] + prop.footprint[1] - 1,
          baseDepth: depth
        });
      }

      if (resolved.isApproved) {
        this.ensureAssetTexture(prop.assetKey, 110, 110, (texKey) => {
          if (!img.scene) return;
          img.setTexture(texKey).setDisplaySize(72, 72);
        });
      }

      this.sceneObjects.push(img);

      // Internal labels visible ONLY in Developer Mode debug overlay
      if (prop.interaction) {
        const friendly = map.interactionLabels[prop.interaction] ?? prop.id;
        const labelTxt = showDebug ? `${prop.id} (${prop.cell[0]},${prop.cell[1]})` : friendly.split('（')[0];
        const tag = this.add
          .text(x, footY - 48, labelTxt, {
            fontSize: '10px',
            fontFamily: 'Noto Sans TC, sans-serif',
            color: '#FFF7EC',
            backgroundColor: 'rgba(34, 30, 48, 0.85)',
            padding: { x: 6, y: 2 }
          })
          .setOrigin(0.5, 1)
          .setDepth(4950)
          .setVisible(showDebug);
        this.sceneObjects.push(tag);
        this.propHoverTags.set(prop.id, tag);
      }
    });

    // 5. Bedroom 20-anchor Memory Shelf Collectibles
    if (map.id === 'bedroom') {
      const gs = store.gameState;
      const placements = gs?.inventory.shelfPlacements ?? {};
      Object.entries(placements).forEach(([_anchorId, memoryId], idx) => {
        const shelfX = isoToScreen(2, 8).x - 22 + (idx % 10) * 6;
        const shelfY = isoToScreen(2, 8).y - 18 - Math.floor(idx / 10) * 12;
        const dot = this.add
          .circle(shelfX, shelfY, 3.5, 0xe5a9bd)
          .setStrokeStyle(1, 0xfff7ec)
          .setDepth(isoToScreen(2, 8).y + 25);
        this.sceneObjects.push(dot);
        this.ensureAssetTexture(`memory.${memoryId}`, 24, 24, (texKey) => {
          if (!dot.scene) return;
          const mImg = this.add
            .image(shelfX, shelfY, texKey)
            .setDisplaySize(13, 13)
            .setDepth(dot.depth + 1);
          this.sceneObjects.push(mImg);
        });
      });
    }

    // 6. Optional Developer Mode Debug Grid & Coords
    if (showDebug) {
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const { x, y } = isoToScreen(c, r);
          const blocked = isCellBlocked(map, c, r);
          this.debugGraphics.lineStyle(1, blocked ? 0xe58b88 : 0x9dbcd8, 0.65);
          this.debugGraphics.beginPath();
          this.debugGraphics.moveTo(x, y - 16);
          this.debugGraphics.lineTo(x + 32, y);
          this.debugGraphics.lineTo(x, y + 16);
          this.debugGraphics.lineTo(x - 32, y);
          this.debugGraphics.closePath();
          this.debugGraphics.strokePath();
        }
      }
      const topBanner = isoToScreen(Math.floor(cols / 2), 0);
      const dbgRoomLbl = this.add
        .text(topBanner.x, topBanner.y - 96, `[DEV] ${map.id} (${cols}x${rows})`, {
          fontSize: '12px',
          fontFamily: 'monospace',
          color: '#ffe5bc',
          backgroundColor: 'rgba(20, 16, 30, 0.9)',
          padding: { x: 8, y: 3 }
        })
        .setOrigin(0.5, 1)
        .setDepth(5000);
      this.sceneObjects.push(dbgRoomLbl);
    }

    this.applyCameraMode();
  }

  private syncNpcs(forceRefresh = false): void {
    const gs = useGameStore.getState().gameState;
    if (!gs) return;
    if (forceRefresh) {
      for (const cont of this.npcContainers.values()) {
        cont.destroy();
      }
      this.npcContainers.clear();
      this.npcSpriteMeta.clear();
    }
    const npcs = getNpcSchedules(gs).filter((n) => n.mapId === this.currentMapId && n.cell);
    const activeIds = new Set(npcs.map((n) => n.characterId));

    for (const [id, cont] of this.npcContainers.entries()) {
      if (!activeIds.has(id)) {
        cont.destroy();
        this.npcContainers.delete(id);
        this.npcSpriteMeta.delete(id);
      }
    }

    for (let idx = 0; idx < npcs.length; idx += 1) {
      const npc = npcs[idx];
      if (!npc.cell) continue;
      const { x, y } = isoToScreen(npc.cell[0], npc.cell[1]);
      let cont = this.npcContainers.get(npc.characterId);
      if (!cont) {
        const isBro = npc.characterId.startsWith('bro_');
        const shadow = this.add.ellipse(0, 2, 32, 13, 0x110d1b, 0.38);
        const pillColor = isBro ? 0x9dbcd8 : 0xb5a3d1;
        const rect = this.add.rectangle(0, -30, 24, 48, pillColor).setStrokeStyle(1.5, 0xfff7ec);
        const sprite = this.add.image(0, 6, '__DEFAULT').setOrigin(0.5, 0.875).setVisible(false);
        const label = this.add
          .text(0, -64, npc.displayName, {
            fontSize: '11px',
            fontFamily: 'Noto Sans TC, sans-serif',
            fontStyle: 'bold',
            color: '#FFF7EC',
            backgroundColor: 'rgba(34, 30, 48, 0.86)',
            padding: { x: 6, y: 2 }
          })
          .setOrigin(0.5, 1);

        cont = this.add.container(x, y, [shadow, rect, sprite, label]);
        this.npcContainers.set(npc.characterId, cont);

        const chibiCharKey = isBro ? 'npc_male_gray' : npc.characterId;
        this.npcSpriteMeta.set(npc.characterId, {
          sprite,
          rect,
          chibiCharKey,
          facing: 'se',
          phaseOffset: idx % 4
        });
        this.updateNpcIdleTexture(npc.characterId);
      }
      cont.setPosition(x, y);
      cont.setDepth(y + 12);
    }
  }

  private updateNpcIdleTexture(characterId: string): void {
    const meta = this.npcSpriteMeta.get(characterId);
    if (!meta || !meta.sprite.scene) return;
    // Mobile keeps 2-frame breathing (idle_00/idle_02) to stay well within the 24-texture GPU cap; desktop uses full 4 frames.
    const isMobile = this.getViewportTier() === 'mobile';
    const rawIdx = (this.idleFrame + meta.phaseOffset) % 4;
    const frameIdx = isMobile ? (rawIdx % 2 === 0 ? 0 : 2) : rawIdx;
    const assetKey = `characters/${meta.chibiCharKey}/chibi/${meta.facing}/idle_0${frameIdx}.png`;
    this.ensureAssetTexture(assetKey, 110, 110, (texKey) => {
      if (!meta.sprite.scene) return;
      meta.sprite.setTexture(texKey).setDisplaySize(68, 68).setVisible(true);
      meta.rect.setVisible(false);
    });
  }

  private updateAllNpcTextures(): void {
    for (const characterId of this.npcSpriteMeta.keys()) {
      this.updateNpcIdleTexture(characterId);
    }
  }

  private updatePlayerVisualPosition(): void {
    const [pc, pr] = this.playerCell;
    const { x, y } = isoToScreen(pc, pr);
    this.playerContainer.setPosition(x, y);
    const playerDepth = y + 14;
    this.playerContainer.setDepth(playerDepth);

    // Foreground occlusion fade when Hsiabo stands directly behind tall furniture
    for (const p of this.occludableProps) {
      if (!p.img.scene) continue;
      const behindProp =
        p.baseDepth > playerDepth &&
        pc >= p.minCol - 1 &&
        pc <= p.maxCol + 1 &&
        pr >= p.minRow - 2 &&
        pr <= p.maxRow + 1;
      p.img.setAlpha(behindProp ? 0.46 : 1);
    }

    this.updatePlayerTexture();
  }

  private updatePlayerTexture(): void {
    const pose = this.isMoving ? `walk_0${this.walkFrame % 6}` : `idle_0${this.idleFrame % 4}`;
    const key = `characters/hsiabo/chibi/${this.playerFacing}/${pose}.png`;
    this.ensureAssetTexture(
      key,
      110,
      110,
      (texKey) => {
        if (!this.playerSprite.scene) return;
        this.playerSprite.setTexture(texKey).setOrigin(0.5, 0.875).setDisplaySize(70, 70).setVisible(true);
        this.playerFallbackBody.setVisible(false);
      },
      true
    );
  }

  private applyCameraMode(): void {
    const map = ENRICHED_MAPS[this.currentMapId];
    if (!map) return;
    const cam = this.cameras.main;
    const store = useGameStore.getState();
    const [cols, rows] = map.size;
    const isIndoor = INDOOR_MAPS.has(map.id);
    const wallPad = isIndoor ? 102 : 40;

    const top = isoToScreen(0, 0).y - wallPad;
    const bottom = isoToScreen(cols - 1, rows - 1).y + 42;
    const left = isoToScreen(0, rows - 1).x - 42;
    const right = isoToScreen(cols - 1, 0).x + 42;
    const mapW = right - left;
    const mapH = bottom - top;

    const w = this.scale.width;
    const h = this.scale.height;
    const isMobilePortrait = w <= 767 && h >= w;
    const isMobileLandscape = h <= 500 && w > h;

    const rightReserve = isMobilePortrait ? 0 : isMobileLandscape ? 58 : store.rightRailCollapsed ? 60 : 88;
    const topReserve = isMobilePortrait ? 86 : isMobileLandscape ? 48 : 88;
    const bottomReserve = isMobilePortrait ? 72 : isMobileLandscape ? 16 : 64;
    const usableW = Math.max(220, w - rightReserve - 24);
    const usableH = Math.max(180, h - topReserve - bottomReserve);

    const effectiveMode: 'follow' | 'overview' =
      store.cameraMode === 'follow'
        ? 'follow'
        : store.cameraMode === 'overview'
        ? 'overview'
        : isMobilePortrait || map.camera === 'follow'
        ? 'follow'
        : 'overview';
    this.effectiveCameraMode = effectiveMode;

    // Map-specific camera bounds with generous margin for centered framing
    cam.setBounds(left - 220, top - 160, mapW + 440, mapH + 320);

    if (effectiveMode === 'overview') {
      cam.stopFollow();
      cam.setFollowOffset(0, 0);
      const zoomX = usableW / mapW;
      const zoomY = usableH / mapH;
      const baseFit = Phaser.Math.Clamp(Math.min(zoomX, zoomY), 0.38, 1.32);
      const targetZoom = Phaser.Math.Clamp(baseFit + store.cameraZoomOffset, 0.36, 1.85);
      cam.setZoom(targetZoom);
      const worldOffsetX = (rightReserve / 2) / targetZoom;
      const worldOffsetY = ((bottomReserve - topReserve) / 2) / targetZoom;
      cam.centerOn((left + right) / 2 + worldOffsetX, (top + bottom) / 2 + worldOffsetY);
    } else {
      const baseFollowZoom = isMobilePortrait ? 1.12 : isMobileLandscape ? 0.92 : 1.05;
      const targetZoom = Phaser.Math.Clamp(baseFollowZoom + store.cameraZoomOffset, 0.55, 1.85);
      cam.setZoom(targetZoom);
      const offsetX = -(rightReserve / 2) / targetZoom;
      const offsetY = ((topReserve - bottomReserve) / 2) / targetZoom;
      cam.setFollowOffset(offsetX, offsetY);
      cam.startFollow(this.playerContainer, true, 0.14, 0.14);
    }
  }

  private updateNearbyPrompt(): void {
    const map = ENRICHED_MAPS[this.currentMapId];
    const store = useGameStore.getState();
    const gs = store.gameState;
    if (!map || !gs) return;

    const showDebug = store.developerMode && store.showWorldDebug;
    const [pc, pr] = this.playerCell;

    for (const [, tag] of this.propHoverTags.entries()) {
      tag.setVisible(showDebug);
    }

    type NearbyTarget = {
      kind: 'npc' | 'prop' | 'portal';
      id: string;
      label: string;
      interactionType?: string;
    };
    let next: NearbyTarget | null = null;
    let ringCell: [number, number] | null = null;

    const facingOffset: Record<Facing, [number, number]> = {
      se: [1, 0],
      nw: [-1, 0],
      sw: [0, 1],
      ne: [0, -1]
    };
    const [fc, fr] = facingOffset[this.playerFacing];
    const npcsInRange = getNpcSchedules(gs)
      .filter(
        (n) =>
          n.mapId === this.currentMapId &&
          n.cell &&
          Math.abs(n.cell[0] - pc) + Math.abs(n.cell[1] - pr) <= 2
      )
      .sort((a, b) => {
        const da = Math.abs(a.cell![0] - pc) + Math.abs(a.cell![1] - pr);
        const db = Math.abs(b.cell![0] - pc) + Math.abs(b.cell![1] - pr);
        if (da !== db) return da - db;
        const fa = a.cell![0] === pc + fc && a.cell![1] === pr + fr ? 0 : 1;
        const fb = b.cell![0] === pc + fc && b.cell![1] === pr + fr ? 0 : 1;
        if (fa !== fb) return fa - fb;
        const ca = a.characterId.startsWith('bro_') ? 1 : 0;
        const cb = b.characterId.startsWith('bro_') ? 1 : 0;
        if (ca !== cb) return ca - cb;
        return a.characterId.localeCompare(b.characterId);
      });
    const nearNpc = npcsInRange[0];
    if (nearNpc) {
      next = { kind: 'npc', id: nearNpc.characterId, label: `與 ${nearNpc.displayName} 對話` };
      ringCell = nearNpc.cell;
    } else {
      const nearPortal = map.portals.find(
        (p) => Math.abs(p.cell[0] - pc) + Math.abs(p.cell[1] - pr) <= 2
      );
      if (nearPortal) {
        next = {
          kind: 'portal',
          id: nearPortal.to,
          label: `前往 ${ENRICHED_MAPS[nearPortal.to]?.labelZh ?? nearPortal.to}`
        };
        ringCell = nearPortal.cell;
      } else {
        const nearProp = map.props.find((p) => {
          if (!p.interaction) return false;
          return Math.abs(p.cell[0] - pc) + Math.abs(p.cell[1] - pr) <= 2;
        });
        if (nearProp && nearProp.interaction) {
          next = {
            kind: 'prop',
            id: nearProp.id,
            label: map.interactionLabels[nearProp.interaction] ?? nearProp.id,
            interactionType: nearProp.interaction
          };
          ringCell = nearProp.cell;
        }
      }
    }

    if (ringCell) {
      const pt = isoToScreen(ringCell[0], ringCell[1]);
      this.proximityRing.setPosition(pt.x, pt.y).setDepth(pt.y + 3).setVisible(true);
    } else {
      this.proximityRing.setVisible(false);
    }

    const prev = store.nearbyInteraction;
    if (prev?.kind !== next?.kind || prev?.id !== next?.id || prev?.label !== next?.label) {
      store.setNearbyInteraction(next);
    }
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

    this.animTimerMs += delta;
    if (this.animTimerMs >= 180) {
      this.animTimerMs = 0;
      if (this.isMoving) {
        this.walkFrame = (this.walkFrame + 1) % 6;
      } else {
        this.idleFrame = (this.idleFrame + 1) % 4;
        this.updateAllNpcTextures();
      }
      this.updatePlayerTexture();
      this.syncDebugSnapshot();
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
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp') || this.keyW?.isDown || this.cursors?.up.isDown) dr = -1;
    else if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown') || this.keyS?.isDown || this.cursors?.down.isDown) dr = 1;
    else if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft') || this.keyA?.isDown || this.cursors?.left.isDown) dc = -1;
    else if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight') || this.keyD?.isDown || this.cursors?.right.isDown) dc = 1;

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
    } else if (this.isMoving) {
      this.isMoving = false;
      this.updatePlayerTexture();
      this.syncDebugSnapshot();
    }
  }

  private stepTowardCell(nc: number, nr: number, map: EnrichedMapData): void {
    const dc = nc - this.playerCell[0];
    const dr = nr - this.playerCell[1];
    const prevFacing = this.playerFacing;
    if (dc > 0) this.playerFacing = 'se';
    else if (dc < 0) this.playerFacing = 'nw';
    else if (dr > 0) this.playerFacing = 'sw';
    else if (dr < 0) this.playerFacing = 'ne';
    if (this.playerFacing !== prevFacing) {
      this.preloadPlayerFacingSequence();
    }

    const blockedNpc = this.getBlockedNpcCells().some(([c, r]) => c === nc && r === nr);
    if (isCellBlocked(map, nc, nr) || blockedNpc) {
      this.isMoving = false;
      this.activePath = [];
      this.drawPathPreview();
      this.updatePlayerTexture();
      this.syncDebugSnapshot();
      return;
    }

    this.isMoving = true;
    this.playerCell = [nc, nr];
    this.updatePlayerVisualPosition();
    useGameStore.getState().updatePlayerPosition([nc, nr], this.playerFacing);
    this.syncDebugSnapshot();

    const portal = map.portals.find((p) => p.cell[0] === nc && p.cell[1] === nr);
    if (portal && !this.pendingAction) {
      useGameStore.getState().moveToMap(portal.to, portal.spawn, true);
    }
  }
}
