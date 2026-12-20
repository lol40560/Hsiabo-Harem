import { canStartNgPlus } from '@hsiabo/game-core';
import type { AccountMeta, GameState } from '@hsiabo/game-core';
import { getDayIndex } from '@hsiabo/game-core';

export type FeatureId =
  | 'computer'
  | 'social'
  | 'calendar'
  | 'items'
  | 'wallet'
  | 'evening_free_life'
  | 'grades'
  | 'annotation'
  | 'vocab'
  | 'rizz'
  | 'vex'
  | 'vex_venue'
  | 'mun'
  | 'mun_venue'
  | 'campus_explore'
  | 'city_map'
  | 'japan_trip'
  | 'qvb_meme'
  | 'gallery'
  | 'hsiabopedia'
  | 'outings'
  | 'endings_progress'
  | 'memory_shelf'
  | 'autopilot'
  | 'ng_plus';

export interface GuideStep {
  title: string;
  body: string;
  tip?: string;
}

export interface FeatureGateDef {
  id: FeatureId;
  title: string;
  lockedHint: string;
  unlockBannerText: string;
  actionLabel?: string;
  /** Whether crossing from locked -> unlocked should show the floating unlock banner. */
  autoAnnounce?: boolean;
  /** Target modal / app to open when player clicks "立即了解" on the unlock banner. */
  targetModal?: {
    modal: 'map' | 'phone' | 'computer' | 'social' | 'items' | 'calendar' | 'wallet' | 'menu' | 'vocab' | 'rizz' | 'annotation' | 'vex';
    phoneApp?: string;
    computerApp?: string;
  };
  isUnlocked: (state: GameState, accountMeta?: AccountMeta) => boolean;
  guideSteps: GuideStep[];
}

const hasArrivedSchool = (s: GameState) =>
  Boolean(s.completedScenes['common.02']) || getDayIndex(s.virtualMinute) >= 2;

const hasEveningFreeLife = (s: GameState) =>
  Boolean(s.completedScenes['common.09']) ||
  getDayIndex(s.virtualMinute) >= 2;

