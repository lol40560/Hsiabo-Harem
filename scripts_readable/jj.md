# jj — route, daily dialogue, outings and endings

## Photo of a snack [jj.daily.01]
Mode: phone | Trigger: interaction

jj: 欸你看這個！！！
hsiabo: 什麼東西？
jj: 我剛剛買的甜點，超大欸！
hsiabo: 妳吃得完喔？
jj: HAHAHA 我試試看。
[END]

## Where did everyone go [jj.daily.02]
Mode: vn | Trigger: interaction

jj: 欸！我剛剛在找我朋友，結果她在另一邊。
hsiabo: 妳有找到她嗎？
jj: 有啊！然後她又叫我去買水，笑死。
[END]

## MUN reminder [jj.daily.03]
Mode: phone | Trigger: interaction

jj: 我剛剛在看一個 conference 的資料！
hsiabo: 什麼時候的？
jj: 還沒確定要不要去，我先看看 topic。
[END]

## Never a Boring Day [jj.ending.romance]
Mode: vn | Trigger: ending_ready

jj: 欸，我看到一個活動，等一下傳給你！
hsiabo: 先看日期喔。
jj: 好啦，我知道！
jj: 欸欸我又看到一個活動！
hsiabo: 等一下，先看日期。
jj: HAHAHA 好啦！
hsiabo: 星期六下午好像有空。
jj: 那等我確認一下！我還有別的事。
narrator: 兩人笑了起來。這次的行程沒有立刻塞滿整天。
[END]

## The Adventure Continues [jj.ending.friendship]
Mode: vn | Trigger: ending_ready

jj: 下次還要去玩那個合作遊戲！
hsiabo: 好啊，這次先看規則。
jj: 欸下次如果還有活動，我再問你要不要去！
hsiabo: 可以啊。
jj: 但你如果忙就先跟我講！
hsiabo: 好啦，我有在用 Calendar。
jj: 哈哈哈，進步了！
narrator: 共同活動依然開放，不以交往為條件。
[END]

## Too Many Broken Plans [jj.ending.bad]
Mode: vn | Trigger: ending_ready

jj: 欸，我們之前約好的事情已經改了好幾次，我想先不要再排新的了。
hsiabo: 好，抱歉。妳先忙自己的事情。
narrator: 行事曆上不再出現新的雙人活動。
narrator: 幾次已確認的行程未被遵守，JJ 決定暫時不再安排新活動。
hsiabo: 我了解。
narrator: 他取消尚未確認的邀約，先處理自己的行事曆。
bro_07: 下次要先確定有空再答應。
hsiabo: 嗯。
narrator: 這條關係路線結束，其他生活活動仍可繼續。
[END]

## Check the schedule [jj.mun.01]
Mode: phone | Trigger: interaction

jj: 欸你有看到我傳的時間嗎？
hsiabo: 有，我剛剛看了一下。
jj: 如果你那天有比賽就不要硬排，我們可以找別場。
CHOICE 1: 可以參加，確認搭檔。
  hsiabo: 那天可以，我們一起報吧。
  jj: YES！我先把準備資料整理給你。
  [END]
CHOICE 2: 這次時間不行。
  hsiabo: 那天真的有事情，下次吧。
  jj: 好啊，沒關係。
  [END]

## Position paper panic [jj.mun.02]
Mode: vn | Trigger: mun_prep

jj: OKAY，所以我們要先看 topic。我想先分工，不然會一起卡住。
hsiabo: 我們先把資料分類？
jj: 好啊！我可以先整理背景，你找一下可能的方案？
hsiabo: 可以。那我們最後一起對一下。
CHOICE 1: 先列清楚架構，再找資料。
  hsiabo: 先弄三個部分：問題、現有做法、提案。
  jj: 欸可以！這樣比較不會寫到一半才發現漏掉。
  [END]
CHOICE 2: 各自研究，約好稍後整合。
  hsiabo: 我們先各自找，晚點把重點合起來。
  jj: 好啊，但記得標一下資料來源！
  [END]

## Opening speech rehearsal [jj.mun.03]
Mode: vn | Trigger: mun_prep

jj: 欸你先念一次 opening speech 給我聽。
hsiabo: Honorable Chair, distinguished delegates…
narrator: 他低頭看稿，越念越快。
jj: 等一下！你講慢一點，我剛剛沒聽到後面。
hsiabo: 喔，好。
CHOICE 1: 重新練習，加入停頓。
  hsiabo: 我把重點前面停一下，再念一次。
  jj: 欸這次好多了！我也來試一下。
  [END]
