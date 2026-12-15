import { WORLD_LAYOUTS, type WorldPortalDef, type WorldPropDef } from '@hsiabo/content';

export interface EnrichedMapData {
  id: string;
  labelZh: string;
  region: 'home' | 'campus' | 'city' | 'japan';
  size: [number, number];
  camera: 'fixed' | 'follow';
  spawn: [number, number];
  travelMenu: boolean;
  props: WorldPropDef[];
  portals: WorldPortalDef[];
  interactionLabels: Record<string, string>;
}

const MAP_LABELS: Record<string, { labelZh: string; region: EnrichedMapData['region'] }> = {
  bedroom: { labelZh: 'Hsiabo 的房間', region: 'home' },
  school_gate: { labelZh: '校門口', region: 'campus' },
  classroom: { labelZh: '教室 (G11)', region: 'campus' },
  corridor: { labelZh: '教學樓走廊', region: 'campus' },
  school_library: { labelZh: '學校圖書館', region: 'campus' },
  cafeteria: { labelZh: '學生餐廳', region: 'campus' },
  science_lab: { labelZh: '自然科學實驗室', region: 'campus' },
  english_classroom: { labelZh: '英文專科教室', region: 'campus' },
  vex_lab: { labelZh: 'VEX 機器人實驗室', region: 'campus' },
  sports_field: { labelZh: '操場與運動場', region: 'campus' },
  courtyard: { labelZh: '校園中庭', region: 'campus' },
  cafe: { labelZh: '街角咖啡廳', region: 'city' },
  park: { labelZh: '市民公園', region: 'city' },
  cinema: { labelZh: '電影院大廳', region: 'city' },
  arcade: { labelZh: '大型電玩遊樂場', region: 'city' },
  restaurant: { labelZh: '聚餐餐廳', region: 'city' },
  mall: { labelZh: '城市購物中心', region: 'city' },
  amusement_park: { labelZh: '遊樂園', region: 'city' },
  vex_venue: { labelZh: 'VEX 競技會場', region: 'city' },
  mun_venue: { labelZh: 'MUN 模擬聯合國會場', region: 'city' },
  airport: { labelZh: '國際機場', region: 'city' },
  japan_station: { labelZh: '日本車站', region: 'japan' },
  japan_street: { labelZh: '日本商店街', region: 'japan' },
  japan_riverside: { labelZh: '日本河畔步道', region: 'japan' }
};

