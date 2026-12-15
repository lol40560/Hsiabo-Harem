# gia — route, daily dialogue, outings and endings

## The bus [gia.daily.01]
Mode: phone | Trigger: interaction

gia: 我今天等公車等超久，結果兩台一起來。
hsiabo: 哈哈哈，常常這樣。
gia: 對啊，而且第一台超多人，我就搭後面那台。
[END]

## Weekend food [gia.daily.02]
Mode: phone | Trigger: interaction

gia: 欸你有沒有推薦的甜點？我朋友最近一直問我。
hsiabo: 我想一下，好像有一家。
gia: 好啊，你找到再傳給我。
[END]

## A different schedule [gia.daily.03]
Mode: phone | Trigger: interaction

gia: 我今天本來想早點回家，結果又跟朋友聊到很晚。
hsiabo: 妳們聊什麼啊？
gia: 什麼都有，從學校講到放假要去哪裡。
[END]

## More Than Robotics [gia.ending.romance]
Mode: vn | Trigger: ending_ready

gia: 欸，我又找到一間想去的店。
hsiabo: 傳給我看看。
gia: 好，我跟你講，那個菜單超長。
gia: 欸我今天又發現一家店，我先存起來了。
hsiabo: 妳的清單到底有多長？
gia: 哈哈哈，不知道！反正有空再去。
hsiabo: 好啊，我下週應該有一點空。
gia: 那我們到時候確認，不用現在排。
narrator: 兩人有各自的生活，也保留了下一次見面的期待。
[END]

## See You Again [gia.ending.friendship]
Mode: vn | Trigger: ending_ready

gia: 你有空再跟我說，我們找個時間吃飯。
hsiabo: 好啊。
gia: 下次活動如果有遇到再聊啊！
hsiabo: 好啊。
gia: 喔對，我把那家店的名字傳給你了。
hsiabo: 喔，謝謝。
gia: 你去完可以跟我說好不好吃。
narrator: 兩人依然能分享生活中的小事。
[END]

## A Missed Connection [gia.ending.bad]
Mode: vn | Trigger: ending_ready

gia: 最近我想先把自己的事情處理好，先不要一直約我了。
hsiabo: 了解，妳先忙。
narrator: 他尊重了這次談話的結果。
narrator: Gia 表示最近不想安排新的見面。
hsiabo: 好，我知道了。
narrator: 他把未確認的邀約從行事曆中移除，沒有持續追問。
bro_01: Captain，明天記得集合。
hsiabo: 知道了。
narrator: 隊伍還有需要他處理的事情，生活並未停止。
[END]

## A mutual decision [gia.mutual_interest]
Mode: vn | Trigger: interaction

gia: 欸，我覺得我們後來聊的不只是比賽了。
hsiabo: 對啊。
gia: 如果你也有興趣，我想看看我們能不能再更熟一點。
CHOICE 1: 我也想多了解彼此。
  hsiabo: 嗯，可以啊。
  gia: 好，我們不用急著決定什麼。
  [END]
CHOICE 2: 我覺得當朋友就好。
  hsiabo: 我覺得我們當朋友就滿好的。
  narrator: 兩人尊重這次談話的結果。
  [END]

## Long time no see [gia.route.01]
Mode: vn | Trigger: interaction

gia: 欸，好久不見！你們今天也有來喔？
hsiabo: 對啊，早上才到。
gia: 我今天超早就起床，路上還差點睡著。
hsiabo: 妳幾點起來的？
gia: 六點多吧，然後出門才發現我忘記帶早餐。
gia: 而且我本來以為今天會很冷，帶了外套，結果裡面超熱。
hsiabo: 對啊，這邊人很多。
gia: 你們搭車過來多久？
hsiabo: 大概四十分鐘吧。
gia: 那還好。我朋友剛才傳訊息說她還在路上。
hsiabo: 喔喔。
gia: 我等一下想去附近買個東西，你知道這邊有什麼嗎？
hsiabo: 好像外面有便利商店。
gia: 真的喔，那等一下去看看。
narrator: 遠處有人喊集合，她看了一眼時間。
hsiabo: 喔，那也太早了。
[END]

## The long story [gia.route.02]
Mode: vn | Trigger: interaction

