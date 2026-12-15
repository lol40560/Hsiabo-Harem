# qvb — route, daily dialogue, outings and endings

## Borrow a pen [qvb.daily.01]
Mode: vn | Trigger: interaction

qvb: 欸，你有多的黑筆嗎？
hsiabo: 有啊，這支給妳。
qvb: 謝謝，我下課再還你。
hsiabo: 不用急。
[END]

## Changed classroom [qvb.daily.02]
Mode: vn | Trigger: interaction

qvb: 下節課要去原本那間嗎？
hsiabo: 好像改到另一間了。
qvb: 喔！還好有問你。
hsiabo: 我也是剛看到通知。
[END]

## Homework reminder [qvb.daily.03]
Mode: phone | Trigger: interaction

qvb: 你知道明天作業要交哪幾頁嗎？
hsiabo: 我看一下，應該到第十二頁。
qvb: 好，謝謝你 🙂
[END]

## Beyond the Emoji [qvb.ending.romance]
Mode: vn | Trigger: ending_ready

qvb: 明天那張講義記得帶喔。
hsiabo: 知道啦。
qvb: 那明天見。
narrator: 手機晚上收到一則普通的作業提醒。
qvb: 今天回去有記得寫那題嗎？
hsiabo: 有啊，等一下傳給妳。
qvb: 好，謝謝。你也早點睡。
hsiabo: 嗯，晚安。
narrator: 這次他沒有重新打三次訊息，也沒有研究那個表情的意思。
qvb: 晚安 🙂
[END]

## Good Luck, Hsiabo [qvb.ending.friendship]
Mode: vn | Trigger: ending_ready

qvb: 欸，我把今天的筆記傳給你了。
hsiabo: 謝謝！
qvb: 不會，晚安 🙂
narrator: 幾天後，兩人在圖書館遇到。
qvb: 欸，這裡有人坐嗎？
hsiabo: 沒有啊。
qvb: 我這次要先讀英文。
hsiabo: 那我先做數學。
narrator: 兩人坐下，各自翻開課本。友情仍在繼續。
[END]

## Misread [qvb.ending.bad]
Mode: vn | Trigger: ending_ready

qvb: 我之前已經說過需要一點空間了。
hsiabo: 嗯，我知道了。抱歉。
narrator: 他不再發送新的邀約。
narrator: 一段時間後，Hsiabo 在走廊看見 QVB，沒有再主動打擾。
hsiabo: ……
narrator: 他想起之前收到的訊息，明白普通禮貌不代表允許繼續追問。
bro_01: 欸走啦，要上課了。
hsiabo: 喔，好。
narrator: 他把注意力放回自己的課程與朋友。
[END]

## A mutual decision [qvb.mutual_interest]
Mode: vn | Trigger: interaction

qvb: 欸，之前跟你出去滿開心的。
hsiabo: 我也是。
qvb: 如果你也想的話，我想再多了解你一點，不只是同學那種。
CHOICE 1: 我也想多了解彼此。
  hsiabo: 嗯，我也想。
  qvb: 好，那就慢慢來。
  [END]
CHOICE 2: 我覺得當朋友就好。
  hsiabo: 我覺得我們當朋友就滿好的。
  narrator: 兩人尊重這次談話的結果。
  [END]

## Borrowed notes [qvb.route.01]
Mode: vn | Trigger: interaction

qvb: 欸，你剛剛那題有抄到嗎？
hsiabo: 有啊，等一下。
narrator: 他翻到筆記的下一頁。
narrator: 講台上還留著上一節課的板書，值日生已經拿起板擦。
qvb: 等一下，右邊那個也有寫嗎？
hsiabo: 有，這裡。老師後來改了一個數字。
qvb: 喔，難怪我怎麼算都不一樣。
hsiabo: 我剛開始也算錯。
qvb: 真的喔？我還以為你都會。
hsiabo: 沒有啦，有些題目也是要想一下。
narrator: 她把筆記放在桌上，對照兩個版本。
qvb: 你等下還要用這本嗎？
hsiabo: 下一節不用。
qvb: 那我只抄這一小段，不會很久。
CHOICE 1: 把那一頁借給她。
  hsiabo: 這裡，老師有補一個例子。
  qvb: 喔喔，我剛剛漏掉那個。謝謝。
  [END]
CHOICE 2: 說下課再給她。
  hsiabo: 我等一下整理好再給妳。
  qvb: 好啊，不急。
  [END]

## Just a smile [qvb.route.02]
Mode: phone | Trigger: interaction