CHOICE 2: 先把稿子縮短。
  hsiabo: 我覺得這段太長了，先把重複的刪掉。
  jj: 好！留時間講提案比較重要。
  [END]

## Conference morning [jj.mun.04]
Mode: vn | Trigger: mun_arrival

jj: 欸！你有帶稿子嗎？
hsiabo: 有，存在手機跟電腦裡。
jj: GOOD！我還印了一份，怕等一下沒電。
hsiabo: 喔，滿好的。
chair: Delegates, please take your seats. The committee will come to order.
jj: Okay okay，等等先看順序。
[END]

## Working together [jj.mun.05]
Mode: vn | Trigger: mun_session

chair: The floor is now open for discussion on the fictional committee's school-library accessibility proposal.
delegate: Our delegation would like to suggest a shared pilot program.
jj: 欸，我們可以把我們的方案跟他們的合起來嗎？
hsiabo: 應該可以，先問一下他們想怎麼做。
CHOICE 1: 詢問其他代表的需求，再提出折衷。
  hsiabo: Could you clarify which parts your delegation considers essential?
  delegate: We would like clear timelines and a way to evaluate the pilot.
  jj: Then perhaps we could combine our draft sections. Let's compare them.
  [END]
CHOICE 2: 先把兩份提案的差異列出來。
  hsiabo: Let's identify what we already agree on before rewriting the draft.
  jj: Yes, and then we can discuss the remaining points with the other delegates.
  [END]

## The resolution [jj.mun.06]
Mode: vn | Trigger: mun_session

jj: 欸，我們的草案差不多了，但這一條還沒講清楚誰負責。
hsiabo: 那補一個負責單位跟時間？
jj: 好啊，然後我們再給其他人看一次。
CHOICE 1: 一起檢查完整草案。
  hsiabo: 先看有沒有前後矛盾，再交。
  jj: 對！我們分開讀一次，然後一起確認。
  [END]
CHOICE 2: 請其他代表提供回饋。
  hsiabo: 我們給他們看一下，有問題現在改。
  delegate: Thank you. We have one small clarification.
  jj: Okay, let's work it out.
  [END]

## After the conference [jj.mun.07]
Mode: vn | Trigger: mun_complete

jj: 欸，終於結束了！我現在超餓。
hsiabo: 我也是，今天講好多話。
jj: 你剛剛那段其實講得滿好的欸。
hsiabo: 真的喔？我本來有點緊張。
jj: 真的啦！而且我們最後有把草案整理完。
hsiabo: 對啊，還好有先分工。
jj: 下次如果有適合的會議再一起！
hsiabo: 好啊。
[END]

## A mutual decision [jj.mutual_interest]
Mode: vn | Trigger: interaction

jj: 欸！我有個問題，但這次不是要約你參加活動。
hsiabo: 什麼？
jj: 我覺得跟你在一起滿開心的，你有沒有想過我們可以不只是朋友？
CHOICE 1: 我也想多了解彼此。
  hsiabo: 有啊，我也有想過。
  jj: OKAY，那我們先慢慢來！
  [END]
CHOICE 2: 我覺得當朋友就好。
  hsiabo: 我覺得我們當朋友就滿好的。
  narrator: 兩人尊重這次談話的結果。
  [END]

## Hello again [jj.route.01]
Mode: vn | Trigger: interaction

jj: Hiiii！欸你們今天有幾場？
hsiabo: 好像六場吧。
jj: 喔！我們剛剛跑去買東西，然後差點走錯地方，這邊真的好大。
hsiabo: 哈哈，對啊。
jj: 欸我剛剛看到一個人拿著超大的箱子，差點撞到門！
hsiabo: 這邊走道真的很小。
jj: 對啊，而且我朋友剛剛還叫我幫她拿水，我就一直跑來跑去。
hsiabo: 妳今天好忙喔。
jj: 哈哈哈，也還好啦！欸你們等一下要吃什麼？
hsiabo: 還不知道，可能便當。
jj: 我想去看看外面有沒有賣東西。
hsiabo: 可以啊，妳等一下有空再去。
narrator: 她突然想起另一件事情，又開始講起昨天的活動。
jj: 喔對，我跟你說——
jj: 你們 pit 在哪？我等一下有空去看看。
[END]