const EXTRA_PROPS_BY_MAP: Record<string, WorldPropDef[]> = {
  bedroom: [
    { id: 'bedroom_window', assetKey: 'world/props/window.png', cell: [6, 0], footprint: [2, 1], interaction: null },
    { id: 'bedroom_chair', assetKey: 'world/props/chair.png', cell: [10, 4], footprint: [1, 1], interaction: null },
    { id: 'bedroom_bookshelf', assetKey: 'world/props/bookshelf.png', cell: [6, 2], footprint: [2, 1], interaction: 'annotation' },
    { id: 'bedroom_door', assetKey: 'world/props/door.png', cell: [0, 10], footprint: [1, 1], interaction: 'travel' }
  ],
  school_gate: [
    { id: 'gate_door', assetKey: 'world/props/door.png', cell: [12, 2], footprint: [1, 1], interaction: null },
    { id: 'gate_travel', assetKey: 'world/props/portal.png', cell: [1, 11], footprint: [1, 1], interaction: 'travel' }
  ],
  classroom: [
    { id: 'cls_blackboard', assetKey: 'world/props/blackboard.png', cell: [5, 0], footprint: [4, 1], interaction: 'class' },
    { id: 'cls_teacher_desk', assetKey: 'world/props/teacher_desk.png', cell: [6, 1], footprint: [2, 1], interaction: 'rizz' },
    { id: 'cls_vocab_books', assetKey: 'world/props/books.png', cell: [11, 2], footprint: [1, 1], interaction: 'vocab' }
  ],
  corridor: [
    { id: 'corr_locker_1', assetKey: 'world/props/cabinet.png', cell: [4, 2], footprint: [2, 1], interaction: null },
    { id: 'corr_locker_2', assetKey: 'world/props/cabinet.png', cell: [10, 2], footprint: [2, 1], interaction: null }
  ],
  school_library: [
    { id: 'lib_shelf_1', assetKey: 'world/props/bookshelf.png', cell: [3, 2], footprint: [2, 1], interaction: 'annotation' },
    { id: 'lib_shelf_2', assetKey: 'world/props/bookshelf.png', cell: [8, 2], footprint: [2, 1], interaction: 'book' },
    { id: 'lib_desk', assetKey: 'world/props/desk.png', cell: [5, 6], footprint: [3, 2], interaction: 'mun_prep' }
  ],
  cafeteria: [
    { id: 'cafe_counter', assetKey: 'world/props/counter.png', cell: [4, 2], footprint: [4, 1], interaction: 'meal' },
    { id: 'cafe_tbl_1', assetKey: 'world/props/cafe_table.png', cell: [4, 6], footprint: [2, 1], interaction: null },
    { id: 'cafe_tbl_2', assetKey: 'world/props/cafe_table.png', cell: [8, 6], footprint: [2, 1], interaction: null }
  ],
  science_lab: [
    { id: 'sci_bench', assetKey: 'world/props/workbench.png', cell: [5, 3], footprint: [3, 2], interaction: 'book' }
  ],
  english_classroom: [
    { id: 'eng_board', assetKey: 'world/props/blackboard.png', cell: [5, 0], footprint: [4, 1], interaction: 'vocab' },
    { id: 'eng_desk', assetKey: 'world/props/teacher_desk.png', cell: [6, 2], footprint: [2, 1], interaction: 'annotation' }
  ],
  vex_lab: [
    { id: 'vex_bench', assetKey: 'world/props/workbench.png', cell: [4, 2], footprint: [3, 2], interaction: 'vex_prep' },
    { id: 'vex_robot', assetKey: 'world/props/robot.png', cell: [8, 4], footprint: [2, 2], interaction: 'vex_match' }
  ],
  sports_field: [
    { id: 'field_bench', assetKey: 'world/props/cafe_chair.png', cell: [8, 8], footprint: [2, 1], interaction: 'rest' }
  ],
  courtyard: [
    { id: 'court_tree_desk', assetKey: 'world/props/cafe_table.png', cell: [10, 9], footprint: [2, 1], interaction: 'rest' }
  ],
  cafe: [
    { id: 'city_cafe_counter', assetKey: 'world/props/counter.png', cell: [5, 2], footprint: [3, 1], interaction: 'meal' },
    { id: 'city_cafe_table', assetKey: 'world/props/cafe_table.png', cell: [6, 6], footprint: [2, 1], interaction: 'outing_spot' }
  ],
  park: [
    { id: 'park_bench', assetKey: 'world/props/cafe_chair.png', cell: [6, 5], footprint: [2, 1], interaction: 'rest' }
  ],
  cinema: [
    { id: 'cinema_counter', assetKey: 'world/props/counter.png', cell: [5, 2], footprint: [3, 1], interaction: 'outing_spot' }
  ],
  arcade: [
    { id: 'arcade_cab_1', assetKey: 'world/props/pc.png', cell: [4, 3], footprint: [1, 1], interaction: 'outing_spot' },
    { id: 'arcade_cab_2', assetKey: 'world/props/pc.png', cell: [8, 3], footprint: [1, 1], interaction: 'outing_spot' }
  ],
  restaurant: [
    { id: 'rest_counter', assetKey: 'world/props/counter.png', cell: [4, 2], footprint: [3, 1], interaction: 'meal' },
    { id: 'rest_table', assetKey: 'world/props/cafe_table.png', cell: [6, 6], footprint: [2, 1], interaction: 'outing_spot' }
  ],
  mall: [
    { id: 'mall_kiosk', assetKey: 'world/props/counter.png', cell: [10, 6], footprint: [3, 1], interaction: 'travel' }
  ],
  amusement_park: [
    { id: 'amuse_gate', assetKey: 'world/props/portal.png', cell: [6, 4], footprint: [2, 1], interaction: 'outing_spot' }
  ],
  vex_venue: [
    { id: 'venue_arena', assetKey: 'world/props/robot.png', cell: [10, 8], footprint: [3, 2], interaction: 'vex_match' }
  ],
  mun_venue: [
    { id: 'mun_podium', assetKey: 'world/props/teacher_desk.png', cell: [10, 6], footprint: [3, 1], interaction: 'mun_session' }
  ],
  airport: [
    { id: 'airport_gate', assetKey: 'world/props/counter.png', cell: [6, 4], footprint: [3, 1], interaction: 'japan_depart' }
  ],
  japan_station: [
    { id: 'jp_station_gate', assetKey: 'world/props/counter.png', cell: [6, 3], footprint: [3, 1], interaction: 'travel' }
  ],
  japan_street: [
    { id: 'jp_street_shop', assetKey: 'world/props/counter.png', cell: [10, 7], footprint: [3, 1], interaction: 'meal' }
  ],
  japan_riverside: [
    { id: 'jp_river_bench', assetKey: 'world/props/cafe_chair.png', cell: [6, 6], footprint: [2, 1], interaction: 'outing_spot' }
  ]
};