qvb: 謝謝你傳筆記給我！
narrator: 手機螢幕亮了一下。Hsiabo 已經打完 daily，原本準備關電腦。
hsiabo: 妳那題後來有算出來嗎？
qvb: 有！我把符號改掉就對了。
hsiabo: 喔喔，那就好。
qvb: 你也記得看一下明天的作業喔。
hsiabo: 蛤，明天有作業？
qvb: 老師下午有說，應該是第二頁。
narrator: Hsiabo 打開行事曆，發現那格真的有一個紅點。
hsiabo: 差點忘記了，謝謝。
qvb: 不客氣。你先忙吧。
qvb: 晚安 🙂
narrator: Hsiabo 看了一眼訊息。
CHOICE 1: 晚安！
  hsiabo: 晚安！
  narrator: 他放下手機，開始整理書包。
  [END]
CHOICE 2: 問她怎麼常用那個表情。
  hsiabo: 欸妳是不是很常用這個 emoji？
  qvb: 有嗎？哈哈，可能習慣了。
  hsiabo: 喔喔。
  [END]
CHOICE 3: 明天再回覆。
  narrator: 他把手機放到桌上，先完成剩下的事情。
  [END]

## Library seats [qvb.route.03]
Mode: vn | Trigger: interaction

qvb: 這裡有人坐嗎？
hsiabo: 沒有，妳可以坐。
qvb: 好，我想先把這章讀完。
narrator: 兩人各自打開課本。過了一會兒，QVB 指著一題。
narrator: 圖書館的空調很冷。窗邊的位置幾乎坐滿了。
qvb: 你要讀哪一科？
hsiabo: Physics，然後可能看一下英文。
qvb: 我先做數學好了。
hsiabo: 好啊。
narrator: 過了二十分鐘，兩人都沒有說話。Hsiabo 翻頁的聲音比平常還輕。
qvb: 你這本是自己的還是學校發的？
hsiabo: 自己的，之前買的。
qvb: 內容好像比我們課本詳細欸。
hsiabo: 有些例題不錯，但後面有點難。
qvb: 那等一下可以看一下嗎？
hsiabo: 可以啊。
CHOICE 1: 一起看這題。
  hsiabo: 我也是卡在這裡。等一下，應該是這個條件。
  qvb: 啊，對耶。我剛剛看反了。
  [END]
CHOICE 2: 先完成自己的部分。
  hsiabo: 我先把這個寫完，等一下再看？
  qvb: 好，我先試試看。
  [END]

## The name incident [qvb.route.04]
Mode: vn | Trigger: interaction

bro_01: QVB。
hsiabo: 你幹嘛？
qvb: 欸？你們叫我嗎？
hsiabo: 喔沒有，他在亂講。
qvb: 喔好，我以為你們要問我事情。
narrator: 她繼續往教室走。
bro_01: 你自己平常講的啊。
narrator: Bro 02 本來在找橡皮擦，聽到名字後也抬頭。
bro_02: 欸，他昨天也突然講這個。
hsiabo: 我求你了，你們不要再講了。
qvb: 你們到底在講什麼？
hsiabo: 沒事，他們在玩一個很無聊的梗。
qvb: 喔……好吧。
narrator: QVB 把剛借到的講義放進書包，沒有繼續追問。
bro_01: Anyway, 橡皮擦呢？
hsiabo: 你桌上啊。
bro_02: 喔，真的欸。
narrator: 上課鐘響了。這次沒有人再提那個名字。
hsiabo: 好了啦。
[END]

## A cafe invitation [qvb.route.05]
Mode: vn | Trigger: interaction

hsiabo: 欸，妳星期六有空嗎？
qvb: 下午應該有，怎麼了？
narrator: Hsiabo 剛看完週末的行事曆，發現星期六下午有一段空白。
qvb: 上午我有事，下午要看一下時間。
hsiabo: 喔喔，不急。
qvb: 你是想讀書還是去吃東西？
hsiabo: 都可以，我看到附近有一家店。
qvb: 你有去過嗎？
hsiabo: 沒有，朋友有提到。
qvb: 如果很遠我可能沒辦法待太晚。
hsiabo: 那就找近一點的。
narrator: 他沒有替她決定時間，先把兩個可選時段記下來。
CHOICE 1: 問她要不要去咖啡廳。
  hsiabo: 想去附近那間咖啡廳，妳有興趣嗎？
  qvb: 可以啊，我先確認一下時間，再跟你說。
  [END]