## An unexpected question [jj.route.02]
Mode: phone | Trigger: interaction

jj: 欸！你有沒有參加過 MUN？
hsiabo: 怎麼突然問這個？
jj: 因為我最近看到一個會議可以報 double delegate，然後我在找搭檔。你要不要一起？
hsiabo: 蛤，跟妳嗎？
jj: 對啊！可以先看一下 topic，不用現在就決定。
jj: 我看到報名資料寫可以兩個人一個 delegation，我覺得比自己去好玩。
hsiabo: 要講很多英文嗎？
jj: 要啊，但是可以一起準備。我們可以一個找資料，一個先寫 outline。
hsiabo: 聽起來很多東西欸。
jj: 有一點！不過我可以先把資料給你看。
hsiabo: 我最近有 VEX，還有英文作業。
jj: 喔對，先看日期啦，不然到時候撞到很麻煩。
narrator: 她傳來一個虛構會議的簡介，包含兩天的議程及文件期限。
hsiabo: 我看一下 Calendar。
jj: 好啊！你不用現在答應。
CHOICE 1: 好啊，先看會議資料。
  hsiabo: 好啊，妳把資料傳給我，我看一下。
  jj: OKAY！我等等傳給你，我們再一起討論。
  [END]
CHOICE 2: 先確認自己的行程。
  hsiabo: 我看一下 VEX 跟考試時間，可以晚點跟妳講嗎？
  jj: 可以啊，先看你有沒有空！
  [END]
CHOICE 3: 這次可能沒辦法。
  hsiabo: 我最近事情有點多，這次可能不行。
  jj: 喔好，沒關係！下次再看看。
  [END]

## Arcade challenge [jj.route.03]
Mode: vn | Trigger: date_confirmed

jj: 欸欸欸，我想玩那個！
hsiabo: 妳玩過嗎？
jj: 沒有欸，但看起來好好玩。
narrator: 遊戲開始。JJ 一邊笑一邊按按鈕。
hsiabo: 妳等等，這個不是這樣玩的。
jj: 喔！原來是這樣！
narrator: 結果她的分數超過了 Hsiabo。
jj: 欸等一下，我剛才到底按了什麼？
hsiabo: 妳按對了啊。
jj: 真的假的！那我再試一次。
narrator: 她把獎券一張一張數完，最後發現可以換一個小吊飾。
jj: 欸這個好可愛！你覺得哪個比較好？
hsiabo: 那個黃色的吧。
jj: 我也覺得！但旁邊這個也好好笑。
hsiabo: 妳慢慢選啦。
jj: 哈哈哈，好。
narrator: 兩人把遊戲時間控制在原本約定的範圍內。
CHOICE 1: 接受再玩一局。
  hsiabo: 欸，再一次。
  jj: 好啊！你這次一定可以。
  narrator: 第二台機器需要兩人配合。
  jj: 等一下，我還沒準備好！
  hsiabo: 那我等妳按。
  jj: 好了好了，開始！
  narrator: 兩人成功通過第一關，又在第二關一起輸掉。
  jj: HAHAHAHA 我們到底在幹嘛？
  hsiabo: 我們剛剛差一點就過了欸。
  CHOICE 1: 提議先休息一下。
    hsiabo: 要不要去買個喝的？
    jj: 好啊，我超渴。
    narrator: 離開時，JJ 還在講剛剛的遊戲。
    jj: 我下次還想玩那個合作的。
    hsiabo: 可以啊，下次再來。
    jj: Bye！路上小心！
    [END]
  CHOICE 2: 把最後一個代幣用完。
    hsiabo: 還剩一個，要玩哪個？
    jj: 那個！我們剛剛還沒玩過。
    narrator: 離開時，JJ 還在講剛剛的遊戲。
    jj: 我下次還想玩那個合作的。
    hsiabo: 可以啊，下次再來。
    jj: Bye！路上小心！
    [END]
