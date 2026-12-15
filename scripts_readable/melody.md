# melody — route, daily dialogue, outings and endings

## Daily check [melody.daily.01]
Mode: phone | Trigger: interaction

melody: daily done?
hsiabo: 剛做完
melody: finally HAHAHA
hsiabo: 🤔
[END]

## Banner question [melody.daily.02]
Mode: phone | Trigger: interaction

melody: 你會抽下一個嗎
hsiabo: 不知道 看一下
melody: BRO 你每次都這樣講
hsiabo: 我還在囤啊
[END]

## Late reply [melody.daily.03]
Mode: phone | Trigger: interaction

melody: hello???
hsiabo: 剛剛在讀書
melody: HAHAHA book 瘋了
hsiabo: 🫩
[END]

## Beyond the Screen [melody.ending.romance]
Mode: vn | Trigger: ending_ready

melody: hsr?
hsiabo: 等一下，我先吃飯。
melody: okayyy 晚點再聊。
melody: did you do daily
hsiabo: 還沒
melody: HAHAHA 你今天真的很忙喔
hsiabo: 對啊 先寫完東西
melody: okay 我也要先弄我的
hsiabo: 晚點聊
narrator: 兩人各自關掉遊戲訊息視窗，回到自己的生活。
[END]

## Same Time Tomorrow? [melody.ending.friendship]
Mode: vn | Trigger: ending_ready

melody: send your build later
hsiabo: 好
melody: HAHAHA 這次不要又選錯。
melody: send build
hsiabo: 等一下
melody: HAHAHA 你那套還沒換喔
hsiabo: 我真的刷不到好的
melody: same
narrator: 聊天回到原本熟悉的遊戲話題，不需要其他關係標籤。
[END]

## Last Seen a Long Time Ago [melody.ending.bad]
Mode: vn | Trigger: ending_ready

melody: 欸我前面說過最近不太想一直聊天了。
hsiabo: 喔好，抱歉。
narrator: 他停止發送新訊息，把注意力放回自己的生活。
narrator: 遊戲仍然可以照常登入，但 Melody 已經表示不希望繼續這段互動。
hsiabo: 喔。
narrator: 他沒有再用抽卡結果或新活動作為反覆聯絡的理由。
bro_04: bro 要不要來討論這個遊戲
hsiabo: 好啊
narrator: 他可以繼續玩遊戲，並尊重對方的選擇。
[END]

## A mutual decision [melody.mutual_interest]
Mode: vn | Trigger: interaction

melody: 欸，serious question。
hsiabo: 什麼？
melody: 我覺得跟你不只聊 HSR 也滿開心的。你有想過我們可以不只當朋友嗎？
CHOICE 1: 我也想多了解彼此。
  hsiabo: 有啊，我也有想過。
  melody: okay，那我們慢慢來。
  [END]
CHOICE 2: 我覺得當朋友就好。
  hsiabo: 我覺得我們當朋友就滿好的。
  narrator: 兩人尊重這次談話的結果。
  [END]

## Daily done? [melody.route.01]
Mode: phone | Trigger: interaction

melody: hsr?
hsiabo: 等一下，我還沒上。
melody: 你今天 daily 做了嗎
hsiabo: 還沒
melody: HAHAHA 快去做
melody: wait you havent logged in at all?
hsiabo: 剛回家
melody: HAHAHA 我剛才才做完
hsiabo: 今天有新的東西嗎
melody: 沒有啦 就平常那些
hsiabo: 喔喔
melody: 你今天作業很多？
hsiabo: 有一點
melody: 那你先寫啊 等一下再聊
narrator: Hsiabo 把遊戲視窗縮小，打開作業清單。
hsiabo: 我先把作業寫完。
[END]

## Jade hoarder [melody.route.02]
Mode: phone | Trigger: interaction

melody: how many jades rn
hsiabo: 我看一下
hsiabo: {{resources.stellar_jade}}
melody: 喔喔 你又存了多少
melody: 你到底在等誰
hsiabo: 還不知道 🤔
melody: 你每次都說要存
hsiabo: 本來就要存啊
melody: 然後下一次還是不抽 HAHAHA
hsiabo: 還沒看到想要的
melody: fair enough
hsiabo: 妳抽了嗎
melody: 還沒 我先看一下
hsiabo: 🧐
melody: why that emoji again
narrator: 兩人各自回到自己的遊戲畫面。
melody: HAHAHAHAHA 你繼續囤
[END]

## The build discussion [melody.route.03]
Mode: phone | Trigger: interaction