CHOICE 2: 說只是想問作業。
  hsiabo: 想問妳要不要一起準備英文。
  qvb: 喔，可以在學校啊。
  [END]

## One quiet table [qvb.route.06]
Mode: vn | Trigger: date_confirmed

narrator: 兩人到達咖啡廳。QVB 看了看菜單。
qvb: 你之前有來過嗎？
hsiabo: 沒有，第一次。
qvb: 那我們先看看有什麼。
hsiabo: 妳要喝什麼？
qvb: 應該是茶吧，我今天不太想喝咖啡。
narrator: 靠窗的桌子上有一小瓶水，外面有人牽著狗經過。
qvb: 這裡比我想像中安靜。
hsiabo: 對啊，還以為會很多人。
qvb: 你平常週末都在做什麼？
hsiabo: 有時候 VEX，有時候就待在家。
qvb: 你不是也會打遊戲？
hsiabo: 會啊，HSR。
qvb: 我不太懂那個，你們好像都在講抽卡。
hsiabo: 喔，就是收集角色之類的。
qvb: 聽起來需要很多時間。
hsiabo: 嗯，有時候會玩太久。
narrator: 飲料送上來，兩人暫時停止討論遊戲。
qvb: 你那杯看起來滿好喝的。
hsiabo: 還不錯欸。
CHOICE 1: 分享自己想點的飲料。
  hsiabo: 我可能點拿鐵。
  qvb: 喔，這家看起來滿好喝的。
  narrator: 飲料送上桌。窗外有人牽著狗走過。
  qvb: 你平常假日都在做什麼？
  hsiabo: VEX 啊，有時候打遊戲。
  qvb: 你們不是常常比賽嗎？
  hsiabo: 對，但最近還要讀書。
  qvb: 那你時間怎麼排？
  CHOICE 1: 說實話，最近有點忙。
    hsiabo: 有時候排不完，尤其英文作業。
    qvb: 那你不要全部擠在最後一天。
    narrator: 杯子逐漸見底。
    qvb: 我等一下還要回家拿東西。
    hsiabo: 喔好，那差不多了？
    qvb: 嗯，今天謝謝你。
    hsiabo: 不會，路上小心。
    [END]
  CHOICE 2: 問她假日的安排。
    hsiabo: 妳呢？平常假日都在幹嘛？
    qvb: 看情況，有時候就想待在家。
    narrator: 杯子逐漸見底。
    qvb: 我等一下還要回家拿東西。
    hsiabo: 喔好，那差不多了？
    qvb: 嗯，今天謝謝你。
    hsiabo: 不會，路上小心。
    [END]
CHOICE 2: 請她推薦。
  hsiabo: 妳平常都喝什麼茶？
  qvb: 我比較喜歡紅茶，有時候喝烏龍。
  narrator: 飲料送上桌。窗外有人牽著狗走過。
  qvb: 你平常假日都在做什麼？
  hsiabo: VEX 啊，有時候打遊戲。
  qvb: 你們不是常常比賽嗎？
  hsiabo: 對，但最近還要讀書。
  qvb: 那你時間怎麼排？
  CHOICE 1: 說實話，最近有點忙。
    hsiabo: 有時候排不完，尤其英文作業。
    qvb: 那你不要全部擠在最後一天。
    narrator: 杯子逐漸見底。
    qvb: 我等一下還要回家拿東西。
    hsiabo: 喔好，那差不多了？
    qvb: 嗯，今天謝謝你。
    hsiabo: 不會，路上小心。
    [END]
  CHOICE 2: 問她假日的安排。
    hsiabo: 妳呢？平常假日都在幹嘛？
    qvb: 看情況，有時候就想待在家。
    narrator: 杯子逐漸見底。
    qvb: 我等一下還要回家拿東西。
    hsiabo: 喔好，那差不多了？
    qvb: 嗯，今天謝謝你。
    hsiabo: 不會，路上小心。
    [END]

## No need to guess [qvb.route.07]
Mode: vn | Trigger: interaction

qvb: 你有時候回訊息是不是會想很久？
hsiabo: 有嗎？可能不知道怎麼回吧。
qvb: 其實不用每次都想很多。平常講話就好啊。
hsiabo: 喔，知道了。
qvb: 那明天見。
qvb: 像上次你傳一個訊息，後來又補了兩句，我還以為你有漏講什麼。
hsiabo: 喔，那個……只是怕我打得不清楚。
qvb: 看得懂啦。
hsiabo: 妳有時候回得很正式，我以為要很正式回。
qvb: 沒有啊，我平常就是那樣打。
narrator: Hsiabo 把原本要說的長篇解釋收回去。
hsiabo: 那我以後就正常講好了。
qvb: 對啊。你也不用每次都秒回，我上課也不會看手機。
hsiabo: 嗯，了解。
qvb: 對了，你明天那本書記得帶。
hsiabo: 好。
hsiabo: 明天見。
[END]