export const FEATURE_GATES: Record<FeatureId, FeatureGateDef> = {
  campus_explore: {
    id: 'campus_explore',
    title: '校園自由探索',
    lockedHint: '先出門抵達學校完成到校報到，就能自由探索校園各處。',
    unlockBannerText: '已解鎖校園各教室與中庭，課餘與午休時段可以自由走動。',
    actionLabel: '查看校園地圖',
    autoAnnounce: true,
    targetModal: { modal: 'map' },
    isUnlocked: hasArrivedSchool,
    guideSteps: [
      {
        title: '自由走訪校園區域',
        body: '打開「區域地圖」即可切換到教室、圖書館、學生餐廳或校園中庭，校內移動不額外消耗通勤時間。',
        tip: '地圖預覽列會提示目前有哪些角色在場。'
      },
      {
        title: '善用午休與放學空檔',
        body: '一般課程會隨日程自動推進；遇到午休自由時間或放學後，可以先四處找同學互動再決定下一步。'
      }
    ]
  },

  calendar: {
    id: 'calendar',
    title: '學生行事曆與排程',
    lockedHint: '完成第一天到校劇情後，就會開放查看完整學期行事曆。',
    unlockBannerText: '現在可以隨時查看課表、作業截止日與約定行程。',
    actionLabel: '打開行事曆',
    autoAnnounce: false,
    targetModal: { modal: 'calendar' },
    isUnlocked: hasArrivedSchool,
    guideSteps: [
      {
        title: '掌握每日課表與重要事件',
        body: '行事曆會標示必修課程、社團練習、作業截稿與角色邀約，幫助你提前安排時間避免撞期。',
        tip: '如果行程衝突，部分邀約可在此改期或婉拒。'
      },
      {
        title: '留意截稿與出席率',
        body: '連續缺席過多課程或錯過重大作業截止日會觸發學業預警，偶爾點開確認會更安心。'
      }
    ]
  },

  social: {
    id: 'social',
    title: '人物羈絆檔案',
    lockedHint: '到校開始認識新朋友後，即可解鎖人物羈絆檔案。',
    unlockBannerText: '人物羈絆檔案已開放，可隨時查看已結識角色的近況與回憶。',
    actionLabel: '查看羈絆檔案',
    autoAnnounce: true,
    targetModal: { modal: 'social' },
    isUnlocked: (s) =>
      hasArrivedSchool(s) || (s.metCharacterIds?.length ?? 0) >= 2,
    guideSteps: [
      {
        title: '追蹤已結識的角色關係',
        body: '每一位在劇情中正式認識的角色都會收入這裡。你可以查看彼此的相處印象、目前狀態和共同回憶；關係會隨相處逐漸改變。',
        tip: '尚未結識的角色會保持鎖定，不會提前劇透。'
      },
      {
        title: '直接傳訊或約定外出',
        body: '熟悉度提升後，就能從角色檔案直接傳訊息或邀約改天出遊，推進專屬劇情。'
      }
    ]
  },

  computer: {
    id: 'computer',
    title: '個人桌機與校園筆電',
    lockedHint: '到校上課或傍晚回到房間後，即可開始使用電腦系統。',
    unlockBannerText: 'SakuraDesk 桌機與 CampusBook 校用筆電已解鎖。',
    actionLabel: '開啟電腦',
    autoAnnounce: false,
    targetModal: { modal: 'computer', computerApp: 'messages' },
    isUnlocked: (s) => hasArrivedSchool(s) || hasEveningFreeLife(s),
    guideSteps: [
      {
        title: '校內用筆電，回家用桌機',
        body: '在校園上課時段手機會收起來，這時可以用校園筆電收發訊息與整理課業；回到房間後則能使用完整桌機。',
        tip: '訊息紀錄在手機與電腦之間會即時同步。'
      },
      {
        title: '隨劇情陸續解鎖桌面軟體',
        body: '隨著學期推進，單字練習、文學標註、社團文件與《崩鐵》遊戲都會陸續在桌面上亮起。'
      }
    ]
  },

  evening_free_life: {
    id: 'evening_free_life',
    title: '傍晚自由生活（讀書／崩鐵／休息）',
    lockedHint: '先去學校完成第一天的課程，傍晚回到房間後就會開啟自由生活。',
    unlockBannerText: '自由生活已開啟！現在可以在房間讀書、玩《崩鐵》、出門或隨時休息。',
    actionLabel: '看看怎麼安排',
    autoAnnounce: true,
    isUnlocked: hasEveningFreeLife,
    guideSteps: [
      {
        title: '自由分配放學後的時間',
        body: '房間內的書桌可以自習提升能力，電腦可以遊玩《崩鐵》放鬆或處理訊息，第 2 天放學後可探索台北街區。',
        tip: '大部分活動都會消耗時間與體力，請留心右上方的體力條。'
      },
      {
        title: '體力不足就休息或就寢',
        body: '體力偏低時可以到床邊就寢睡到隔天 07:00，不僅會恢復精神，還有機會觸發特別夢境並結算今日成長。'
      }
    ]
  },

  city_map: {
    id: 'city_map',
    title: '台北街區外出',
    lockedHint: '第 2 天放學後，即可自由探索台北街區。',
    unlockBannerText: '台北街區已開放！放學或假日可以到咖啡廳、公園、商店街走走。',
    actionLabel: '打開地圖',
    autoAnnounce: false,
    targetModal: { modal: 'map' },
    isUnlocked: (s) => s.virtualMinute >= 1440 + 950,
    guideSteps: [
      {
        title: '校外休閒與約會地點',
        body: '咖啡廳、公園、電影院與商店街等地點都在台北街區，往返校外約需 20 分鐘通勤時間。',
        tip: '日後和角色約定出遊時，也會在這些地點碰面。'
      }
    ]
  },

  wallet: {
    id: 'wallet',
    title: '隨身錢包與零用金',
    lockedHint: '完成第一筆交易或進入第 2 天後解鎖。',
    unlockBannerText: '錢包功能已開放，可隨時查看現金餘額與消費明細。',
    actionLabel: '查看錢包',
    autoAnnounce: false,
    targetModal: { modal: 'wallet' },
    isUnlocked: (s) =>
      s.player.walletHistory.some(record => record.id !== 'init_cash') || getDayIndex(s.virtualMinute) >= 2,
    guideSteps: [
      {
        title: '管理零用金與模擬副卡',
        body: '吃飯、買飲料或約會出遊會優先使用現金，現金不足時可由模擬副卡支應，但副卡有每月額度上限。',
        tip: '副卡消費達 80% 會發出提醒，記得留點預算給週末約會！'
      }
    ]
  },

  items: {
    id: 'items',
    title: '回憶手札與能力紀錄',
    lockedHint: '進入第 2 天或獲得第一件紀念品後解鎖。',
    unlockBannerText: '回憶手札已解鎖，可檢視能力成長、成就與角色紀念品。',
    actionLabel: '打開手札',
    autoAnnounce: false,
    targetModal: { modal: 'items' },
    isUnlocked: (s) => s.inventory.ownedMemoryIds.length > 0 || getDayIndex(s.virtualMinute) >= 2,
    guideSteps: [
      {
        title: '收藏與能力一覽',
        body: '這裡收納你與角色互動獲得的紀念品、20 格臥室展示架、各項學科生活能力以及成就進度。',
        tip: '紀念品純屬珍貴回憶收藏，獲得後會自動陳列在房間架上。'
      }
    ]
  },

  memory_shelf: {
    id: 'memory_shelf',
    title: '臥室 20 格記憶展示架',
    lockedHint: '推進劇情並收到第一件角色紀念品後，展示架就會正式啟用。',
    unlockBannerText: '臥室記憶展示架已啟用！你收集的紀念品將陳列在房間裡。',
    actionLabel: '查看展示架',
    autoAnnounce: false,
    targetModal: { modal: 'items' },
    isUnlocked: (s) => s.inventory.ownedMemoryIds.length > 0,
    guideSteps: [
      {
        title: '專屬回憶陳列櫃',
        body: '與不同角色累積深厚羈絆後會收到專屬紀念品，它們會自動擺放到這 20 個實木架位上。'
      }
    ]
  },

  grades: {
    id: 'grades',
    title: '學期成績單',
    lockedHint: '推進校園劇情並收到第一份課堂評量回饋後解鎖。',
    unlockBannerText: '成績單已解鎖！現在可在手機上追蹤各科分數與評量紀錄。',
    actionLabel: '查看成績單',
    autoAnnounce: true,
    targetModal: { modal: 'phone', phoneApp: 'grades' },
    isUnlocked: (s) =>
      Boolean(s.completedScenes['common.05']) ||
      s.player.gradeHistory.some(record => record.id !== 'init_lit_43') ||
      getDayIndex(s.virtualMinute) >= 3,
    guideSteps: [
      {
        title: '掌握各科表現',
        body: '每次隨堂考與文學標註作業都會更新各科成績與總平均。',
        tip: '總平均若連續兩週低於 60 分會觸發學業預警，記得適時複習。'
      }
    ]
  },

  qvb_meme: {
    id: 'qvb_meme',
    title: '群組梗：突然喊 QVB',
    lockedHint: '還沒出現這個梗，多推進一點日常校園劇情看看吧！',
    unlockBannerText: '你在群組裡解鎖了神祕話題「提及 QVB」。',
    autoAnnounce: false,
    isUnlocked: (s) =>
      Boolean(s.completedScenes['common.04']) ||
      s.hsiabopedia.qvbMentions > 0 ||
      getDayIndex(s.virtualMinute) >= 3,
    guideSteps: [
      {
        title: '無厘頭群組梗',
        body: '現在你可以在男生群組裡隨時冷不防丟出一句「QVB」，累計次數會悄悄記錄在 Hsiabopedia 裡。'
      }
    ]
  },

  rizz: {
    id: 'rizz',
    title: 'Rizz 課堂觀察挑戰',
    lockedHint: '等到 Day 3 課堂反應教學劇情出現後即可解鎖。',
    unlockBannerText: '新小遊戲解鎖：Rizz 課堂觀察挑戰！現在可在教室講台練習。',
    actionLabel: '前往了解',
    autoAnnounce: true,
    targetModal: { modal: 'rizz' },
    isUnlocked: (s) => Boolean(s.completedScenes['common.07']) || getDayIndex(s.virtualMinute) > 3,
    guideSteps: [
      {
        title: '抓住提示時機放開按鍵',
        body: '按住空白鍵或畫面上的觀察按鈕，看到對方或老師準備轉身時放開。挑戰可增加魅力（Rizz），部分活動會參考這項能力；不想玩也可以跳過。',
        tip: '如果覺得節奏太緊湊，可以在系統設定開啟「無障礙寬鬆反應時間」。'
      },
      {
        title: '尊重對方狀態',
        body: '若角色顯示不想被打擾，挑戰會立刻結束；你也可以隨時選擇跳過不強求。'
      }
    ]
  },

  vocab: {
    id: 'vocab',
    title: '英文單字測驗與單字本',
    lockedHint: '等到 Day 3 第一次英文單字課開啟後即可解鎖。',
    unlockBannerText: '英文單字本與隨堂測驗已解鎖！可在教室、手機或電腦上練習。',
    actionLabel: '打開單字本',
    autoAnnounce: true,
    targetModal: { modal: 'phone', phoneApp: 'vocab' },
    isUnlocked: (s) => s.virtualMinute >= 2 * 1440 + 600 || s.vocab.quizCount > 0,
    guideSteps: [
      {
        title: '計分隨堂考 vs. 自由練習',
        body: '週三、週五的單字課會進行計分隨堂考；平時可以打開手機或電腦的「單字本」免費做 10 題不計分練習。',
        tip: '答錯的單字會自動收進錯題清單，方便考前重點複習。'
      },
      {
        title: '可隨時調整無障礙模式',
        body: '若不想被倒數計時壓迫，可在設定裡勾選「英文單字無限時」。'
      }
    ]
  },

  vex: {
    id: 'vex',
    title: 'VEX 機器人戰隊',
    lockedHint: '等到 Day 4 第一次 VEX 社團集訓劇情展開後即可解鎖。',
    unlockBannerText: 'VEX 機器人戰隊已解鎖！實驗室、手機控制台與工程文件現已開放。',
    actionLabel: '查看 VEX 控制台',
    autoAnnounce: true,
    targetModal: { modal: 'phone', phoneApp: 'vex' },
    isUnlocked: (s) =>
      getDayIndex(s.virtualMinute) >= 4 ||
      s.vexPrep.matchesPlayed > 0 ||
      s.resources.vex_readiness > 45 ||
      s.calendar.attendedEventIds.includes('d04.vex'),
    guideSteps: [
      {
        title: '每週四固定社團集訓',
        body: '每週四放學後有固定 VEX 實驗室練習，準時參加能維持團隊士氣並提升備賽準備度。',
        tip: '缺席固定練習會扣團隊士氣，記得在行事曆留意時間。'
      },
      {
        title: '多面向調校機器人',
        body: '除了到 VEX 實驗室實作與進入競技場練習，也可以在電腦「專案文件」遠端測試自動程式與整理機械筆記。'
      }
    ]
  },

  vex_venue: {
    id: 'vex_venue',
    title: 'VEX 競技會場',
    lockedHint: '等到跨校友誼賽（Day 6）相關劇情開啟後才會開放前往會場。',
    unlockBannerText: 'VEX 競技會場已在地圖上解鎖，準備迎接跨校賽事！',
    actionLabel: '查看地圖',
    autoAnnounce: false,
    targetModal: { modal: 'map' },
    isUnlocked: (s) => getDayIndex(s.virtualMinute) >= 6,
    guideSteps: [
      {
        title: '正式比賽與跨校交流',
        body: '比賽當天前往 VEX 競技會場即可參加友誼賽或區域賽，賽後也有機會認識他校夥伴！'
      }
    ]
  },

  annotation: {
    id: 'annotation',
    title: 'Annotation 文學標註作業',
    lockedHint: '等到收到文學課評語與首次標註作業派發後即可解鎖。',
    unlockBannerText: 'Annotation 文學標註工作區已解鎖！可在房間書架、圖書館或電腦分段完成。',
    actionLabel: '打開標註工作區',
    autoAnnounce: true,
    targetModal: { modal: 'annotation' },
    isUnlocked: (s) => Boolean(s.completedScenes['common.08']) || Boolean(s.annotation.activeTaskId) || getDayIndex(s.virtualMinute) > 5,
    guideSteps: [
      {
        title: '分段完成每週作業',
        body: '每週五 16:00 會派發新的 Annotation 作業，並於下週一 08:00 截止。你可以每次投入 30 或 60 分鐘分段推進。',
        tip: '不需要一次寫完，穿插在週末行程裡比較不傷體力。'
      },
      {
        title: '記得在截止前繳交',
        body: '進度達標後按下繳交就能拿到完整分數；若逾期未交會自動以部分進度並扣除遲交分數結算。'
      }
    ]
  },

  mun: {
    id: 'mun',
    title: 'MUN 模擬聯合國',
    lockedHint: '需先在週六 VEX 賽場認識 JJ 並收到她的雙人代表邀請後，才會解鎖 MUN。',
    unlockBannerText: 'MUN 模擬聯合國系統已解鎖！現在可在手機與電腦管理報名與備賽進度。',
    actionLabel: '查看 MUN 議程',
    autoAnnounce: true,
    targetModal: { modal: 'phone', phoneApp: 'mun' },
    isUnlocked: (s) =>
      Boolean(s.completedScenes['jj.route.02']) ||
      s.munState.registered ||
      s.flags['jj.mun_pending'] === true ||
      s.flags['jj.mun_accepted'] === true,
    guideSteps: [
      {
        title: '確認報名與雙人搭檔',
        body: '在截止日前決定是否報名參賽；確認報名後，手機與電腦「專案文件」都會開放立場文件與演講排練。',
        tip: '立場文件有獨立截稿日，提早寫完能大幅提升會議準備度。'
      },
      {
        title: '出席正式會議日',
        body: 'Day 20、Day 21 為正式會議日，屆時前往 MUN 會場或從手機議程即可出席並結算表現。'
      }
    ]
  },

  mun_venue: {
    id: 'mun_venue',
    title: 'MUN 模擬聯合國會場',
    lockedHint: '完成 MUN 報名並接近正式會議日期後才會開放會場。',
    unlockBannerText: 'MUN 會議會場已在地圖上解鎖！',
    autoAnnounce: false,
    targetModal: { modal: 'map' },
    isUnlocked: (s) => s.munState.registered && [20, 21].includes(getDayIndex(s.virtualMinute)),
    guideSteps: [
      {
        title: '前往會場出席議程',
        body: '會議當天移動至 MUN 會場即可進入正式雙日議程。'
      }
    ]
  },

  japan_trip: {
    id: 'japan_trip',
    title: '國際機場與日本行程',
    lockedHint: '繼續推進學期後半劇情，等到假期旅行規劃展開後即可解鎖。',
    unlockBannerText: '日本行程規劃已解鎖！現在可前往機場或地圖檢視五日之旅準備。',
    actionLabel: '打開地圖',
    autoAnnounce: true,
    targetModal: { modal: 'map' },
    isUnlocked: (s) => s.inJapan || (getDayIndex(s.virtualMinute) >= 23 && getDayIndex(s.virtualMinute) <= 37 && !s.flags.japan_trip_completed),
    guideSteps: [
      {
        title: '完成行前審核與預算安排',
        body: '前往國際機場或日本行程頁面申請家人審核並確認旅費預算，第 26–37 天 16:00–20:59 可出發，預留五天行程。',
        tip: '出發前別忘了先處理手邊快到期的作業！'
      }
    ]
  },

  gallery: {
    id: 'gallery',
    title: '回憶相簿與劇情重播',
    lockedHint: '完成更多主線劇情事件後，就會自動解鎖回憶相簿。',
    unlockBannerText: '回憶相簿已解鎖，可隨時唯讀重播已看過的劇情。',
    autoAnnounce: false,
    targetModal: { modal: 'phone', phoneApp: 'gallery' },
    isUnlocked: (s) => Boolean(s.completedScenes['common.09']) || getDayIndex(s.virtualMinute) >= 2,
    guideSteps: [
      {
        title: '隨時回顧已看過的場景',
        body: '點選任一已完成的劇情即可唯讀重播，不會影響你目前的時間線與數值進度。'
      }
    ]
  },

  hsiabopedia: {
    id: 'hsiabopedia',
    title: 'Hsiabopedia 個人日誌',
    lockedHint: '多體驗校園生活與趣事後就會自動解鎖 Hsiabopedia。',
    unlockBannerText: 'Hsiabopedia 個人日誌已解鎖，會默默紀錄你的各種日常事蹟。',
    autoAnnounce: false,
    targetModal: { modal: 'phone', phoneApp: 'hsiabopedia' },
    isUnlocked: (s) =>
      getDayIndex(s.virtualMinute) >= 2 ||
      s.hsiabopedia.qvbMentions > 0 ||
      s.hsiabopedia.secretBookMinutes > 0,
    guideSteps: [
      {
        title: '趣味隱藏紀錄本',
        body: '這裡會記錄你偷偷讀書的時數、喊過幾次 QVB、連續早睡天數等趣事，某些紀錄甚至會觸發隱藏結局！'
      }
    ]
  },

  outings: {
    id: 'outings',
    title: '約定改天外出',
    lockedHint: '第 3 天起，即可向已結識的角色發出外出邀約。',
    unlockBannerText: '現在可以從角色檔案發出外出邀約，安排週末或放學後的同行行程！',
    autoAnnounce: false,
    isUnlocked: (s) => getDayIndex(s.virtualMinute) >= 3,
    guideSteps: [
      {
        title: '挑地點、約時間',
        body: '在角色檔案點擊「約定外出」可查看可預約的地點、時長與花費；確認後行程會自動寫入行事曆。',
        tip: '越熟識的角色會開放越多專屬約會地點。'
      }
    ]
  },

  endings_progress: {
    id: 'endings_progress',
    title: '路線與結局進度',
    lockedHint: '第 7 天起，即可檢視各路線與結局進度總覽。',
    unlockBannerText: '路線與結局進度總覽已開放，可隨時追蹤攻略狀態。',
    autoAnnounce: false,
    targetModal: { modal: 'social' },
    isUnlocked: (s) => getDayIndex(s.virtualMinute) >= 7,
    guideSteps: [
      {
        title: '掌握各角色路線走向',
        body: '此頁面為唯讀進度追蹤，可確認已結識角色的關係階段與已收集的結局，不會中斷目前遊玩。'
      }
    ]
  },

  autopilot: {
    id: 'autopilot',
    title: '自動託管模式',
    lockedHint: '第 3 天起可使用自動託管模式。',
    unlockBannerText: '自動託管模式已解鎖，可讓系統協助安排日常瑣碎行程。',
    autoAnnounce: false,
    isUnlocked: (s) => getDayIndex(s.virtualMinute) >= 3,
    guideSteps: [
      {
        title: '交給系統跑日常，重要劇情自動停下',
        body: '開啟託管後可選擇重心（均衡／學業／社交／崩鐵／VEX·MUN），遇到需要你決定的劇情或邀約時會自動暫停。'
      }
    ]
  },

  ng_plus: {
    id: 'ng_plus',
    title: 'New Game+ 多周目模式',
    lockedHint: '通關任一主要結局後，即可解鎖 New Game+ 開啟全新輪迴。',
    unlockBannerText: '恭喜解鎖 New Game+！現在可保留圖鑑與成就展開新輪迴。',
    autoAnnounce: false,
    isUnlocked: (_s, meta) =>
      canStartNgPlus(meta),
    guideSteps: [
      {
        title: '保留收藏，開啟新輪迴',
        body: 'New Game+ 會保留你已收集的結局、CG 與成就，並在全新槽位展開附帶專屬對話的新時間線。'
      }
    ]
  }
};

