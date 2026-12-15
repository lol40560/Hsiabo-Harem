# big_j — route, daily dialogue, outings and endings

## Random question [big_j.daily.01]
Mode: phone | Trigger: interaction

big_j: 你現在有穿外套嗎？
hsiabo: 沒有啊。
big_j: 喔，那你那邊冷嗎？
hsiabo: 還好吧。怎麼了？
big_j: 沒有，突然想到。
[END]

## What would you do [big_j.daily.02]
Mode: phone | Trigger: interaction

big_j: 如果明天不用上課，你會幹嘛？
hsiabo: 睡覺吧。
big_j: 睡到幾點？
hsiabo: 不知道，睡醒再說。
[END]

## A small decision [big_j.daily.03]
Mode: phone | Trigger: interaction

big_j: 你說你有三個作業，那你覺得哪個最容易先做完？
hsiabo: Math 吧。
big_j: 那你是不是可以先做那個？
hsiabo: 也可以。
[END]

## Across the Distance [big_j.ending.romance]
Mode: vn | Trigger: ending_ready

big_j: 你到台灣了嗎？
hsiabo: 剛到。
big_j: 喔。那你現在最想吃什麼？
hsiabo: 飯。
big_j: 你到家了嗎？
hsiabo: 到了啊。
big_j: 那你現在最想做什麼？
hsiabo: 睡覺，真的很累。
big_j: 哈哈，那你先睡吧，下次再講。
hsiabo: 嗯，晚安。
narrator: 距離依然存在，兩人的生活也各自繼續。
[END]

## Until Next Time [big_j.ending.friendship]
Mode: vn | Trigger: ending_ready

big_j: 你下次有來再跟我說。
hsiabo: 好啊。
big_j: 那先這樣，bye。
big_j: 你下次什麼時候會再來？
hsiabo: 不知道，要看假期。
big_j: 那你確定再講啊。
hsiabo: 好。
big_j: 你今天有吃晚餐嗎？
hsiabo: 有啦，哈哈。
narrator: 隔著不同的城市，普通聊天仍然是可能的。
[END]

## Conversation Faded [big_j.ending.bad]
Mode: vn | Trigger: ending_ready

big_j: 我最近不想一直回訊息，可以先讓我忙自己的事情嗎？
hsiabo: 好，知道了。
narrator: Hsiabo 把對話留在這裡，不再要求回覆。
narrator: 一段時間沒有新的聊天邀約。Hsiabo 不再反覆發送訊息。
hsiabo: ……
narrator: 他把下一次日本旅行的計畫改成以家人與自己的行程為主。
bro_01: 欸你今天要來 lab 嗎？
hsiabo: 會啊。
narrator: 有些關係會慢慢改變，不必為此停下整個世界。
[END]

## A mutual decision [big_j.mutual_interest]
Mode: vn | Trigger: interaction

big_j: 欸，你覺得我們現在算是什麼關係？
hsiabo: 怎麼突然問這個？
big_j: 因為我也在想，我想看看我們是不是能比朋友再多一點。
CHOICE 1: 我也想多了解彼此。
  hsiabo: 我也想過。
  big_j: 那我們先聊清楚遠距要怎麼安排。
  [END]
CHOICE 2: 我覺得當朋友就好。
  hsiabo: 我覺得我們當朋友就滿好的。
  narrator: 兩人尊重這次談話的結果。
  [END]

## Out of nowhere [big_j.route.01]
Mode: phone | Trigger: interaction

big_j: 欸你現在在幹嘛？
hsiabo: 剛回家。
big_j: 你們今天幾點放學？
hsiabo: 四點多吧。
big_j: 喔。你現在坐著還是站著？
hsiabo: 坐著啊，怎麼了？
big_j: 你房間現在開燈嗎？
hsiabo: 開啊。
big_j: 喔。那你剛剛是在寫作業還是看手機？
hsiabo: 剛回來，還沒開始。
big_j: 你通常回家第一件事做什麼？
hsiabo: 放書包吧。
big_j: 哈哈，好合理。
hsiabo: 妳怎麼突然問這些？
big_j: 沒什麼啊，想到就問。
narrator: 訊息停了幾秒，接著她問起另一個不相關的問題。
big_j: 沒有，想問而已。
[END]

## The guiding question [big_j.route.02]
Mode: phone | Trigger: interaction