melody: send build
hsiabo: 等一下
melody: 欸你這個速度怎麼這樣 HAHA
hsiabo: 我還在刷啊
melody: wait 你那個是舊的配置嗎
hsiabo: 對啊 還沒換
melody: OH 難怪
hsiabo: 我剛剛刷了半天都沒有好的
melody: HAHAHA same
hsiabo: 妳現在用哪個
melody: 我找一下截圖
narrator: 兩人比較各自的配置，不需要在遊戲內進行多人戰鬥。
hsiabo: 喔 妳這個比較穩
melody: 對啊 但我還想改一點
CHOICE 1: 一起比較配隊。
  hsiabo: 妳覺得這兩個哪個比較好？
  melody: 看你要打什麼啊，先看隊友的速度。
  [END]
CHOICE 2: 問她自己的配置。
  hsiabo: 那妳的給我看一下
  melody: 好笑喔 等等不要笑我
  [END]

## Real life interrupt [melody.route.04]
Mode: phone | Trigger: interaction

melody: 今天怎麼這麼晚才上
melody: 你這個老師真的每週都給嗎
hsiabo: 差不多吧
melody: 那你假日不就都在寫
hsiabo: 有時候可以分開寫
melody: bro your calendar
hsiabo: 🫩
melody: HAHAHA 你今天剩多少
hsiabo: 剩一點點
melody: 那先弄完啦 不然明天又很累
narrator: Hsiabo 看了看時間，決定先處理剩下的作業。
hsiabo: 剛寫完 annotation
melody: 又是那個喔
hsiabo: 對啊
melody: BRO 你明天要上學吧
hsiabo: 嗯
melody: 那打完 daily 就睡啦
[END]

## An offline plan [melody.route.05]
Mode: phone | Trigger: interaction

hsiabo: 我可能假期會去日本
melody: WAIT when
hsiabo: 還在看日期
melody: ohhh 到時候有空可以出去
melody: 你這次會待幾天
hsiabo: 還不知道 大概幾天吧
melody: oh 那看時間
hsiabo: 妳假期有空嗎
melody: 有些天有 但我還沒看 schedule
hsiabo: 喔好
melody: 你不要又到最後一天才問 HAHAHA
hsiabo: 不會啦
melody: okay 確定再跟我講
narrator: 聊天又轉回了遊戲更新。
CHOICE 1: 確認行程後再約。
  hsiabo: 好 我日期確定再跟妳講
  melody: okayyy
  [END]
CHOICE 2: 先聊遊戲。
  hsiabo: 到時候再看吧 妳今天打完了嗎
  melody: 還沒 LOL
  [END]

## Offline encounter [melody.route.06]
Mode: vn | Trigger: meetup_confirmed

melody: 欸，好久不見！
hsiabo: hello，好久不見。
melody: HAHAHA 你真的來了欸。
hsiabo: 對啊，剛剛差點走錯出口。
melody: 我就跟你說那個出口比較難找。
hsiabo: 喔，那現在去哪？
melody: 你剛剛是不是差點走到另一個月台？
hsiabo: 沒有，我只是看一下。
melody: HAHAHAHA sure。
hsiabo: 那邊的指標真的有點亂。
melody: 好啦，我第一次來也走錯。
narrator: 兩人走過商店街，有一家店正在展示遊戲周邊。
melody: 欸你看那個，有點好笑。
hsiabo: 喔，真的欸。
melody: 你不會又要買吧？
hsiabo: 先看看而已。
melody: 附近有一間 arcade，要去看嗎？
[END]

## Away from the screen [melody.route.07]
Mode: vn | Trigger: date_confirmed

melody: 欸，這台看起來超難。
hsiabo: 試一下啊。
narrator: 兩人看了規則，決定先玩最簡單的模式。
melody: 等一下，你選了什麼？
hsiabo: 就這個啊。
melody: BRO 那個是 harder。
hsiabo: 蛤？
melody: HAHAHAHA 你看這個分數。
hsiabo: 我還沒熟悉操作啊。
melody: sure sure。
hsiabo: 那妳來一局。
narrator: Melody 的第一局也沒有過關。
hsiabo: 🤔
melody: OKAY 這台真的很難。
hsiabo: 對吧。
melody: 算了，我們去玩旁邊那個好了。
narrator: 這次兩個人先看完規則，再按下開始。
CHOICE 1: 一起把難度調回來。
  hsiabo: 喔喔，那我們換回去。
  melody: HAHAHA 好。
  narrator: 第一局很快結束。兩人一起笑了出來。
  melody: 你剛剛到底在按什麼？
  hsiabo: 我在看那個提示啊。
  melody: 好啦，再一局。
  narrator: 第二局比第一局順利很多。
  hsiabo: 欸，有過欸。
  melody: FINALLY。
  CHOICE 1: 去找個地方坐下聊天。
    hsiabo: 要不要休息一下？
    melody: 好，我想買喝的。
    narrator: 離開遊戲中心時，外面已經亮起路燈。
    melody: 你回去記得做 daily。
    hsiabo: 妳也還沒做吧？
    melody: HAHAHA 對。
    hsiabo: 那晚點再聊。
    melody: 好啊，bye！
    [END]
  CHOICE 2: 問她平常還會玩什麼。
    hsiabo: 妳平常除了 HSR 還玩什麼？
    melody: 很多啊，看我朋友最近在玩什麼。
    narrator: 離開遊戲中心時，外面已經亮起路燈。
    melody: 你回去記得做 daily。
    hsiabo: 妳也還沒做吧？
    melody: HAHAHA 對。
    hsiabo: 那晚點再聊。
    melody: 好啊，bye！
    [END]
