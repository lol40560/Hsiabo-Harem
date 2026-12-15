# big_a — route, daily dialogue, outings and endings

## Deadline [big_a.daily.01]
Mode: vn | Trigger: interaction

big_a: 欸你，今天是不是有兩個作業要交？
hsiabo: 對啊，還有一個 report。
big_a: 蛤，我差點忘記那個。
hsiabo: 我等一下也要再確認。
[END]

## Lunch question [big_a.daily.02]
Mode: vn | Trigger: interaction

big_a: 欸你，這個好吃嗎？
hsiabo: 還不錯啊，但有點辣。
big_a: 喔，那我下次可能不點這個。
[END]

## Tired day [big_a.daily.03]
Mode: vn | Trigger: interaction

big_a: 欸你，你今天怎麼一直打哈欠？
hsiabo: 昨天太晚睡。
big_a: 你今天早點睡啦。
hsiabo: 好。
[END]

## Someone Who Understands [big_a.ending.romance]
Mode: vn | Trigger: ending_ready

big_a: 欸你，今天不要把自己排太滿喔。
hsiabo: 嗯。那妳呢？
big_a: 我等一下也要去休息啦。
big_a: 欸你，今天不要又把全部事情排在一起喔。
hsiabo: 有啦，今天有留時間。
big_a: 真的喔？那不錯欸。
hsiabo: 妳今天呢？
big_a: 我要先弄報告，晚上再聊。
hsiabo: 好啊。
narrator: 兩人的日常不需要每一次都一起度過。
[END]

## I'll See You Tomorrow [big_a.ending.friendship]
Mode: vn | Trigger: ending_ready

big_a: 欸你，英文有進步嗎？
hsiabo: 有一點了。
big_a: 那就好啊。
big_a: 欸你，英文有進步嗎？
hsiabo: 有一點，這次比較知道怎麼寫。
big_a: 喔不錯欸。
hsiabo: 妳那個報告呢？
big_a: 交了啦，終於。
narrator: 這段友情沒有因為沒有交往而變得不重要。
[END]

## A One-Way Conversation [big_a.ending.bad]
Mode: vn | Trigger: ending_ready

big_a: 欸，我今天真的沒辦法再聊這些事情了。
hsiabo: 好，對不起，妳先休息。
narrator: 他決定讓她有自己的時間。
narrator: Hsiabo 打開訊息，想起 Big A 已經說過需要一些空間。
hsiabo: 那我先自己處理好了。
narrator: 他把原本準備傳出的長段抱怨放進私人筆記。
bro_07: 你那個作業要不要直接問老師？
hsiabo: 嗯，我去問看看。
narrator: 他開始建立其他可以依靠的生活方式。
[END]

## A mutual decision [big_a.mutual_interest]
Mode: vn | Trigger: interaction

big_a: 欸你，我最近滿期待跟你出去的。
hsiabo: 真的喔？
big_a: 嗯，如果你也有那個想法，我想再了解彼此一點。
CHOICE 1: 我也想多了解彼此。
  hsiabo: 有啊，我也滿期待的。
  big_a: 好，那我們慢慢來。
  [END]
CHOICE 2: 我覺得當朋友就好。
  hsiabo: 我覺得我們當朋友就滿好的。
  narrator: 兩人尊重這次談話的結果。
  [END]

## 欸你 [big_a.route.01]
Mode: vn | Trigger: interaction

big_a: 欸你，剛剛英文那個你有聽懂嗎？
hsiabo: 沒有，他講得太快了。
big_a: 我也沒聽懂最後那一段。
hsiabo: 我等一下再看一下筆記。
big_a: 欸你，是不是那句要寫 tone？
hsiabo: 我剛剛只聽到 evidence。
big_a: 蛤，我以為他在說前一段。
hsiabo: 我看一下投影片。
narrator: 兩個人同時翻到不同頁。
big_a: 欸不是這頁啦，再前面。
hsiabo: 喔，這個嗎？
big_a: 對對對，就是這個。
hsiabo: 那個是例子，不是作業要求。
big_a: 喔，難怪。好，謝謝。
big_a: 好啊，找到再跟我講。
[END]

## Seven hours [big_a.route.02]
Mode: vn | Trigger: interaction