big_j: 你最近不是很忙嗎？
hsiabo: 對啊。
big_j: 那你覺得最想先做完哪一件事？
big_j: 如果今天只能完成一件事，你會選哪一個？
hsiabo: 可是每個都要做啊。
big_j: 我知道，所以你覺得哪個最急？
hsiabo: 可能作業，星期一要交。
big_j: 那為什麼你剛剛在看機器人的東西？
hsiabo: 因為那個也快比賽了。
big_j: 喔，那你有辦法先做一小部分嗎？
hsiabo: 應該可以。
big_j: 你想做幾分鐘？
narrator: Hsiabo 看著空白的晚間行事曆，開始想一個可行的安排。
CHOICE 1: 先完成英文作業。
  hsiabo: 應該是英文，不然週末什麼都不能做。
  big_j: 那你今天先寫一點，不就可以少一點了嗎？
  [END]
CHOICE 2: 先處理機器人的問題。
  hsiabo: VEX 吧，因為比賽快到了。
  big_j: 那你有沒有跟其他人分工？
  [END]
CHOICE 3: 我也不知道。
  hsiabo: 還沒想好。
  big_j: 那你現在最不想做哪一個？
  hsiabo: 英文。
  [END]

## Video call [big_j.route.03]
Mode: phone | Trigger: call_confirmed

big_j: 你可以開視訊嗎？
hsiabo: 可以啊。
narrator: 視訊接通。Big J 看向鏡頭。
big_j: 欸，你後面那個是什麼？
hsiabo: 書架啊。
big_j: 你放那麼多書喔？那些都有看嗎？
hsiabo: 沒有啦，有些是以前的。
big_j: 喔。你今天吃什麼？
hsiabo: 妳怎麼突然問這個？
big_j: 你那邊現在是不是很安靜？
hsiabo: 對啊，只有我電腦的聲音。
big_j: 你平常都坐那張椅子嗎？
hsiabo: 嗯，不然要坐哪。
big_j: 不知道啊。你覺得你的椅子好坐嗎？
hsiabo: 還可以啦。
narrator: 兩邊安靜了幾秒，她看向鏡頭。
big_j: 那你明天第一節是什麼？
hsiabo: Math。
big_j: 喔，那你要不要早一點睡？
hsiabo: 等一下就睡了。
big_j: 不知道，突然想到。
[END]

## Two schools [big_j.route.04]
Mode: phone | Trigger: interaction

big_j: 你們學校現在還是每天都那麼早嗎？
hsiabo: 對啊。妳那邊呢？
big_j: 看哪一天，有時候比較晚回家。
hsiabo: 喔喔，妳最近忙嗎？
big_j: 還好。你如果週末不用讀書會想去哪？
hsiabo: 可能去吃東西吧。
big_j: 跟誰？
big_j: 如果你今天可以不用去學校，你會睡到幾點？
hsiabo: 可能十點。
big_j: 只睡到十點？
hsiabo: 太晚起來一天就沒了啊。
big_j: 喔，那你起來之後要幹嘛？
hsiabo: 吃東西、打遊戲，可能讀一下書。
big_j: 所以放假還是會讀書喔？
hsiabo: 看情況啦。
big_j: 哈哈。你們以前那幾個同學還會聊天嗎？
hsiabo: 有時候會。
hsiabo: 朋友啊。
[END]

## Maybe Japan [big_j.route.05]
Mode: phone | Trigger: interaction

hsiabo: 欸，我假期可能會去日本。
big_j: 真的假的？你哪時候來？
hsiabo: 還在看日期。
big_j: 那你會待多久？
big_j: 你會跟家人一起來嗎？
hsiabo: 應該會，還要先確認。
big_j: 你想去什麼地方？
hsiabo: 還沒想好，可能先逛街。
big_j: 如果只能選一個景點呢？
hsiabo: 不知道欸，妳有推薦嗎？
big_j: 有幾個，不過要看你們住哪一區。
hsiabo: 那我日期確定再跟妳說。
big_j: 好啊，不要到了才突然跟我講喔。
narrator: 旅行仍然沒有確認，兩人先保留這個話題。
CHOICE 1: 確定安排再通知她。
  hsiabo: 等我跟家人確認好再跟妳說。
  big_j: 好啊，到時候看我們有沒有空見面。
  [END]
CHOICE 2: 暫時只聊旅行。
  hsiabo: 還不知道，可能幾天吧。
  big_j: 喔，那你會去哪裡玩？
  [END]

## The reunion [big_j.route.06]
Mode: vn | Trigger: meetup_confirmed