CHOICE 2: 挑戰一局再說。
  hsiabo: 都選了，打一局看看。
  melody: okay，輸了不要怪我。
  narrator: 第一局很快結束。兩人一起笑了出來。
  melody: 你剛剛到底在按什麼？
  hsiabo: 我在看那個提示啊。
  melody: 好啦，再一局。
  narrator: 第二局比第一局順利很多。
  hsiabo: 欸，有過欸。
  melody: FINALLY。
  CHOICE 1: 去找個地方坐下聊天。
    hsiabo: 要不要休息一下？
    melody: 好，我想買喝的。
    narrator: 離開遊戲中心時，外面已經亮起路燈。
    melody: 你回去記得做 daily。
    hsiabo: 妳也還沒做吧？
    melody: HAHAHA 對。
    hsiabo: 那晚點再聊。
    melody: 好啊，bye！
    [END]
  CHOICE 2: 問她平常還會玩什麼。
    hsiabo: 妳平常除了 HSR 還玩什麼？
    melody: 很多啊，看我朋友最近在玩什麼。
    narrator: 離開遊戲中心時，外面已經亮起路燈。
    melody: 你回去記得做 daily。
    hsiabo: 妳也還沒做吧？
    melody: HAHAHA 對。
    hsiabo: 那晚點再聊。
    melody: 好啊，bye！
    [END]

## An honest conversation [melody.route.08]
Mode: vn | Trigger: interaction

melody: 欸你等一下是不是要回去了？
hsiabo: 對啊。
melody: okay，那你剛剛想說什麼？
narrator: 商場出口的玻璃門外，傍晚的街道開始亮燈。
melody: 你回去之後還是會每天上嗎？
hsiabo: 有空就上啊。
melody: HAHAHA 你終於不是說一定要 daily。
hsiabo: 有時候真的太忙了。
melody: yeah understandable。
hsiabo: 我覺得最近跟妳聊的不只是遊戲。
melody: 喔，也是欸。
hsiabo: 所以想跟妳講一下我自己的想法。
narrator: 她收起手機，等他把話講完。
melody: okay, go on。
CHOICE 1: 在已經確認雙方有意願的前提下，提出交往。
  hsiabo: 我覺得跟妳不只是打遊戲也滿好聊的。妳想不想試著交往？
  melody: 喔……可以啊。但不要因為這樣每天都熬夜啦。
  hsiabo: 好。
  melody: HAHAHA okay。
  [END]
CHOICE 2: 選擇維持友情。
  hsiabo: 覺得我們當遊戲好友就很好，回台灣還是可以聊。
  melody: ofc，記得你的 daily。
  [END]

## Daily login [melody.stage.acquaintances.01]
Mode: phone | Trigger: stage_chat

melody: hsr?
hsiabo: 等一下
melody: HAHAHA 你還沒上喔
hsiabo: 還沒
[END]

## Banner [melody.stage.acquaintances.02]
Mode: phone | Trigger: stage_chat

melody: did you see the banner
hsiabo: 有啊
melody: 你會抽嗎
hsiabo: 應該不會
[END]

## Bad build [melody.stage.friends.01]
Mode: phone | Trigger: stage_chat

melody: send build
hsiabo: 等一下
melody: BRO 那個配置 HAHAHA
hsiabo: 我還在改啊
[END]

## Jade again [melody.stage.friends.02]
Mode: phone | Trigger: stage_chat

melody: 你現在又存多少了
hsiabo: 很多
melody: HAHAHA 這答案跟上次一樣
hsiabo: 🧐
[END]

## English again [melody.stage.close_friends.01]
Mode: phone | Trigger: stage_chat

melody: annotation again?
hsiabo: 對啊
melody: bro 你週末真的沒了
hsiabo: 🫩
[END]

## Different game [melody.stage.close_friends.02]
Mode: phone | Trigger: stage_chat

melody: 你最近有玩別的嗎
hsiabo: 沒什麼
melody: ohhh 我有看到一個新遊戲
hsiabo: 好玩嗎
[END]

## Later tonight [melody.stage.mutual_interest.01]
Mode: phone | Trigger: stage_chat