CHOICE 2: 換個兩人合作的遊戲。
  hsiabo: 我們玩那個雙人的看看？
  jj: 好好好！
  narrator: 第二台機器需要兩人配合。
  jj: 等一下，我還沒準備好！
  hsiabo: 那我等妳按。
  jj: 好了好了，開始！
  narrator: 兩人成功通過第一關，又在第二關一起輸掉。
  jj: HAHAHAHA 我們到底在幹嘛？
  hsiabo: 我們剛剛差一點就過了欸。
  CHOICE 1: 提議先休息一下。
    hsiabo: 要不要去買個喝的？
    jj: 好啊，我超渴。
    narrator: 離開時，JJ 還在講剛剛的遊戲。
    jj: 我下次還想玩那個合作的。
    hsiabo: 可以啊，下次再來。
    jj: Bye！路上小心！
    [END]
  CHOICE 2: 把最後一個代幣用完。
    hsiabo: 還剩一個，要玩哪個？
    jj: 那個！我們剛剛還沒玩過。
    narrator: 離開時，JJ 還在講剛剛的遊戲。
    jj: 我下次還想玩那個合作的。
    hsiabo: 可以啊，下次再來。
    jj: Bye！路上小心！
    [END]

## Rain check [jj.route.04]
Mode: phone | Trigger: interaction

jj: 欸你看外面！下雨了欸。
jj: 我本來還想去公園，現在外面整個濕掉了。
hsiabo: 那應該不好走。
jj: 對，而且我沒帶傘。欸附近有一間商場！
hsiabo: 妳想去那裡嗎？
jj: 可以啊，或者我們改天去公園也行。
hsiabo: 我看一下今天的時間。
jj: 好，你如果有事情也不用特地趕過來。
narrator: 手機跳出天氣的遊戲內通知，原定行程需要重新確認。
hsiabo: 那我們先決定要不要改期。
jj: Okay！
hsiabo: 對啊，剛剛才開始。
jj: 那我們原本要去的地方可能不能去了。
CHOICE 1: 提議改到室內。
  hsiabo: 要不要改去室內？
  jj: 可以！那我們去看一下附近有什麼。
  [END]
CHOICE 2: 改天再約。
  hsiabo: 還是下次天氣好一點再去？
  jj: 好啊，這樣也不用一直撐傘。
  [END]

## Too many plans [jj.route.05]
Mode: vn | Trigger: interaction

jj: 欸我們等一下還可以去那邊，再去買甜點！
hsiabo: 今天行程也太多了吧。
jj: 哈哈哈，那你還有力氣嗎？
hsiabo: 有一點累了。
jj: 那坐一下啊！我也想喝水。
jj: 欸我剛剛看到那邊有拍照機欸！
hsiabo: 妳怎麼什麼都看得到。
jj: 哈哈哈，因為它超亮啊。
hsiabo: 我想先坐一下。
jj: 好啊，我也想休息一下腳。
narrator: 兩人在公共休息區找到空位。
jj: 你昨天是不是又很晚睡？
hsiabo: 有一點，作業太多了。
jj: 那今天不要排太滿啦。反正那些店又不會跑掉。
hsiabo: 嗯，下次再來也可以。
narrator: 兩人在長椅上休息，原本的行程不必全部完成。
[END]

## Talk about anything [jj.route.06]
Mode: phone | Trigger: interaction

jj: 欸我今天遇到超好笑的事，我跟你講。
jj: 我本來要去找朋友，走到教室才發現我看錯時間，然後我朋友根本還沒到。
hsiabo: 哈哈哈，那妳後來怎麼辦？
jj: 我就去買東西啊！結果回去的時候她又在找我。
jj: 然後我拿著飲料跑過去，結果她跟我說她就在原本那裡。
hsiabo: 妳們怎麼都沒有先傳訊息？
jj: 有啊！我沒看到最後一句，哈哈哈。
hsiabo: 喔，原來如此。
jj: 欸你有沒有那種看錯教室的經驗？
hsiabo: 有吧，以前走錯樓層過。
jj: 然後你有進去嗎？
hsiabo: 沒有，我看到裡面的人不對就走了。
jj: HAHAHA 還好！
narrator: 話題繼續跳到便當、電影和最近的學校活動。
hsiabo: 妳們也太剛好了吧。
[END]

## A little quieter [jj.route.07]
Mode: vn | Trigger: interaction

jj: 欸，今天不用趕下一個地方，滿舒服的。
hsiabo: 對啊，終於不用一直看時間。
jj: 哈哈哈，我是不是都排太多？
hsiabo: 有時候吧，但也滿好玩的。
jj: 那下次我排少一點！
jj: 欸其實有時候不用一直找新的地方，我覺得這樣也很好玩。
hsiabo: 對啊，可以慢慢走。
jj: 你有想去哪裡也可以跟我講，不然都是我在排。
hsiabo: 好，我下次找一下。
jj: 那要記得不要排太早！
hsiabo: 妳不是很早就起床嗎？
jj: 不代表我假日想早起啊！
narrator: 她自己先笑了起來。
hsiabo: 哈哈哈，好。
jj: 欸我們等一下去買個喝的就回去吧。
hsiabo: 好啊。
[END]