big_j: 欸！好久不見！
hsiabo: 真的超久欸。
big_j: 你剛剛有迷路嗎？
hsiabo: 沒有，這個出口滿好找的。
big_j: 你今天幾點要回去？
hsiabo: 傍晚吧，家人知道我在這裡。
big_j: 喔，那我們先去附近走走？
narrator: 車站的廣播響起，兩人走到不擋住人流的位置。
big_j: 你剛剛搭車的時候有看到那個很大的招牌嗎？
hsiabo: 哪個？
big_j: 外面那個，我也不知道它是什麼。
hsiabo: 喔，那我可能沒注意。
big_j: 哈哈。你現在覺得冷嗎？
hsiabo: 一點點，還好。
big_j: 那我們先去室內？
hsiabo: 可以啊。
big_j: 你等一下想喝熱的還是冰的？
hsiabo: 熱的吧。
hsiabo: 好啊。
[END]

## A day of questions [big_j.route.07]
Mode: vn | Trigger: date_confirmed

narrator: 河邊有幾個人在散步。兩人找了不擋路的地方停下。
big_j: 你覺得這裡跟台灣哪裡最像？
hsiabo: 嗯……不知道，可能河濱吧。
big_j: 你平常會去河濱嗎？
hsiabo: 很少欸。
big_j: 喔。你想喝東西嗎？
hsiabo: 可以啊。
big_j: 你覺得如果今天沒有安排行程，我們會走到哪裡？
hsiabo: 可能就在車站附近繞圈。
big_j: 為什麼？
hsiabo: 因為我不知道路啊。
big_j: 哈哈，那也是。
narrator: 河邊有一陣風，水面上的倒影慢慢散開。
big_j: 你以前在這邊的時候有來過類似的地方嗎？
hsiabo: 好像有一次，但我忘記是哪裡。
big_j: 那你現在最記得的是什麼？
hsiabo: 可能是以前上課的事情吧。
big_j: 喔，你可以慢慢想。
CHOICE 1: 問她平常會不會來這裡。
  hsiabo: 妳平常會來這邊走嗎？
  big_j: 偶爾啊，有空的時候。
  narrator: 飲料買回來後，兩人沿著步道慢慢走。
  big_j: 你覺得你跟以前差最多的是什麼？
  hsiabo: 蛤，這麼難的問題喔。
  big_j: 隨便講啊，不一定要很認真。
  hsiabo: 可能現在比較忙吧。
  big_j: 那有什麼事情是你覺得很值得忙的？
  CHOICE 1: 分享自己喜歡的活動。
    hsiabo: VEX 吧，做出來能跑的時候滿開心的。
    big_j: 喔，那你應該很喜歡看成果。
    narrator: 手機顯示時間已經接近傍晚。
    hsiabo: 我差不多要回去了。
    big_j: 喔好，你知道怎麼回車站嗎？
    hsiabo: 知道啦。
    big_j: 好，回去跟我說一聲。
    hsiabo: 嗯，今天滿好玩的。
    [END]
  CHOICE 2: 反問她。
    hsiabo: 妳呢？妳覺得自己差最多的是什麼？
    big_j: 欸，我還沒想過。讓我想一下。
    narrator: 手機顯示時間已經接近傍晚。
    hsiabo: 我差不多要回去了。
    big_j: 喔好，你知道怎麼回車站嗎？
    hsiabo: 知道啦。
    big_j: 好，回去跟我說一聲。
    hsiabo: 嗯，今天滿好玩的。
    [END]
CHOICE 2: 聊起以前的同學。
  hsiabo: 欸，妳最近還有跟以前同學聯絡嗎？
  big_j: 有幾個啊，你呢？
  narrator: 飲料買回來後，兩人沿著步道慢慢走。
  big_j: 你覺得你跟以前差最多的是什麼？
  hsiabo: 蛤，這麼難的問題喔。
  big_j: 隨便講啊，不一定要很認真。
  hsiabo: 可能現在比較忙吧。
  big_j: 那有什麼事情是你覺得很值得忙的？
  CHOICE 1: 分享自己喜歡的活動。
    hsiabo: VEX 吧，做出來能跑的時候滿開心的。
    big_j: 喔，那你應該很喜歡看成果。
    narrator: 手機顯示時間已經接近傍晚。
    hsiabo: 我差不多要回去了。
    big_j: 喔好，你知道怎麼回車站嗎？
    hsiabo: 知道啦。
    big_j: 好，回去跟我說一聲。
    hsiabo: 嗯，今天滿好玩的。
    [END]
  CHOICE 2: 反問她。
    hsiabo: 妳呢？妳覺得自己差最多的是什麼？
    big_j: 欸，我還沒想過。讓我想一下。
    narrator: 手機顯示時間已經接近傍晚。
    hsiabo: 我差不多要回去了。
    big_j: 喔好，你知道怎麼回車站嗎？
    hsiabo: 知道啦。
    big_j: 好，回去跟我說一聲。
    hsiabo: 嗯，今天滿好玩的。
    [END]

