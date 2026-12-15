# Hsiabo's Harem — Master Game Design Document
Pre-production 1.0

## 1. Product vision
**Born to Rizz. Forced to Annotate. Destined to Book.**
單人網頁 School Life RPG × Galgame。玩家扮演一位開朗、擅長理科、對異性卻害羞的高中生，管理他的日常、學業、友情、VEX、HSR 與戀愛。前期校園迷因喜劇，後期可以有真誠的情感發展。Game-first，不是管理後台。

### LOCKED decisions
- Web，桌面鍵鼠優先，手機提供替代操作。
- Isometric 2.5D Q 版探索與自主活動；重要劇情轉為全螢幕 2D Galgame；Rizz 為第一人稱 2D frame animation。
- 無限天數 Sandbox；只有行動消耗時間，不因停留、閱讀、走動或掛機推進日期。
- 約會是純 VN 分支，不另外要求移動或操作小遊戲。
- 可同時探索角色路線，有承諾衝突與行為後果；嚴重失敗有 Bad Ending。
- 中英混合，全部手寫，不使用 AI 對話或 AI API。
- 不定期零用錢、父母授權信用卡；不依賴打工，所有消費皆虛構。
- CP 由約會、重要劇情及特殊任務累積。非性化、適齡浪漫事件；角色可以拒絕，點數不能買同意。
- 日系動漫美術，BGM/環境音/音效/文字音；不要求真人配音。
- 七位主要虛構化人物；Silver Wolf、Sparkle 只在 HSR 夢境出現，不是現實路線。Karina、Alya 暫不列入 scope（原手稿有列名，後續未定）。

## 2. Core loop
探索 → 上課/活動 → 取得 Rizz → 對話與角色事件 → 發出邀約 → Galgame 約會 → 累積角色 CP → 解鎖事件、友情或戀愛結局。學業、VEX、睡眠、金錢與友情與此並行，不能靠單純刷點數跳過劇情。

## 3. Hsiabo（角色原型的虛構改編）
高中生，外貌及服裝以使用者提供的授權參考照及確認後的動漫 master 為準，不另外用文字限定五官或髮型。平常開朗、自信，與男生說話大聲、自然；面對女生變小聲、溫柔、稍害羞，常抓頭，但不是無法正常對話。理科強、文科弱；公開嫌別人讀書，私下讀得勤。VEX 隊長，隊員皆男，跨校交流時特別期待認識女性同好。真心想談戀愛，也被兄弟以玩笑取笑。HSR 囤星瓊、偶爾虛構 648 課金。與群組有兩次逆風爭論、退群、數月後請求重新加入的迷因，平常和平。

### Dialogue voice bible
- 高頻：🤔 🧐 🫩（手機為主）、Kill me（僅作輕微挫折中的口語誇張，勿反覆強化自傷意象）、book 瘋了（遇到讀書話題）。
- 中頻：就這樣吧、我求你了、叫！；較少：I'm here to tell you—、we dont care。
- 女生面前整體口頭禪較少；普通聊天為主，熟悉後自然增加笑話。不要將每句寫成梗，不將安靜視為無能力。
- 暫定寫作配比 80% 普通、15% 幽默、5% 重大迷因；非執行機率。重要情感段落避免硬塞梗。
- 兄弟以灰色 Avatar 表現，不建獨立戀愛路線。朋友間的原梗只用不性化、不羞辱真人的方式表現；公開版本用原創化稱呼。

## 4. Cast and world
以下路線與想法都是虛構遊戲設定，不是現實人物心理推斷。外觀以使用者提供的授權參考照片及確認的動漫 master 為準，實際美術見 02。Gia 年長但年齡未確認：戀愛路線只限設定為年齡相近且適齡的虛構角色，否則維持友情。