gia: 我們學校附近開了一間店，我上次跟朋友去，結果排超久，後來還是去旁邊吃。
hsiabo: 喔，那間到底賣什麼？
gia: 甜點啊，看起來很好吃。可是我們後來那間也不錯。
gia: 我們本來只想買一個蛋糕，後來菜單看了半天，差點每個都點。
hsiabo: 哈哈，那妳們最後點什麼？
gia: 一個巧克力的，還有一杯很奇怪的飲料。
hsiabo: 怎麼奇怪？
gia: 名字很好聽，喝起來就像普通汽水。
hsiabo: 喔，那也太貴。
gia: 對！所以我下次要先看別人點什麼。
narrator: Hsiabo 原本想講自己最近的比賽，發現這個話題也很有趣。
hsiabo: 我們學校附近也有一間飲料店，還不錯。
gia: 欸叫什麼？我可以存一下。
CHOICE 1: 問她後來吃了什麼。
  hsiabo: 妳們後來吃什麼？
  gia: 義大利麵！我朋友那份超大，我還幫她吃。
  [END]
CHOICE 2: 分享自己最近吃的東西。
  hsiabo: 我上次跟朋友去吃一家，等超久但還不錯。
  gia: 哪家？給我看看。
  [END]

## Different schools [gia.route.03]
Mode: phone | Trigger: interaction

gia: 你們學校最近是不是很多考試？
hsiabo: 對，然後英文有很多作業。
gia: 我們最近也一堆事情，有一天我回家才發現我忘記一個 deadline。
gia: 我本來還跟朋友約好要出門，結果那個作業晚上就要交。
hsiabo: 那真的很麻煩。
gia: 我後來先跟朋友講，改成隔天。好險她也有空。
hsiabo: 我們最近也一直有 deadline。
gia: 你會把東西記在行事曆嗎？
hsiabo: 現在會，以前都用腦袋記。
gia: 我也是後來才開始記，不然真的會忘。
hsiabo: 而且有時候是記得日期，不記得時間。
gia: 對對對，就是這個問題！
narrator: 話題轉到彼此放學後的生活。
CHOICE 1: 問她後來怎麼處理。
  hsiabo: 後來有交到嗎？
  gia: 有啊，晚上趕完，隔天超累。
  [END]
CHOICE 2: 聊聊自己的行程。
  hsiabo: 我最近也常這樣，事情全部擠在一起。
  gia: 你可以先把時間寫下來，不然真的會忘記。
  [END]

## Captain called [gia.route.04]
Mode: vn | Trigger: interaction

gia: 然後我朋友那天還——
gia: 她後來居然直接坐到終點站，我聽到的時候笑死。
hsiabo: 蛤，她沒發現喔？
gia: 沒有啊，她戴耳機。
narrator: Bro 01 手上拿著檢查清單，顯然需要隊長確認。
bro_01: 欸，現在可以過來一下嗎？
hsiabo: 是剛剛那個問題嗎？
bro_01: 對，還有一個東西要確認。
gia: 你有事先去忙啊，我等一下也要回去找朋友。
hsiabo: 喔，好。
narrator: 這段聊天可以稍後繼續，不需要把隊務和社交變成二選一。
bro_01: Captain，等下要檢查機器人。
hsiabo: 喔，等一下。
CHOICE 1: 先回去處理隊務。
  hsiabo: 不好意思，我先去看一下，晚點再聊？
  gia: 好啊，你快去。
  [END]
CHOICE 2: 確認是不是急件，再決定。
  hsiabo: 現在就要嗎？
  bro_01: 對，快輪到我們了。
  hsiabo: 好，我來了。
  [END]
CHOICE 3: 讓隊友先等一下。
  hsiabo: 你先等一下。
  gia: 欸，你要不要先去？我等等還在這裡。
  hsiabo: 喔，好。
  [END]

## Outside the venue [gia.route.05]
Mode: phone | Trigger: interaction

gia: 你上次說的那間店叫什麼？我忘記存了。
hsiabo: 等一下，我找一下。
gia: 我這週可能會經過那邊。
hsiabo: 我看一下，應該在捷運站旁邊。
gia: 喔，那我知道是哪一區了。
gia: 我朋友上次說那邊有一家文具店也很可愛。
hsiabo: 妳會逛文具店喔？
gia: 有時候啊，不一定買東西，就是看看。
hsiabo: 我通常是要買筆才去。
gia: 哈哈，那你逛得也太有效率。
narrator: 她提到週末另有行程，還不能確認哪天有空。
hsiabo: 那等妳有空再說。
gia: 好啊。
CHOICE 1: 問她是否想找一天一起去。
  hsiabo: 要不要有空一起去？
  gia: 可以啊，但我這週不一定有空，等我確認。
  [END]
CHOICE 2: 把店名傳給她。
  hsiabo: 是這間，我傳給妳。
  gia: 喔喔，謝啦！
  [END]

## Not a robot conversation [gia.route.06]
Mode: vn | Trigger: date_confirmed