## An honest conversation [big_j.route.08]
Mode: vn | Trigger: interaction

big_j: 欸，你回台灣之後會不會又忙到不見？
hsiabo: 應該還是會很忙，但可以聊天啊。
big_j: 那你想要我們之後怎麼樣？
big_j: 你回去之後最忙的是哪一件事？
hsiabo: 開學之後應該還是作業跟 VEX。
big_j: 那你覺得我們多久聊一次比較剛好？
hsiabo: 不用固定每天吧，有空就聊。
big_j: 嗯，那如果有時候我很忙呢？
hsiabo: 就等妳有空啊。
narrator: 車站的時間表更新了，離預定回程還有一點時間。
big_j: 你今天有什麼事情想講但還沒講嗎？
hsiabo: 有一件，我想先問妳的想法。
big_j: 好，你問。
CHOICE 1: 在已經確認雙方有意願的前提下，提出交往。
  hsiabo: 我想跟妳試試看交往，但我們也要各自過自己的生活。
  big_j: 嗯，我也想。那我們先說好，有空再聊天，不用每天硬排。
  hsiabo: 好。
  [END]
CHOICE 2: 選擇維持友情。
  hsiabo: 我想我們繼續當朋友就很好，有空再聊。
  big_j: 好啊。那你下次還會來日本嗎？
  [END]

## Random question [big_j.stage.acquaintances.01]
Mode: phone | Trigger: stage_chat

big_j: 你現在窗戶有開嗎？
hsiabo: 沒有啊。
big_j: 喔。那你房間會不會很熱？
hsiabo: 還好。
[END]

## Why Tuesday [big_j.stage.acquaintances.02]
Mode: phone | Trigger: stage_chat

big_j: 你覺得星期二跟星期四哪個比較快？
hsiabo: 蛤，什麼意思？
big_j: 不知道啊，突然想到。
hsiabo: 星期四吧。
[END]

## Guide the choice [big_j.stage.friends.01]
Mode: phone | Trigger: stage_chat

big_j: 你剛剛說有三個作業，那哪個先到期？
hsiabo: 英文。
big_j: 那你要不要先做英文？
hsiabo: 嗯，應該會。
[END]

## A chair [big_j.stage.friends.02]
Mode: phone | Trigger: stage_chat

big_j: 你現在坐在哪？
hsiabo: 書桌前啊。
big_j: 你椅子是什麼顏色？
hsiabo: 黑色吧，怎麼了？
[END]

## Weekend question [big_j.stage.close_friends.01]
Mode: phone | Trigger: stage_chat

big_j: 如果週末什麼事都不用做，你最想做什麼？
hsiabo: 睡覺吧。
big_j: 哈哈，睡醒之後呢？
hsiabo: 再想啊。
[END]

## Different cities [big_j.stage.close_friends.02]
Mode: phone | Trigger: stage_chat

big_j: 你那邊今天有下雨嗎？
hsiabo: 有欸。
big_j: 喔，我這邊沒有。你喜歡下雨嗎？
hsiabo: 看要不要出門吧。
[END]

## Call later [big_j.stage.mutual_interest.01]
Mode: phone | Trigger: stage_chat

big_j: 你今天幾點比較有空？
hsiabo: 九點左右吧。
big_j: 那我到時候問你能不能 call。
hsiabo: 好。
[END]

## One place [big_j.stage.mutual_interest.02]
Mode: phone | Trigger: stage_chat

big_j: 如果下次來日本只能去一個地方，你想去哪？
hsiabo: 可能還是去逛街吧。
big_j: 為什麼？
hsiabo: 比較不用趕時間。
[END]

## Time difference [big_j.stage.dating.01]
Mode: phone | Trigger: stage_chat

big_j: 你們那邊現在幾點？
hsiabo: 九點。
big_j: 喔，那我這邊十點了。
hsiabo: 對，妳要不要早點睡？
[END]

## Train question [big_j.stage.dating.02]
Mode: phone | Trigger: stage_chat

big_j: 你覺得我們剛才搭的車快嗎？
hsiabo: 滿快的啊。
big_j: 那跟台灣比呢？
hsiabo: 我真的不知道欸。
[END]