| ID | 角色 | 初始關係及風格 | Route / events |
|---|---|---|---|
| qvb | QVB | 同班；正式禮貌，🙂；普通友好同學 | The Meaning of 🙂：讀書、普通訊息被過度解讀、真誠溝通 |
| big_c | Big C | 同班；毒舌、玩笑式假裝喜歡（劇情設定） | Professional Hater：互相吐槽、Book Scandal、認真談話 |
| big_a | Big A | 同班；富同理心，願聽抱怨 | Someone Who Listens：Annotation、相互傾聽 |
| gia | Gia | VEX 認識，較少聯絡；健談、較成熟 | More Than Robotics：機器人交流、比賽、咖啡廳 |
| jj | JJ | VEX 認識，樂於聊天；活潑好動 | Unlimited Energy：活動、臨時邀約、雨天事件 |
| big_j | Big J | 前同學，住日本；常提問、眼神交流 | Across the Distance：視訊、問答、重逢 |
| melody | Melody | 前同學，住日本；毒舌、愛笑、HSR 好友 | One More Game：星瓊、抽卡分享、遠距友情與見面 |

同班共九名男生（Hsiabo + 八名灰色男性 NPC），其他女性學生也存在，使用灰色女性 Avatar。總班級人數未定，不自行宣稱真實數字。座位位置不重要；用每週固定種子的遊戲座位表安排三位主角之一坐後方供測驗事件，其他座位可用灰色 NPC。教室場景、VEX 團隊人數互相獨立，VEX 實際人數 TBD。

場景：家/房間、教室、走廊、圖書館、餐廳、咖啡廳、公園、電影院、商場、VEX lab、比賽會場、虛構日本城市。探索場景採 isometric 切換，約會地點使用 VN 背景。

## 5. Clock, simulation and economy
PROPOSED：起始 Day 1 Monday 07:00；每晚睡覺推進至隔天 07:00、補回 Energy 100（可依睡眠時數調整）。走動、菜單、閱讀均不耗時。自主活動只做動畫，不偷偷花資源或推進時間；玩家按確認後才提交行動。重複 action 需有日期/次數限制與唯一 transaction ID。跨午夜以顯式睡覺或結束當天確認處理，不造成卡關。

| Action | Minutes | Energy cost (draft) |
|---|---:|---:|
| 日常聊天 | 5 | 1 |
| 上課（含 Rizz） | 50 | 5 |
| Vocabulary（獨立時段） | 15 | 5 |
| 午餐 | 30 | -20（恢復） |
| Secret Book | 60 | 15 |
| HSR | 60 | 5 |
| VEX | 120 | 25 |
| 咖啡廳約會 | 90 | 15 |
| 電影約會 | 150 | 20 |
| Annotation | 60–420 | 每小時 6（暫定） |
| 休息 | 30 | -15 |

Energy 0 仍可休息/吃飯/睡覺/開選單。作業可分段完成；不得把玩家鎖進無法恢復的狀態。考試已算入某堂課時不能重複扣時間。

金錢暫定：初始現金 NT$1,800，信用卡每月授權預算 NT$5,000，初始消費 0（教學可用例子）。零用錢不定期由事件發放，例如間隔 7–14 遊戲日、NT$500–1,500；使用 seed，讀檔不重抽。信用卡僅為家長允許的虛構購物資源，消費計入當月；月初依規則重置預算，超支前拒絕交易，近額度觸發家長訊息，非真實債務。無真實金流。金額及限制可配置。

## 6. Shared state and relationships
主角資源：Rizz（共用貨幣）、Energy、Stress、現金、當月刷卡、STEM/English Vocabulary/English Literature 成績、Book Reputation、VEX readiness/morale、Stellar Jade（虛構）、Aura（迷因紀錄）。不要所有值都擠進 HUD。

角色各自：Affection、Trust、Familiarity、Awkwardness（0–100），CP（整數非負）、stage、flags。Comfort 由 Familiarity、Trust 與低 Awkwardness 導出，不另堆冗餘存檔值。友情不必轉成戀愛。初始數值建議 0–40 按熟悉程度配置，具體由 playtest 決定，非真人情感評分。

Stage：Acquaintance → Friend → Close Friend → Mutual Interest → Dating → Relationship → Ending。每個階段需要明確雙方選擇/事件，不只數值門檻；拒絕後可尊重地維持友情。多路線前期可並行；正式承諾、雙重邀約、失約會留下 flags，具備預警、取消/道歉/和好路徑。