big_a: 欸你，annotation 寫完了沒？
hsiabo: 還沒，我昨天寫了三個小時。
big_a: 蛤，那剩多少？
hsiabo: 大概四個小時吧。
big_a: 欸你是全部一起寫，還是分開寫？
hsiabo: 昨天本來想全部寫完，結果越寫越多。
big_a: 你有睡覺嗎？
hsiabo: 有啦，就比較晚。
big_a: 我也是寫一寫就不想寫了。
hsiabo: 我最不懂的是他到底要多少。
big_a: 那你先選一段問清楚，不然每段都寫錯很慘欸。
hsiabo: 也是。
narrator: 他把剩下的作業拆成幾個小項目。
big_a: 欸你今天還要去 lab 嗎？
hsiabo: 晚一點要去。
CHOICE 1: 問她怎麼安排作業。
  hsiabo: 妳是怎麼寫的？
  big_a: 我先把每一段的大意寫出來，再回去補例子。
  hsiabo: 喔，我試試看。
  [END]
CHOICE 2: 聊一下其他事情。
  hsiabo: 欸，先不要講英文好了。妳午餐吃什麼？
  big_a: 哈哈，我也不想講了。
  [END]

## Shared revision [big_a.route.03]
Mode: vn | Trigger: interaction

big_a: 欸你，這個單字跟上面那個是不是很像？
hsiabo: 字看起來很像，但意思不一樣。
big_a: 喔，難怪我一直搞混。
hsiabo: 我等一下找個例句。
big_a: 欸你，averse 跟 avert 真的很煩。
hsiabo: 一個是不願意，一個是避免。
big_a: 喔對，我剛才反過來了。
hsiabo: 我也一直搞混 presumption 那幾個。
big_a: 那我們各自出一題好了。
hsiabo: 可以啊。
narrator: 兩人輪流用紙遮住中文解釋。
big_a: 欸，你不能偷看啦。
hsiabo: 我沒有，我在看下一個字。
big_a: 好，那下一個換你問。
big_a: 那我幫你看下一頁。
[END]

## The quiet corridor [big_a.route.04]
Mode: vn | Trigger: interaction

narrator: 下課後，Big A 看起來有點累。
big_a: 欸你，今天事情好多喔。
hsiabo: 妳今天是作業很多還是別的事情？
big_a: 都有一點吧。欸你不是也有一堆東西要弄？
hsiabo: 有，但現在還有時間。
big_a: 我本來想下課去買東西，結果臨時被叫去拿資料。
hsiabo: 喔，那妳現在弄完了嗎？
big_a: 差不多了。只是有點累。
narrator: 走廊變得很吵，有一群學生正在等下一節課。
hsiabo: 那先找個比較安靜的地方坐一下？
big_a: 好啊，等下再回去。
narrator: 這一刻他沒有急著講自己的事情。
CHOICE 1: 問她發生什麼事。
  hsiabo: 怎麼了？
  big_a: 有兩個報告撞在一起，我還沒排好。
  hsiabo: 喔，那真的很累欸。
  [END]
CHOICE 2: 問她要不要先休息。
  hsiabo: 妳要不要先回去休息？
  big_a: 應該會，我今天想早點睡。
  [END]

## After school drink [big_a.route.05]
Mode: vn | Trigger: interaction

big_a: 欸你，今天還要留在學校嗎？
hsiabo: 沒有，今天不用去 lab。
big_a: 喔，我等一下想去買喝的。
big_a: 欸你知道門口那家店今天有沒有開嗎？
hsiabo: 不知道欸，我前幾天有經過。
big_a: 我想喝個東西再回家。
hsiabo: 妳今天不急著回去喔？
big_a: 還好，但我不能太晚。
hsiabo: 喔，我等一下也要回家寫作業。
big_a: 那應該來得及。
narrator: Hsiabo 看了看行事曆，晚上的空檔還有一個半小時。
hsiabo: 我先確認一下時間。
big_a: 好啊。
CHOICE 1: 問要不要一起去。
  hsiabo: 那要不要一起去？
  big_a: 好啊，等我收一下東西。
  [END]
CHOICE 2: 跟她道別。
  hsiabo: 好，那明天見。
  big_a: 掰掰。
  [END]

## Two cups, two stories [big_a.route.06]
Mode: vn | Trigger: date_confirmed