## Independent plans [big_j.stage.relationship.01]
Mode: phone | Trigger: stage_chat

big_j: 如果我明天沒空聊天，你要做什麼？
hsiabo: 可能讀書或打遊戲。
big_j: 喔，那你也有自己的事啊。
hsiabo: 對啊。
[END]

## No particular reason [big_j.stage.relationship.02]
Mode: phone | Trigger: stage_chat

big_j: 欸你今天看到天空了嗎？
hsiabo: 有啊，怎麼了？
big_j: 沒有，想問你今天那邊的天氣。
hsiabo: 喔，滿晴的。
[END]

## A question by the river [big_j.outing.park.01]
Mode: vn | Trigger: outing_confirmed

big_j: 你覺得這邊的水看起來像什麼顏色？
hsiabo: 藍綠色吧。
big_j: 喔，我覺得比較灰欸。
narrator: 兩人看著河面上的倒影。
big_j: 那你如果明天還有空，會想再來嗎？
hsiabo: 可能會啊，這邊滿安靜的。
big_j: 為什麼你喜歡安靜的地方？
hsiabo: 不用一直趕時間啊。
CHOICE 1: 回答她為什麼喜歡安靜。
  big_j: 喔，那你平常會找這種地方嗎？
  [END]
CHOICE 2: 反問她喜歡什麼地方。
  big_j: 我覺得看當天心情吧。
  [END]

## Question about cups [big_j.outing.cafe.01]
Mode: vn | Trigger: outing_confirmed

big_j: 你覺得這個杯子好拿嗎？
hsiabo: 還可以啊。
big_j: 那如果沒有把手呢？
hsiabo: 熱的就不好拿。
narrator: 她看了看自己的杯子，笑了一下。
big_j: 好像也是。你平常會來咖啡廳嗎？
hsiabo: 偶爾吧。
big_j: 那你下次來日本還會想來這間嗎？
CHOICE 1: 問她平常喝什麼。
  big_j: 看天氣啊。你呢？
  [END]
CHOICE 2: 聊杯子的設計。
  big_j: 那你覺得哪個形狀最好拿？
  [END]

## The menu interview [big_j.outing.restaurant.01]
Mode: vn | Trigger: outing_confirmed

big_j: 你最想吃哪個？
hsiabo: 這個吧。
big_j: 為什麼？
hsiabo: 看起來滿好吃的。
big_j: 喔，那你如果只能吃一樣呢？
hsiabo: 也是這個啊。
narrator: 兩人終於決定餐點，將菜單還給店員。
big_j: 哈哈，好。
CHOICE 1: 問她想吃什麼。
  big_j: 我還在想，你覺得哪個比較好？
  [END]
CHOICE 2: 各自選餐點。
  big_j: 好，那我點這個。
  [END]

## The unanswered question [big_j.outing.cinema.01]
Mode: vn | Trigger: outing_confirmed

big_j: 你覺得他最後為什麼沒有回去？
hsiabo: 可能他不想再做同一件事。
big_j: 那如果是你呢？
hsiabo: 我可能會先想一下。
narrator: 電影沒有提供唯一答案，兩人各自提出想法。
big_j: 喔，那你喜歡這種結局嗎？
hsiabo: 還不錯。
big_j: 嗯，我也是。
CHOICE 1: 分享自己的選擇。
  big_j: 喔，那如果事情反過來呢？
  [END]
CHOICE 2: 問她怎麼看結局。
  big_j: 我覺得沒有一定要回去吧。
  [END]

## Why that button [big_j.outing.arcade.01]
Mode: vn | Trigger: outing_confirmed

big_j: 你為什麼一直按這個？
hsiabo: 因為它會亮啊。
big_j: 那另一個亮的呢？
hsiabo: 那是下一輪的。
narrator: 她照著規則試了一次，成功通關。
big_j: 喔，原來如此。
hsiabo: 對啊，不難。
big_j: 那你為什麼剛剛輸了？
CHOICE 1: 承認剛剛沒看懂規則。
  big_j: 喔，那你現在看懂了嗎？
  [END]
CHOICE 2: 邀請她一起看規則。
  big_j: 好，你覺得這句是什麼意思？
  [END]

## Birthday wishes [birthday.big_j]
Mode: phone | Trigger: birthday_message

hsiabo: 生日快樂！
big_j: 謝謝！你怎麼記得？
hsiabo: 妳之前有講啊。
big_j: 喔，那你自己的生日通常都怎麼過？
hsiabo: 就跟家人吃飯吧。
[END]