gia: 終於不用在那個超吵的場地講話了。
hsiabo: 對啊，今天滿安靜的。
gia: 你看這個菜單，我想點的東西有三個。
hsiabo: 那妳選最想吃的？
gia: 問題就是我都想吃。
narrator: 她翻回第一頁，重新看了一遍。
gia: 我覺得這間的杯子滿好看的。
hsiabo: 妳剛剛不是在看蛋糕？
gia: 對，可是旁邊那杯也很想喝。你都不會選很久嗎？
hsiabo: 我通常看第一頁就選了。
gia: 真的假的，這樣不會錯過後面的東西嗎？
hsiabo: 有時候會吧。
narrator: 餐點送上來，她開始說上週跟朋友搭錯車的故事。
gia: 然後我們走回去的時候還遇到同一個人，超尷尬。
hsiabo: 哈哈哈，怎麼會這樣。
gia: 反正後來有到就好了。
hsiabo: 妳的故事也太多了。
gia: 欸我還沒講完欸。
CHOICE 1: 一起比較餐點。
  hsiabo: 這兩個好像差在口味。
  gia: 欸對，我剛剛沒看到。
  narrator: 餐點送來。話題從午餐轉到學校，再轉到假日。
  gia: 你假日真的都這麼忙喔？
  hsiabo: 有時候啊，有比賽的時候比較忙。
  gia: 我有時候週末就想整天什麼都不做。
  hsiabo: 那也滿好的。
  gia: 對啊，難得可以不用設鬧鐘。
  CHOICE 1: 問她最近期待什麼。
    hsiabo: 妳最近有什麼想做的事情嗎？
    gia: 想找時間出去走走，最近一直待在學校。
    narrator: 窗外開始下起小雨。
    gia: 欸，我今天有帶傘，還好。
    hsiabo: 我也有。
    gia: 那我們等雨小一點再走？
    hsiabo: 好啊。
    narrator: 兩人繼續聊了一會兒。
    [END]
  CHOICE 2: 分享自己的休閒活動。
    hsiabo: 我最近都在打遊戲，有時候也會出去吃飯。
    gia: 喔，那你平常跟誰出去？
    narrator: 窗外開始下起小雨。
    gia: 欸，我今天有帶傘，還好。
    hsiabo: 我也有。
    gia: 那我們等雨小一點再走？
    hsiabo: 好啊。
    narrator: 兩人繼續聊了一會兒。
    [END]
CHOICE 2: 說自己也常選很久。
  hsiabo: 我平常選東西也滿久的。
  gia: 真的假的，我還以為你都直接決定。
  narrator: 餐點送來。話題從午餐轉到學校，再轉到假日。
  gia: 你假日真的都這麼忙喔？
  hsiabo: 有時候啊，有比賽的時候比較忙。
  gia: 我有時候週末就想整天什麼都不做。
  hsiabo: 那也滿好的。
  gia: 對啊，難得可以不用設鬧鐘。
  CHOICE 1: 問她最近期待什麼。
    hsiabo: 妳最近有什麼想做的事情嗎？
    gia: 想找時間出去走走，最近一直待在學校。
    narrator: 窗外開始下起小雨。
    gia: 欸，我今天有帶傘，還好。
    hsiabo: 我也有。
    gia: 那我們等雨小一點再走？
    hsiabo: 好啊。
    narrator: 兩人繼續聊了一會兒。
    [END]
  CHOICE 2: 分享自己的休閒活動。
    hsiabo: 我最近都在打遊戲，有時候也會出去吃飯。
    gia: 喔，那你平常跟誰出去？
    narrator: 窗外開始下起小雨。
    gia: 欸，我今天有帶傘，還好。
    hsiabo: 我也有。
    gia: 那我們等雨小一點再走？
    hsiabo: 好啊。
    narrator: 兩人繼續聊了一會兒。
    [END]

## Another topic [gia.route.07]
Mode: phone | Trigger: interaction

gia: 欸，我今天終於去那間甜點店了。
hsiabo: 好吃嗎？
gia: 還不錯！但我還是比較喜歡上次那家。
hsiabo: 喔喔，下次可以再去。
gia: 可以啊，等我們都有空。
gia: 而且我最近想找一些週末可以做的事情，不想一直待在家。
hsiabo: 像什麼？
gia: 看展、逛街，或去找朋友啊。還沒決定。
hsiabo: 喔喔，我平常週末常常有作業。
gia: 那你有空的時候可以出去走走啊。
hsiabo: 嗯，有時候出去回來反而比較能讀書。
gia: 對啊，我也覺得。
narrator: 她傳來一張不含私人資訊的甜點示意照片。
hsiabo: 看起來不錯欸。
gia: 下次有空再推薦你別家。
narrator: 這次的聊天完全沒有提到機器人。
[END]