narrator: 兩人找了靠窗的位子。
big_a: 欸你，那個英文後來有去問老師嗎？
hsiabo: 有，他說我需要多寫一點分析。
big_a: 那你這次應該有方向了吧？
hsiabo: 應該吧。
big_a: 至少不用再亂猜了。
big_a: 欸你有沒有覺得那個吸管超難插？
hsiabo: 我剛剛差點把飲料弄倒。
big_a: 哈哈哈，小心啦。
narrator: 她把自己的杯子放到桌子的另一邊。
hsiabo: 妳最近那個事情後來怎麼樣？
big_a: 喔，我有跟朋友討論，現在比較好了。
hsiabo: 那就好。
big_a: 不過我覺得有時候真的不用把所有事排在同一天。
hsiabo: 我就是這樣，然後晚上才發現做不完。
big_a: 欸你可以先留一點空白時間啊。
hsiabo: 嗯，我試試看。
narrator: 窗外開始亮起路燈，兩人各自確認回家的時間。
CHOICE 1: 先聊完自己的事情，再問她。
  hsiabo: 對啊。欸，妳那兩個報告後來怎麼樣？
  big_a: 交了一個，另外一個還在改。
  narrator: 她把吸管插進杯子裡，看看窗外。
  big_a: 欸你，平常都這麼晚睡喔？
  hsiabo: 有時候啊，弄完 VEX 還要讀書。
  big_a: 那你隔天不會很累嗎？
  hsiabo: 會啊。
  big_a: 你有時候也可以休息一下。
  CHOICE 1: 問她自己怎麼放鬆。
    hsiabo: 妳平常會怎麼休息？
    big_a: 我就看個影片，或出去走一下。
    narrator: 兩人喝完飲料，收起桌上的杯子。
    big_a: 欸，今天滿舒服的欸。
    hsiabo: 對啊，沒有一直在趕作業。
    big_a: 那我先走囉。
    hsiabo: 好，掰掰。
    [END]
  CHOICE 2: 認真聽她說完。
    hsiabo: 嗯，我應該真的要早點睡。
    big_a: 對啊，不然隔天又沒精神。
    narrator: 兩人喝完飲料，收起桌上的杯子。
    big_a: 欸，今天滿舒服的欸。
    hsiabo: 對啊，沒有一直在趕作業。
    big_a: 那我先走囉。
    hsiabo: 好，掰掰。
    [END]
CHOICE 2: 問她想不想換話題。
  hsiabo: 我們先不要講作業好了？
  big_a: 好啊，放學還在講這個真的很累。
  narrator: 她把吸管插進杯子裡，看看窗外。
  big_a: 欸你，平常都這麼晚睡喔？
  hsiabo: 有時候啊，弄完 VEX 還要讀書。
  big_a: 那你隔天不會很累嗎？
  hsiabo: 會啊。
  big_a: 你有時候也可以休息一下。
  CHOICE 1: 問她自己怎麼放鬆。
    hsiabo: 妳平常會怎麼休息？
    big_a: 我就看個影片，或出去走一下。
    narrator: 兩人喝完飲料，收起桌上的杯子。
    big_a: 欸，今天滿舒服的欸。
    hsiabo: 對啊，沒有一直在趕作業。
    big_a: 那我先走囉。
    hsiabo: 好，掰掰。
    [END]
  CHOICE 2: 認真聽她說完。
    hsiabo: 嗯，我應該真的要早點睡。
    big_a: 對啊，不然隔天又沒精神。
    narrator: 兩人喝完飲料，收起桌上的杯子。
    big_a: 欸，今天滿舒服的欸。
    hsiabo: 對啊，沒有一直在趕作業。
    big_a: 那我先走囉。
    hsiabo: 好，掰掰。
    [END]

## A better listener [big_a.route.07]
Mode: vn | Trigger: interaction

big_a: 欸你，我覺得你最近比較沒那麼煩了。
hsiabo: 有嗎？可能作業比較少。
big_a: 也可能是你有開始把事情分開來做。
hsiabo: 喔，之前真的全部擠一起。
big_a: 那就慢慢來啊。
big_a: 欸你今天居然沒有第一句就抱怨英文。
hsiabo: 今天還好啊。
big_a: 哈哈哈，難得欸。
hsiabo: 妳今天呢？
big_a: 今天滿順的，我那個報告也交了。
hsiabo: 喔，不錯欸。
big_a: 對啊，終於不用再想那件事。
narrator: 兩人一邊收書包，一邊聊了幾句其他同學的日常。
hsiabo: 那妳週末可以休息了。
big_a: 希望啦。
hsiabo: 嗯，謝謝妳。
[END]