## An honest conversation [jj.route.08]
Mode: vn | Trigger: interaction

jj: 欸！今天滿好玩的欸。
hsiabo: 對啊，還好沒有排太多行程。
jj: 哈哈哈！所以你剛剛想跟我說什麼？
narrator: 今天的行程只有兩項，兩人都沒有趕時間。
jj: 我覺得這次排得很好欸，還有時間坐在這裡。
hsiabo: 對啊。
jj: 你剛剛好像有想講什麼？
hsiabo: 嗯，我覺得跟妳出去滿開心的。
jj: 我也是啊！不過你今天怎麼突然這麼正式？
hsiabo: 就是想認真講一下。
narrator: JJ 停下原本準備開始的另一個話題。
jj: 好啦，我先聽你講。
hsiabo: 我想知道我們對這段關係的想法是不是一樣。
CHOICE 1: 在已經確認雙方有意願的前提下，提出交往。
  hsiabo: 就是……我很喜歡跟妳一起出去。妳會想跟我交往看看嗎？
  jj: 欸，可以啊！但我們都要有自己的時間喔。
  hsiabo: 好啊。
  [END]
CHOICE 2: 選擇維持友情。
  hsiabo: 我覺得我們一起出去玩滿開心的，當朋友也很棒。
  jj: 對啊！下次還可以去別的地方。
  [END]

## Hello again [jj.stage.acquaintances.01]
Mode: phone | Trigger: stage_chat

jj: Hiiii！你今天有來欸！
hsiabo: 喔喔，對啊。
jj: 我剛剛繞一大圈才找到這裡！
hsiabo: 哈哈，這邊真的很大。
[END]

## Snack hunt [jj.stage.acquaintances.02]
Mode: phone | Trigger: stage_chat

jj: 欸欸，你知道哪裡有吃的嗎？
hsiabo: 外面好像有便利商店。
jj: OH 好！謝謝！
hsiabo: 不會。
[END]

## Three stories [jj.stage.friends.01]
Mode: phone | Trigger: stage_chat

jj: 我跟你說我今天有三件超好笑的事！
hsiabo: 三件喔？
jj: 對啊！等一下我先講第一件。
hsiabo: 哈哈好。
[END]

## MUN topic [jj.stage.friends.02]
Mode: phone | Trigger: stage_chat

jj: 欸我看到一個 MUN topic 滿有趣的！
hsiabo: 什麼 topic？
jj: 我等等傳給你，你有空再看！
hsiabo: 好啊。
[END]

## Speech practice [jj.stage.close_friends.01]
Mode: phone | Trigger: stage_chat

jj: 欸我剛剛練 speech 練到自己笑出來！
hsiabo: 為什麼？
jj: 我把兩句順序講反了！
hsiabo: 哈哈哈，再練一次。
[END]

## Lost time [jj.stage.close_friends.02]
Mode: phone | Trigger: stage_chat

jj: 我今天本來要做很多事，結果只做兩件。
hsiabo: 兩件也還好啊。
jj: 對欸！至少有做！
hsiabo: 嗯。
[END]

## Choose a place [jj.stage.mutual_interest.01]
Mode: phone | Trigger: stage_chat

jj: 欸你下次想去哪！不要每次都我選啦。
hsiabo: 我想一下，可能去看電影。
jj: OH 可以！看哪部？
hsiabo: 等我找一下。
[END]

## No rush today [jj.stage.mutual_interest.02]
Mode: phone | Trigger: stage_chat

jj: 今天我們不用趕時間欸！
hsiabo: 對啊，難得。
jj: 哈哈哈，那慢慢走！
hsiabo: 好。
[END]

## Two tickets [jj.stage.dating.01]
Mode: phone | Trigger: stage_chat

jj: 欸你有沒有看到那個活動？
hsiabo: 有啊，好像下週。
jj: 我想去！但先看我們有沒有空。
hsiabo: 我看一下 Calendar。
[END]

## Low battery [jj.stage.dating.02]
Mode: phone | Trigger: stage_chat

jj: 你是不是快沒電了？
hsiabo: 有一點累。
jj: 那先坐下來啊！我也想喝水。
hsiabo: 好啊。
[END]