## An honest conversation [qvb.route.08]
Mode: vn | Trigger: interaction

qvb: 欸，你今天怎麼還沒回去？
hsiabo: 想跟妳講一下話。
qvb: 嗯，怎麼了？
narrator: 夕陽把走廊照得有點橘，教室裡只剩值日生。
qvb: 我們可以邊走邊講，不然等等校門要關了。
hsiabo: 喔，好。
qvb: 你最近好像比較敢直接問我事情了。
hsiabo: 以前真的會想太多。
qvb: 我覺得現在這樣比較自然。
hsiabo: 嗯，跟妳聊天滿開心的。
narrator: 他停了一下，沒有把沉默當成答案。
qvb: 你慢慢講就好。
hsiabo: 我想先知道妳怎麼看我們的關係。
qvb: 好，我們可以說清楚。
CHOICE 1: 在已經確認雙方有意願的前提下，提出交往。
  hsiabo: 我覺得跟妳相處滿舒服的。如果妳也想，我想試著交往看看。
  qvb: 嗯，我也有這個想法。我們慢慢來吧。
  hsiabo: 好。
  [END]
CHOICE 2: 選擇維持友情。
  hsiabo: 沒什麼，就是覺得很高興跟妳變熟了。
  qvb: 我也是啊，以後還是可以一起讀書。
  [END]

## Black pen [qvb.stage.acquaintances.01]
Mode: vn | Trigger: stage_chat

qvb: 你有多的黑筆嗎？
hsiabo: 有啊，這支可以。
qvb: 謝謝，等一下還你。
hsiabo: 好。
[END]

## Homework page [qvb.stage.acquaintances.02]
Mode: vn | Trigger: stage_chat

qvb: 欸，今天數學是寫哪一頁？
hsiabo: 應該是四十二。
qvb: 喔好，我剛好沒抄到。
hsiabo: 沒事。
[END]

## Two copies [qvb.stage.friends.01]
Mode: vn | Trigger: stage_chat

qvb: 我剛剛多印了一張講義，你要嗎？
hsiabo: 好啊，謝謝。
qvb: 不客氣，我本來就要印。
hsiabo: 那我下次幫妳印。
[END]

## Bus delay [qvb.stage.friends.02]
Mode: vn | Trigger: stage_chat

qvb: 今天校門口好像很多人。
hsiabo: 對啊，公車可能會比較慢。
qvb: 那我要先走了，明天見。
hsiabo: 明天見。
[END]

## Exam break [qvb.stage.close_friends.01]
Mode: vn | Trigger: stage_chat

qvb: 你最近是不是一直在準備考試？
hsiabo: 嗯，晚上都在讀。
qvb: 也要留時間休息喔。
hsiabo: 知道啦，謝謝。
[END]

## A different emoji [qvb.stage.close_friends.02]
Mode: vn | Trigger: stage_chat

qvb: 今天總算把報告交了！
hsiabo: 喔不錯欸。
qvb: 終於可以休息了 🙂
hsiabo: 恭喜哈哈。
[END]

## No rush [qvb.stage.mutual_interest.01]
Mode: vn | Trigger: stage_chat

qvb: 你不用特地等我，我今天比較晚。
hsiabo: 好，那我先去圖書館。
qvb: 等我有空再傳給你。
hsiabo: 好啊。
[END]

## A little invitation [qvb.stage.mutual_interest.02]
Mode: vn | Trigger: stage_chat

qvb: 下次如果有空，可以再去上次那家店。
hsiabo: 可以啊，我看一下時間。
qvb: 不急，下週也行。
hsiabo: 好。
[END]

## Different drinks [qvb.stage.dating.01]
Mode: vn | Trigger: stage_chat

qvb: 我今天可能想喝別的，不想喝咖啡。
hsiabo: 那我們去看菜單。
qvb: 嗯，你也選你自己想喝的。
hsiabo: 好啊。
[END]

## Rain check [qvb.stage.dating.02]
Mode: vn | Trigger: stage_chat

qvb: 星期六我家裡有事，可能要改時間。
hsiabo: 沒問題，那我們改天。
qvb: 謝謝你，我確定再跟你說。
hsiabo: 好。
[END]