Rizz：上課小遊戲為主要取得方式；普通聊天免費，特殊對話花費暫定 10–80。日期邀約可要求最低 Rizz（不等於扣款；接受後才扣指定成本），好感不是自動成功。CP 每角獨立：完成約會 +5，特別成功 +10（替代 +5），重要任務 +10，里程碑 +20，關係階段 +25；各事件一次性防刷。CP 解鎖相互同意的非性化散步、牽手、擁抱、看電影、晚安等事件與收藏圖，無性內容、無真人親密合成。先確認角色意願，再觸發事件與扣點。

## 7. Rizz Mini-game (LOCKED interaction)
2D first-person seated view, Space 按住切換視線到角色所在方向，放開回黑板/課本。用少量逐幀頭部轉動圖片；預警動作必須可看見但具挑戰性。此為虛構校園反應喜劇，不使用偷拍素材；若 NPC 表示不舒服，終止該事件，不能繼續累積分數。沒有真人監視或現實建議。手機有大型 hold control，pointer up/cancel/blur 立即 release。

State machine：FORWARD → PRE_TURN → TURNED → RETURNING → FORWARD。另有 FAKE_TURN（返回 FORWARD）。同一組素材前後播放。預警以肩頭/頭髮/側臉變化呈現，不常駐文字警告；教學模式可顯示。遊戲期間真實倒數與世界行動時鐘分開。以 animation frame timestamp/monotonic clock 判分，背景分頁暫停，重獲焦點必須重新按鍵。固定 seed 可測試。

PROPOSED：30 秒一局，安全視線 +3 Rizz/sec，PRE_TURN 正確放開 +5，連續成功倍率 1+0.1×combo（上限 1.5），失敗 -15（局內分數不低於 0），三次失誤或角色不適立即結束。結算後一次性記帳。

| Character | Avg safe time | Warning | Turned | Fake probability |
|---|---:|---:|---:|---:|
| QVB | 5.5s | 650ms | 1.6s | 10% |
| Big C | 2.8s | 350ms | 1.8s | 35% |
| Big A | 6.5s | 800ms | 1.3s | 5% |

數值暫定；每局採有界隨機，回頭不能無提示。可選 assist mode 放大預警/延長反應時間；可鍵盤自訂。遠距角色不用相同看人小遊戲：Big J 視訊問答、Melody 分享抽卡/配隊；Gia、JJ 透過 VEX 場景接觸。其他模式可用 Rizz 共用資源。

## 8. Academic system
- Vocabulary：每週 1–2 次（暫定 Wednesday），10 題/90 秒/每題 10 分。字義、拼字、同義詞、填空，實際單字表 TBD；暫時用標記為 sample 的題庫。題目不重複，選項順序用 seed，結束後顯示答案與回顧。
- Fictional cheating branch：考試期間可選 Ask person behind（一次），不提供真實作弊操作。根據 relationship、NPC personality、flags 觸發手寫分支：拒絕、考後複習、遊戲內得分事件或告知老師導致當次測驗 0；低關係值較可能告知老師，高關係也可能拒絕。暫定低於25觸發告知，75以上某些手寫分支可給一題分數；不可反覆要求。作弊失敗記錄後果；正常考試與複習是可持續選項。角色原則不等於真人實際行為。
- English Literature：以虛構化老師代稱（dev alias de_groof）；每週五可能派發 Annotation，最長 7 個遊戲小時（420 min），週一截止。小遊戲短篇閱讀、修辭選項；完成品質與成績分離。40 多分是故事梗，不是固定所有試卷結果。
- Secret Book：私下讀理科提升準備度；公開 Book Reputation 與真實準備度分開；被撞見可觸發喜劇。
- STEM：簡單數學/邏輯題（題庫 TBD）；玩家作答影響成績。每週成績表與作業期限有可恢復的警告。