## A lot to say [jj.stage.relationship.01]
Mode: phone | Trigger: stage_chat

jj: 欸我今天有一大堆事要跟你講！
hsiabo: 哈哈，慢慢講。
jj: 等一下我先吃飯，晚點再說！
hsiabo: 好。
[END]

## Conference flashback [jj.stage.relationship.02]
Mode: phone | Trigger: stage_chat

jj: 欸你還記得我們上次那個 motion 嗎？
hsiabo: 妳突然叫我講的那個？
jj: HAHAHA 對！
hsiabo: 我真的沒想到。
[END]

## The cooperative round [jj.outing.arcade.01]
Mode: vn | Trigger: outing_confirmed

jj: 欸欸這台可以兩個人一起玩！
hsiabo: 喔，那我們先看規則。
jj: 哈哈哈好！不然等一下又亂按。
narrator: 第一局兩人同時選錯路線。
hsiabo: 這次妳左邊我右邊。
jj: Okay！欸成功了！
hsiabo: 真的欸。
jj: 我們去換一個紀念品！
CHOICE 1: 再玩一局合作模式。
  jj: YES！這次一定更高分！
  [END]
CHOICE 2: 保留剩餘時間休息。
  jj: 好啊！我們去買水！
  [END]

## The rain finally stopped [jj.outing.park.01]
Mode: vn | Trigger: outing_confirmed

jj: 欸你看，今天終於沒有下雨！
hsiabo: 對啊，之前都沒辦法來。
jj: 我想走到那個橋再回來！
narrator: 兩人先確認返回時間。
hsiabo: 可以，應該來得及。
jj: 好！欸那邊還有一隻狗！
hsiabo: 哈哈哈。
jj: 今天滿好玩的欸！
CHOICE 1: 去橋上看看。
  jj: 好！但我們先看一下時間！
  [END]
CHOICE 2: 選短路線。
  jj: Okay！下次再走遠一點！
  [END]

## Position paper and cake [jj.outing.cafe.01]
Mode: vn | Trigger: outing_confirmed

jj: 欸我們先不要打開文件，我想吃蛋糕！
hsiabo: 今天不是說要練 speech？
jj: 那等一下再練啊，我們還有時間！
narrator: 兩人先吃點心，再用最後一段時間練習。
hsiabo: 妳剛剛那句滿順的。
jj: 真的喔！那你也講一次。
hsiabo: 好，我試一下。
jj: Nice！
CHOICE 1: 練一次 opening speech。
  jj: 好！我幫你聽哪裡卡住！
  [END]
CHOICE 2: 先把兩人的分工寫下。
  jj: 對欸，這樣比較不會忘記！
  [END]

## No spoilers [jj.outing.cinema.01]
Mode: vn | Trigger: outing_confirmed

jj: 欸你不要跟我講結局喔！
hsiabo: 我也沒看過啊。
jj: 哈哈哈我以為你看過！
narrator: 電影結束，JJ 一口氣講了三個喜歡的片段。
hsiabo: 等一下，妳剛剛不是在講第一段嗎？
jj: 喔對！我跳太快了。
hsiabo: 哈哈哈，妳慢慢講。
jj: 好啦，第一段是——
CHOICE 1: 請她從第一段慢慢講。
  jj: 哈哈哈好！我重新講一次！
  [END]
CHOICE 2: 分享自己最喜歡的一段。
  jj: OH 那個我也喜歡！
  [END]

## Three rides not six [jj.outing.amusement_park.01]
Mode: vn | Trigger: outing_confirmed

jj: 欸那個跟那個還有那個我都想玩！
hsiabo: 我們時間好像不夠。
jj: 哈哈哈，那選三個！
narrator: 兩人按照各自想玩的項目安排路線。
hsiabo: 先去排比較短的？
jj: 好！等一下還要吃東西喔。
hsiabo: 知道啦。
jj: 今天有玩到就很開心了！
CHOICE 1: 按照兩人選的三項走。
  jj: 好！還有時間就去吃東西！
  [END]
CHOICE 2: 先休息，少玩一項。
  jj: Okay！不用全部都玩到啦！
  [END]

## Birthday wishes [birthday.jj]
Mode: phone | Trigger: birthday_message

hsiabo: 生日快樂！
jj: THANK YOU！欸我今天有好多行程！
hsiabo: 哈哈哈，不要排太滿。
jj: 我有留時間啦！
hsiabo: 好，今天開心一點。
[END]