const INTERACTION_LABELS: Record<string, string> = {
  sleep: '睡覺到明日 07:00',
  book: '書桌（偷偷讀書 / 自習）',
  hsr: '電腦（星旅 Astral Journey）',
  memories: '記憶展示架（20 個固定收藏位）',
  class: '上課 / 課程檢視',
  rizz: '講台（Rizz 課堂觀察練習）',
  vocab: '英文單字練習 / 隨堂測驗',
  annotation: 'Annotation 文學標註作業',
  mun_prep: 'MUN 雙人代表行前準備',
  mun_session: '出席 MUN 模擬聯合國議程',
  meal: '用餐恢復體力 (+15)',
  rest: '免費小憩恢復體力 (+15)',
  vex_prep: 'VEX 戰隊技術集訓',
  vex_match: '進入 VEX 競技場比賽',
  outing_spot: '執行今日預約約會 / 出遊',
  japan_depart: '機場出境 / 前往日本',
  travel: '前往校園與城市移動選單'
};

export const ENRICHED_MAPS: Record<string, EnrichedMapData> = Object.fromEntries(
  Object.entries(WORLD_LAYOUTS.scenes).map(([id, tpl]) => {
    const meta = MAP_LABELS[id] ?? { labelZh: id, region: 'city' as const };
    const extra = EXTRA_PROPS_BY_MAP[id] ?? [];
    const props = [...tpl.props, ...extra];
    return [
      id,
      {
        id,
        labelZh: meta.labelZh,
        region: meta.region,
        size: tpl.size,
        camera: tpl.camera,
        spawn: tpl.spawn,
        travelMenu: tpl.travelMenu,
        props,
        portals: tpl.portals,
        interactionLabels: INTERACTION_LABELS
      }
    ];
  })
);

export function isCellBlocked(map: EnrichedMapData, col: number, row: number): boolean {
  const [cols, rows] = map.size;
  if (col < 0 || row < 0 || col >= cols || row >= rows) return true;
  for (const prop of map.props) {
    const [pc, pr] = prop.cell;
    const [fw, fh] = prop.footprint;
    if (col >= pc && col < pc + fw && row >= pr && row < pr + fh) {
      return true;
    }
  }
  return false;
}

export function getNearestWalkableCell(
  map: EnrichedMapData,
  targetCol: number,
  targetRow: number,
  fromCol: number,
  fromRow: number
): [number, number] | null {
  if (!isCellBlocked(map, targetCol, targetRow)) {
    return [targetCol, targetRow];
  }
  const candidates: Array<{ cell: [number, number]; dist: number }> = [];
  for (let dc = -2; dc <= 2; dc++) {
    for (let dr = -2; dr <= 2; dr++) {
      if (dc === 0 && dr === 0) continue;
      const nc = targetCol + dc;
      const nr = targetRow + dr;
      if (!isCellBlocked(map, nc, nr)) {
        const dist = Math.abs(nc - fromCol) + Math.abs(nr - fromRow) + Math.abs(dc) + Math.abs(dr);
        candidates.push({ cell: [nc, nr], dist });
      }
    }
  }
  candidates.sort((a, b) => a.dist - b.dist);
  return candidates[0]?.cell ?? null;
}