## An honest conversation [big_a.route.08]
Mode: vn | Trigger: interaction

big_a: 欸你，今天怎麼突然找我來？
hsiabo: 想說有些事情想跟妳講。
big_a: 好啊，你說。
narrator: 放學後的走廊難得很安靜。
big_a: 欸你今天是不是有點緊張？
hsiabo: 有一點吧。
big_a: 你慢慢講啊，我又沒有要趕去哪。
hsiabo: 之前我每次有事情都會跟妳講。
big_a: 嗯。
hsiabo: 後來發現我有時候都忘記問妳的事情。
big_a: 你現在有問啦。
hsiabo: 我覺得我們相處起來很舒服，所以想問妳一件事。
big_a: 好，你問。
CHOICE 1: 在已經確認雙方有意願的前提下，提出交往。
  hsiabo: 我很喜歡跟妳相處。妳想不想試試看交往？
  big_a: 欸，可以啊。我們有事情就直接跟對方說，好不好？
  hsiabo: 好。
  [END]
CHOICE 2: 選擇維持友情。
  hsiabo: 謝謝妳之前陪我聊天，我覺得我們這樣當朋友就很好。
  big_a: 欸，幹嘛突然這麼正式啦。不過我也是。
  [END]

## 欸你那頁 [big_a.stage.acquaintances.01]
Mode: vn | Trigger: stage_chat

big_a: 欸你，老師剛剛講第幾頁？
hsiabo: 六十七。
big_a: 喔好，謝謝。
hsiabo: 不會。
[END]

## Late bell [big_a.stage.acquaintances.02]
Mode: vn | Trigger: stage_chat

big_a: 欸你是不是還沒收東西？
hsiabo: 我在找筆。
big_a: 上課鐘快響了欸。
hsiabo: 喔喔。
[END]

## Friday workload [big_a.stage.friends.01]
Mode: vn | Trigger: stage_chat

big_a: 欸你，週末又要寫 annotation 喔？
hsiabo: 對啊，超多。
big_a: 那你今天先寫一點啊。
hsiabo: 嗯，應該會。
[END]

## Lunch choices [big_a.stage.friends.02]
Mode: vn | Trigger: stage_chat

big_a: 欸你今天要吃什麼？
hsiabo: 還不知道。
big_a: 我也不知道欸，這幾家都吃膩了。
hsiabo: 哈哈，真的。
[END]

## Her report [big_a.stage.close_friends.01]
Mode: vn | Trigger: stage_chat

big_a: 欸你，我那個報告終於交了。
hsiabo: 喔恭喜，妳不是弄很久？
big_a: 對啊，現在終於可以回家了。
hsiabo: 那好好休息。
[END]

## No advice needed [big_a.stage.close_friends.02]
Mode: vn | Trigger: stage_chat

big_a: 欸你，我只是想抱怨一下啦。
hsiabo: 喔好，妳說。
big_a: 不用幫我想解法，哈哈。
hsiabo: 好啊。
[END]

## Empty slot [big_a.stage.mutual_interest.01]
Mode: vn | Trigger: stage_chat

big_a: 欸你，星期五放學有空嗎？
hsiabo: 好像有。
big_a: 那要不要買個飲料？
hsiabo: 可以啊。
[END]

## Good news first [big_a.stage.mutual_interest.02]
Mode: vn | Trigger: stage_chat

big_a: 欸你今天怎麼看起來很開心？
hsiabo: 英文有進步。
big_a: 真的喔！幾分？
hsiabo: 等一下給妳看。
[END]

## Two schedules [big_a.stage.dating.01]
Mode: vn | Trigger: stage_chat

big_a: 欸你，先去忙你的沒關係。
hsiabo: 我弄完再跟妳講。
big_a: 好啊，我也要先寫東西。
hsiabo: 嗯。
[END]

## Different topic [big_a.stage.dating.02]
Mode: vn | Trigger: stage_chat

big_a: 欸你，我們今天不要再聊作業了啦。
hsiabo: 好啊，聊什麼？
big_a: 你最近有看什麼電影嗎？
hsiabo: 有一部想看。
[END]