melody: free later?
hsiabo: 九點之後吧
melody: okay 我先去吃飯
hsiabo: 好
[END]

## Travel question [melody.stage.mutual_interest.02]
Mode: phone | Trigger: stage_chat

melody: 你日本日期確定沒
hsiabo: 還沒
melody: HAHAHA okay 不急
hsiabo: 確定再講
[END]

## Arcade rematch [melody.stage.dating.01]
Mode: phone | Trigger: stage_chat

melody: 你上次那個分數還記得嗎
hsiabo: 不要講了
melody: HAHAHAHA rematch next time
hsiabo: 好啊
[END]

## Offline afternoon [melody.stage.dating.02]
Mode: phone | Trigger: stage_chat

melody: 今天不要聊遊戲好了
hsiabo: 好啊 要聊什麼
melody: idk 你最近學校怎樣
hsiabo: 還好啦
[END]

## Go to sleep [melody.stage.relationship.01]
Mode: phone | Trigger: stage_chat

melody: bro go sleep
hsiabo: 等一下就睡
melody: 你上次也這樣講 HAHAHA
hsiabo: 這次真的
[END]

## Own plans [melody.stage.relationship.02]
Mode: phone | Trigger: stage_chat

melody: 今天我跟朋友出去 晚點聊
hsiabo: okay
melody: 記得不要只打遊戲 HAHA
hsiabo: 🤔
[END]

## Difficulty selection [melody.outing.arcade.01]
Mode: vn | Trigger: outing_confirmed

melody: bro 你確定不是 hard mode?
hsiabo: 這次不是
narrator: 兩人確認螢幕上的模式名稱。
melody: okay good HAHAHA
hsiabo: 妳不要又提前按
melody: 我上次是意外
narrator: 第二局兩人的分數都有進步。
melody: HAHAHA finally
CHOICE 1: 換另一台簡單的。
  melody: HAHAHA good idea
  [END]
CHOICE 2: 再合作挑戰一次。
  melody: okay this time read the instructions
  [END]

## Offline daily [melody.outing.cafe.01]
Mode: vn | Trigger: outing_confirmed

melody: 你今天 daily 做了沒
hsiabo: 還沒
melody: HAHAHA 你終於沒先打
hsiabo: 回去再做啊
narrator: 兩人把手機收起來，看看店內的甜點。
melody: 欸這個看起來不錯
hsiabo: 那妳點這個啊
melody: okay
CHOICE 1: 聊一部最近看過的作品。
  melody: ohhh 我還沒看那個
  [END]
CHOICE 2: 問她最近忙什麼。
  melody: 有一個作業剛弄完 HAHA
  [END]

## No loading screen [melody.outing.park.01]
Mode: vn | Trigger: outing_confirmed

melody: 這邊畫面滿好看的欸
hsiabo: 妳講得像遊戲
melody: HAHAHAHA real life graphics
narrator: 兩人走過河邊的步道。
hsiabo: 這邊滿安靜的
melody: yeah 而且不用一直看手機
hsiabo: 對啊
melody: 等一下去買喝的？
CHOICE 1: 把手機收起來散步。
  melody: yeah no daily for now
  [END]
CHOICE 2: 提議先去買飲料。
  melody: okay 我也渴了
  [END]

## The 648 joke [melody.outing.restaurant.01]
Mode: vn | Trigger: outing_confirmed

melody: 你看這個套餐多少
hsiabo: 648
melody: HAHAHAHA 你熟悉的數字
hsiabo: 🧐
narrator: 兩人笑完後重新比較菜單與預算。
hsiabo: 我覺得點這個就好
melody: yeah 不用點那麼多
hsiabo: 好
CHOICE 1: 按照預算點餐。
  melody: HAHAHA financial responsibility
  [END]
CHOICE 2: 問她最想點哪一道。
  melody: 這個吧 看起來不錯
  [END]

## Unexpected plot twist [melody.outing.cinema.01]
Mode: vn | Trigger: outing_confirmed

melody: HAHAHA 你剛剛有猜到嗎
hsiabo: 沒有欸
melody: 我也是 那段真的很突然
hsiabo: 前面好像有提示
narrator: 兩人開始討論前後呼應的細節。
melody: ohhh 那我剛剛沒注意
hsiabo: 我也是後來才想到
melody: 下次再找一部來看
CHOICE 1: 聊前面伏筆。
  melody: OH 原來那句是這個意思
  [END]
CHOICE 2: 分享下一次想看的電影。
  melody: okay 有空再去 HAHA
  [END]

## Birthday wishes [birthday.melody]
Mode: phone | Trigger: birthday_message

hsiabo: happy birthday
melody: THANKSS HAHAHA
hsiabo: 今天有抽嗎
melody: 沒有啦 我跟朋友出去
hsiabo: okay have fun
[END]