## An honest conversation [gia.route.08]
Mode: vn | Trigger: interaction

gia: 欸，你今天話怎麼突然變少？
hsiabo: 我在想一件事情。
gia: 那你想講就講啊，不急。
narrator: 兩人約好在公共場所見面，聊完近況後，Hsiabo 才提起這次來的原因。
hsiabo: 之前我們都是在活動遇到，後來也會聊其他事情。
gia: 對啊，不然每次都講一樣的也很無聊。
hsiabo: 跟妳聊天滿開心的。
gia: 喔，謝謝。你今天好認真欸。
hsiabo: 我想問妳覺得我們現在這樣怎麼樣。
gia: 你是說我們平常聊天的方式嗎？
hsiabo: 也包括我們的關係。
narrator: 她先想了一下，沒有被要求立刻作出任何承諾。
gia: 好，我們可以慢慢談。
CHOICE 1: 在已經確認雙方有意願的前提下，提出交往。
  hsiabo: 我滿喜歡跟妳聊天的。妳會想跟我試著交往嗎？
  gia: 我也覺得我們相處得不錯。如果我們都願意慢慢安排時間，可以啊。
  hsiabo: 嗯，好。
  [END]
CHOICE 2: 選擇維持友情。
  hsiabo: 覺得認識妳滿好的，以後有空還是可以一起出來。
  gia: 對啊，我也是這樣想。
  [END]

## The long queue [gia.stage.acquaintances.01]
Mode: phone | Trigger: stage_chat

gia: 我今天買飲料排了超久，結果拿到才發現不是我點的。
hsiabo: 蛤，那有換嗎？
gia: 有啊，還好店員有發現。
hsiabo: 喔喔。
[END]

## School commute [gia.stage.acquaintances.02]
Mode: phone | Trigger: stage_chat

gia: 你們平常上學要搭多久的車？
hsiabo: 大概半小時吧。
gia: 喔，我有時候會遇到塞車，真的很煩。
hsiabo: 對啊。
[END]

## The recommendation [gia.stage.friends.01]
Mode: phone | Trigger: stage_chat

gia: 我上次推薦你的那家店旁邊還有一家甜點店。
hsiabo: 真的喔？
gia: 對，我朋友說不錯，下次想去。
hsiabo: 那妳去完再跟我說。
[END]

## Lost umbrella [gia.stage.friends.02]
Mode: phone | Trigger: stage_chat

gia: 我今天差點又把傘留在教室。
hsiabo: 妳有拿回來嗎？
gia: 有啊，我走到樓下才想到。
hsiabo: 哈哈，還好。
[END]

## A long story [gia.stage.close_friends.01]
Mode: phone | Trigger: stage_chat

gia: 欸我跟你說，我今天跟朋友約在同一間店，結果她去另一家分店。
hsiabo: 蛤，差多遠？
gia: 超遠！我們後來乾脆各自先買東西。
hsiabo: 哈哈哈。
[END]

## Weekend ideas [gia.stage.close_friends.02]
Mode: phone | Trigger: stage_chat

gia: 我最近想找時間去看展。
hsiabo: 什麼展？
gia: 還沒決定，我朋友傳了好幾個。
hsiabo: 喔喔，慢慢選。
[END]

## Next time [gia.stage.mutual_interest.01]
Mode: phone | Trigger: stage_chat

gia: 我這週不一定有空，但下週可能可以。
hsiabo: 好，我也要確認作業。
gia: 那我們到時候再說。
hsiabo: 可以啊。
[END]

## Nonstop talking [gia.stage.mutual_interest.02]
Mode: phone | Trigger: stage_chat

gia: 我是不是講太久了？
hsiabo: 沒有啦，滿好笑的。
gia: 哈哈哈，因為後面還有一段。
hsiabo: 妳繼續。
[END]

## Menu dilemma [gia.stage.dating.01]
Mode: phone | Trigger: stage_chat

gia: 我想點這兩個，但應該吃不完。
hsiabo: 那先選一個最想吃的？
gia: 也是，下次再來試另外一個。
hsiabo: 好啊。
[END]

## Plan change [gia.stage.dating.02]
Mode: phone | Trigger: stage_chat

gia: 我朋友臨時找我有事情，今天可能要早點走。
hsiabo: 好，沒關係。
gia: 謝謝，下次再慢慢聊。
hsiabo: 嗯。
[END]