## 9. Other activities
### VEX
Hsiabo 隊長、全男隊員灰色 Avatar。準備度由設計、程式、駕駛、訓練累積；比賽為虛構活動，先用簡化分數規則，日後才做完整操控。Gia/JJ 不在同班；比賽日、手機及跨校交流解鎖。玩家可在交流與隊伍責任間選擇，缺席要有通知與後果。
### HSR parody
模擬每日任務、囤星瓊、分享結果、648 虛構購買；不用複製遊戲 UI 或官方素材，無真實課金、無付費隨機機制。與 Melody 的 HSR 聊天可用手寫 VN / Discord-like 虛構 UI；不做不存在的 HSR 雙人戰鬥。睡前玩遊戲可能觸發 Silver Wolf / Sparkle 非戀愛夢境彩蛋，授權未確認時用原創替代角色及美術。
### The Boys
平常和平群聊；兩次有限的 World War 事件、退群、時間經過與請求重新加入，可透過手寫選項改變結果。暫定第一次在第 3 週後、第二次在數月後，皆須前置劇情；退出後提供私訊與和好方式，不必永遠封鎖功能。群聊成員數未確認，不等於八個全班男生。
### Japan
Big J、Melody 遠距可從初期手機解鎖。旅費暫定 NT$20,000（遊戲平衡非真實報價），需假期、作業條件及雙方確認見面；高中生旅程有家長同意/合適安排的劇情。城市 TBD，採虛構背景，不使用真人地址。解鎖街道、車站、遊戲中心等；重逢約會仍純 VN。

## 10. Dates and route outcomes
暫定場所：Library/0/60min/15 Rizz；Park/0/60/25；Cafe/350/90/40；Arcade/400/120/45；Cinema/650/150/60；Restaurant/800/120/75；Amusement Park/1200/300/100。邀約拒絕不扣整場約會費；預約成立時標記日期，開始時確認費用、時段與 Energy。角色行程和關係門檻可見。普通約會 20–40 句、3–5 選項（內容目標，非硬性每場）。場景有不同結尾。CG gallery 可解鎖後重播，不重給資源。

## 11. Endings, saves, sandbox
Route Bad Ending：嚴重或反覆破壞信任結束該路線，其他生活繼續。Global Bad Ending：長期學業崩潰等重大事件終止當前世界線，先有多次警告與恢復機會。Captain No More、Card Restricted、Forever Exile 可為子系統結局；Annotation Ending 為喜劇彩蛋。具體門檻 PROPOSED，不能一次答錯即 Game Over。
Good endings 包括友情、戀愛、Academic Weapon、VEX Champion、Hsiabo Prime；不以交女友為唯一成功。主線完結可選 Endless Life。存檔：auto + 手動 3 slots（暫定），CG/ending meta unlock 獨立於 slot；Load、New Game、Title。重播不重領獎勵。版本化遷移、損毀回復提示與匯入匯出。

## 12. Content design
Chapter 0 Duality of Hsiabo（早晨/兄弟/女同學反差）；Ch1 Just Friends；Ch2 Touch Grass；Ch3 Is This a Date?；Ch4 It's Complicated；Ch5 International Rizz；Ch6 Something Real；Endless Life。章節依事件旗標而非固定日數。每角有 6–7 milestone，至少友情/拒絕/浪漫等分支（視年齡設定）。
手寫 VN 每場用 stable ID、條件、背景、speaker、portrait/expression、dialogue、choice、effects、next、once/cooldown；不使用 eval/任意程式碼。優先寫日常而非梗串燒。語言自然混合，不強制一句中一句英。全量目標 1000+ events，非 MVP。

## 13. Release plan
Phase 0 基礎架構；Phase 1 房間與 action clock；Phase 2 校園；Phase 3 Rizz；Phase 4 VN + dates + initial routes；Phase 5 Vocabulary/Annotation/Book；Phase 6 手機、群聊與 wallet；Phase 7 VEX/Gia/JJ；Phase 8 HSR/夢境；Phase 9 Japan/Big J/Melody；Phase 10 全路線與 polish。
Vertical slice（Phase 1–6）：房間/教室/咖啡廳（走廊可作轉場），QVB/Big C/Big A，Rizz & Vocab，60–100 個短/長手寫事件、6 場約會、3 個結局、存檔/金錢，七天可循環。最小開發驗收可先用 1 個場景/角色/完整事件完成 loop，再擴至三角色。正式素材、實際題庫、完整劇本尚未完成。