## Small victory [big_a.stage.relationship.01]
Mode: vn | Trigger: stage_chat

big_a: 欸你，我今天終於沒有遲到。
hsiabo: 喔不錯欸。
big_a: 哈哈哈，你怎麼講得像老師。
hsiabo: 沒有啦。
[END]

## A quiet day [big_a.stage.relationship.02]
Mode: vn | Trigger: stage_chat

big_a: 欸你今天先休息吧，明天再聊。
hsiabo: 好，妳也是。
big_a: 嗯，晚安。
hsiabo: 晚安。
[END]

## Two vocab cards [big_a.outing.library.01]
Mode: vn | Trigger: outing_confirmed

big_a: 欸你，這個字跟旁邊那個差在哪？
hsiabo: 一個是名詞，一個是形容詞。
big_a: 喔，難怪。
narrator: 兩人各寫下幾個容易混淆的字。
big_a: 欸你這張卡要不要留著？
hsiabo: 好啊，考前可以看。
big_a: 那下次換你出題。
hsiabo: 可以。
CHOICE 1: 輪流出一題複習。
  big_a: 欸好啊，不要出太難的。
  [END]
CHOICE 2: 先整理容易混淆的字。
  big_a: 對欸，這幾個真的很像。
  [END]

## Not about homework [big_a.outing.cafe.01]
Mode: vn | Trigger: outing_confirmed

big_a: 欸你，今天先不要聊 annotation 喔。
hsiabo: 哈哈，好。
big_a: 你最近有沒有看什麼好看的東西？
hsiabo: 有一部電影想看，還沒去。
big_a: 什麼電影？
hsiabo: 我找一下。
narrator: 這次聊天沒有任何作業內容。
big_a: 欸，這樣放學才像放學嘛。
CHOICE 1: 聊電影。
  big_a: 欸你傳片名給我，我想看一下。
  [END]
CHOICE 2: 問她最近有什麼開心的事。
  big_a: 喔！我上次那個報告終於交了。
  [END]

## Half an hour of nothing [big_a.outing.park.01]
Mode: vn | Trigger: outing_confirmed

big_a: 欸你，這邊坐一下好不好？
hsiabo: 好啊。
narrator: 兩人看著公園裡來回走動的人。
big_a: 今天真的不想再趕下一個地方。
hsiabo: 我也是。
big_a: 那我們等一下就回家吧。
hsiabo: 好，今天有休息到。
big_a: 對啊。
CHOICE 1: 坐一下再回去。
  big_a: 好，今天不想再趕了。
  [END]
CHOICE 2: 先確認回家時間。
  big_a: 欸對，我等一下還有事。
  [END]

## A shared menu [big_a.outing.restaurant.01]
Mode: vn | Trigger: outing_confirmed

big_a: 欸你要點什麼？
hsiabo: 我還在看。
big_a: 這個份量好像很大欸。
hsiabo: 那點兩樣就好了吧。
narrator: 餐點送到，份量果然超出預期。
big_a: 哈哈，我就說。
hsiabo: 下次記得不要點那麼多。
big_a: 好啦。
CHOICE 1: 把餐點份量記下來。
  big_a: 哈哈，下次不要忘記。
  [END]
CHOICE 2: 問她最想再吃哪一道。
  big_a: 我覺得那個小菜滿好吃的。
  [END]

## Quiet credits [big_a.outing.cinema.01]
Mode: vn | Trigger: outing_confirmed

big_a: 欸你，剛剛那段你有看懂嗎？
hsiabo: 有一點吧。
big_a: 我覺得那個角色其實滿累的。
hsiabo: 對，他一直沒有跟別人講。
narrator: 兩人留到片尾字幕快結束才起身。
big_a: 欸，這部滿好看的。
hsiabo: 嗯，我也喜歡。
big_a: 下次可以再找別部。
CHOICE 1: 聊角色的選擇。
  big_a: 欸對，我覺得他後來有改變。
  [END]
CHOICE 2: 分享另一個喜歡的片段。
  big_a: 喔，那段我也有印象。
  [END]

## Birthday wishes [birthday.big_a]
Mode: phone | Trigger: birthday_message

hsiabo: 欸，生日快樂！
big_a: 欸謝謝你！
hsiabo: 今天要不要休息一下不要寫作業？
big_a: 哈哈哈，我也想欸。
hsiabo: 那今天先好好玩。
[END]