## Quiet evening [qvb.stage.relationship.01]
Mode: vn | Trigger: stage_chat

qvb: 今天很累，可能要早點睡。
hsiabo: 好，晚安。
qvb: 晚安，明天再聊 🙂
hsiabo: 嗯，明天見。
[END]

## Shelf bookmark [qvb.stage.relationship.02]
Mode: vn | Trigger: stage_chat

qvb: 上次那個書籤你還在用喔？
hsiabo: 對啊，滿方便的。
qvb: 哈哈，那就好。
hsiabo: 謝謝妳。
[END]

## The borrowed bookmark [qvb.outing.library.01]
Mode: vn | Trigger: outing_confirmed

qvb: 你有看到那本藍色封面的書嗎？
hsiabo: 這本嗎？
qvb: 對，我剛才找了很久。
narrator: 兩人找到位置，各自讀了半小時。
qvb: 我有多一張書籤，你需要嗎？
hsiabo: 喔好，謝謝。
qvb: 下次就不用一直找讀到哪裡了。
hsiabo: 哈哈，真的。
CHOICE 1: 問她想不想交換讀書心得。
  qvb: 好啊，等我把這段看完。
  [END]
CHOICE 2: 各自安靜讀書。
  qvb: 好，我也想先把這章看完。
  [END]

## An ordinary afternoon [qvb.outing.park.01]
Mode: vn | Trigger: outing_confirmed

qvb: 這條路好像比另一邊安靜。
hsiabo: 那我們走這邊好了。
narrator: 兩人停在長椅旁，看著風吹動樹葉。
qvb: 你平常有空會出來走嗎？
hsiabo: 很少，通常都在家。
qvb: 偶爾出來走一下也不錯。
hsiabo: 嗯，今天滿舒服的。
qvb: 好，那我們慢慢走回去。
CHOICE 1: 走短路線，留時間休息。
  qvb: 好，慢慢走就好。
  [END]
CHOICE 2: 詢問她想走哪一條。
  qvb: 我想走有樹蔭的那條。
  [END]

## The ending discussion [qvb.outing.cinema.01]
Mode: vn | Trigger: outing_confirmed

qvb: 你覺得剛剛最後那段是什麼意思？
hsiabo: 我覺得他應該有改變想法。
qvb: 我以為他一開始就知道了。
hsiabo: 喔，也有可能。
narrator: 兩人邊走邊討論，不急著決定哪個解讀才對。
qvb: 這部還滿值得看的。
hsiabo: 對啊。
qvb: 票根你要留著嗎？
CHOICE 1: 分享自己不同的解讀。
  qvb: 喔，這樣想也有道理。
  [END]
CHOICE 2: 先聽她的想法。
  qvb: 我覺得前面那句台詞滿重要的。
  [END]

## Tea instead [qvb.outing.cafe.01]
Mode: vn | Trigger: outing_confirmed

qvb: 這杯茶好像比上次那杯淡一點。
hsiabo: 妳比較喜歡哪個？
qvb: 上次那杯吧。不過今天的也還好。
narrator: Hsiabo 注意到牆上有一張小卡片。
hsiabo: 那個可以拿嗎？
qvb: 應該是店家的明信片。
hsiabo: 那我拿一張好了。
qvb: 好啊，滿好看的。
CHOICE 1: 詢問她下次想喝什麼。
  qvb: 可能還是茶吧，哈哈。
  [END]
CHOICE 2: 聊聊今天看到的明信片。
  qvb: 那張圖真的滿好看的。
  [END]

## The last dumpling [qvb.outing.restaurant.01]
Mode: vn | Trigger: outing_confirmed

qvb: 最後一個你要吃嗎？
hsiabo: 妳吃就好。
qvb: 我已經飽了欸。
hsiabo: 喔，那我吃。
narrator: 兩人笑了一下，繼續聊學校附近的店。
qvb: 下次可以點少一點。
hsiabo: 好，今天真的太多。
qvb: 嗯，記一下這間店吧。
CHOICE 1: 記下份量避免下次點太多。
  qvb: 對，兩個人不用點那麼多。
  [END]
CHOICE 2: 問她最喜歡哪一道。
  qvb: 我覺得剛剛那個湯不錯。
  [END]

## Birthday wishes [birthday.qvb]
Mode: phone | Trigger: birthday_message

hsiabo: 生日快樂！
qvb: 謝謝你 🙂
hsiabo: 今天有什麼安排嗎？
qvb: 晚上跟家人吃飯，應該就這樣。
hsiabo: 好啊，玩得開心。
[END]