export const AUTO_ANNOUNCE_FEATURES: FeatureId[] = (
  Object.values(FEATURE_GATES)
    .filter((def) => def.autoAnnounce)
    .map((def) => def.id)
);

export function isFeatureUnlocked(
  featureId: FeatureId,
  gameState: GameState | null,
  accountMeta?: AccountMeta,
  developerMode = false
): boolean {
  if (developerMode) return true;
  if (!gameState) return false;
  const def = FEATURE_GATES[featureId];
  if (!def) return true;
  return def.isUnlocked(gameState, accountMeta);
}

export function getPropFeatureId(interactionType: string | null | undefined): FeatureId | null {
  switch (interactionType) {
    case 'book':
    case 'hsr':
      return 'evening_free_life';
    case 'annotation':
      return 'annotation';
    case 'memories':
      return 'memory_shelf';
    case 'rizz':
      return 'rizz';
    case 'vocab':
      return 'vocab';
    case 'vex_prep':
    case 'vex_match':
      return 'vex';
    case 'mun_prep':
    case 'mun_session':
      return 'mun';
    case 'outing_spot':
      return 'outings';
    case 'japan_depart':
      return 'japan_trip';
    default:
      return null;
  }
}

export function getMapFeatureId(mapId: string, region: 'home' | 'campus' | 'city' | 'japan'): FeatureId | null {
  if (region === 'japan') return 'japan_trip';
  if (mapId === 'airport') return 'japan_trip';
  if (mapId === 'vex_lab') return 'vex';
  if (mapId === 'vex_venue') return 'vex_venue';
  if (mapId === 'mun_venue') return 'mun_venue';
  if (region === 'city') return 'city_map';
  if (region === 'campus' && mapId !== 'school_gate') return 'campus_explore';
  return null;
}