## A separate day [gia.stage.relationship.01]
Mode: phone | Trigger: stage_chat

gia: 我今天要跟朋友出去，晚上再回你。
hsiabo: 好啊，玩得開心。
gia: 你也記得休息喔。
hsiabo: 好。
[END]

## A souvenir [gia.stage.relationship.02]
Mode: phone | Trigger: stage_chat

gia: 欸你那個吊飾還在喔？
hsiabo: 有啊，放在書架上。
gia: 哈哈，我以為你放在包包上。
hsiabo: 怕弄丟啊。
[END]

## The three dessert problem [gia.outing.cafe.01]
Mode: vn | Trigger: outing_confirmed

gia: 我看了半天還是想點三個。
hsiabo: 妳吃得完嗎？
gia: 應該不行哈哈。
narrator: 她把菜單翻回第一頁。
hsiabo: 那先點一個，下次再試。
gia: 有道理，我最想吃這個。
hsiabo: 好啊。
gia: 欸這間店有小明信片欸，拿一張吧。
CHOICE 1: 聊她推薦的下一家店。
  gia: 欸我還有一份清單可以找給你。
  [END]
CHOICE 2: 先選今天最想吃的。
  gia: 好，那就先這個！
  [END]

## The long route [gia.outing.park.01]
Mode: vn | Trigger: outing_confirmed

gia: 我朋友說這邊有一條路會繞到另一個出口。
hsiabo: 那要走多久？
gia: 不知道，但看起來不會太遠。
narrator: 兩人確認地圖後選擇短路線。
gia: 還好有先看，不然我一定走過頭。
hsiabo: 哈哈哈。
gia: 欸那邊的花滿好看的。
hsiabo: 嗯，今天也沒有很熱。
CHOICE 1: 按照原路返回。
  gia: 好啊，免得等等走太遠。
  [END]
CHOICE 2: 問她有沒有推薦其他散步地點。
  gia: 有啊！我朋友上次帶我去另一個地方。
  [END]

## A recommendation tested [gia.outing.restaurant.01]
Mode: vn | Trigger: outing_confirmed

gia: 我上次說的就是這道。
hsiabo: 喔，看起來跟照片差不多。
gia: 對啊，我朋友每次來都點。
narrator: 兩人各自選擇想吃的餐點。
hsiabo: 這個真的不錯欸。
gia: 對吧！旁邊那家也很好吃。
hsiabo: 妳到底去過幾家？
gia: 很多啊，哈哈。
CHOICE 1: 分享自己喜歡的餐點。
  gia: 欸那個我也想試試看。
  [END]
CHOICE 2: 問她怎麼發現這間店。
  gia: 我朋友先看到，然後我們就約來吃。
  [END]

## More than the trailer [gia.outing.cinema.01]
Mode: vn | Trigger: outing_confirmed

gia: 我本來以為這部是喜劇欸。
hsiabo: 我也是，預告片看起來很好笑。
gia: 結果後面那段還滿認真的。
narrator: 兩人走到大廳，開始比較印象最深的場景。
hsiabo: 我覺得前面有埋伏筆。
gia: 哪裡？我可能沒看到。
hsiabo: 就那個角色第一次出現的時候。
gia: 喔喔，有道理！
CHOICE 1: 解釋自己看到的伏筆。
  gia: 喔！我完全沒注意那裡。
  [END]
CHOICE 2: 問她最喜歡的片段。
  gia: 應該是中間那段吧，我還滿意外的。
  [END]

## Unexpected prizes [gia.outing.arcade.01]
Mode: vn | Trigger: outing_confirmed

gia: 欸這個機器是不是要用力按？
hsiabo: 應該是看時間。
gia: 喔！難怪我都按不到。
narrator: 兩人嘗試了幾次，終於得到足夠的獎券。
gia: 這個小公仔滿可愛的。
hsiabo: 那就換這個吧。
gia: 好啊，我朋友也喜歡這種。
hsiabo: 哈哈，下次可以推薦她來。
CHOICE 1: 先確認獎券可以換什麼。
  gia: 好啊，我想看那邊的小公仔。
  [END]
CHOICE 2: 玩完就去吃東西。
  gia: 好！我剛好有點餓了。
  [END]

## Birthday wishes [birthday.gia]
Mode: phone | Trigger: birthday_message

hsiabo: 生日快樂！
gia: 謝謝！我今天要跟朋友去吃東西，已經選了很久的店。
hsiabo: 哈哈，終於選好了。
gia: 對啊！有吃到再跟你說。
hsiabo: 好，玩得開心。
[END]

