# Muse Missing Assets Request — Hsiabo's Harem (Project Sakura V)

## Copy-Paste Message for Muse

> Hi Muse — we have synced all available approved assets into the canonical repository (`700 / 1,150` registry slots + `17` UI slots are now live, including all 24 world references, all 76 portraits, all 23 backgrounds, all 24 props, all 18 rizz frames, and the 84 SAKURA_V5 wave 1–5 assets).
>
> There are **450 registry slots** still falling back to greybox SVG placeholders because we could not find their master files in `HSIABO_PRODUCTION` or `Hsiabo_Sakura_V_Migration_r070`:
> 1. **160 Hsiabo 4-direction chibi action frames** (`ne`, `nw`, `se`, `sw` across 9 actions). *Note: we do see 52 non-directional frames in `Missing12_Unpacked/.../hsiabo/chibi/anim/`, so please let us know where the 4-direction sets are—or confirm if you want us to mirror/map from `anim/`.*
> 2. **70 Memory collectible icons** (`memory.<character>.*`, 10 per heroine across all 7 heroines).
> 3. **220 Scene / Stage / Outing / Daily / Boys / Ending CGs** (`cg/*.webp`).
>
> Could you tell us where these files are stored (or which ones have not been rendered yet)? Full canonical key list is below.

## 1. Hsiabo Directional Chibi Action Sprites (160 frames)

All 4 isometric directions (`ne`, `nw`, `se`, `sw`) are missing for these 9 Hsiabo actions (idle/walk for Hsiabo and all 7 heroines are already 100% implemented):

- **`embarrassed`** (16 frames): `characters/hsiabo/chibi/{ne,nw,se,sw}/embarrassed_00.png .. embarrassed_03.png`
- **`pc`** (16 frames): `characters/hsiabo/chibi/{ne,nw,se,sw}/pc_00.png .. pc_03.png`
- **`phone`** (16 frames): `characters/hsiabo/chibi/{ne,nw,se,sw}/phone_00.png .. phone_03.png`
- **`scratch`** (32 frames): `characters/hsiabo/chibi/{ne,nw,se,sw}/scratch_00.png .. scratch_07.png`
- **`sit`** (16 frames): `characters/hsiabo/chibi/{ne,nw,se,sw}/sit_00.png .. sit_03.png`
- **`sleep`** (16 frames): `characters/hsiabo/chibi/{ne,nw,se,sw}/sleep_00.png .. sleep_03.png`
- **`study`** (16 frames): `characters/hsiabo/chibi/{ne,nw,se,sw}/study_00.png .. study_03.png`
- **`talking`** (16 frames): `characters/hsiabo/chibi/{ne,nw,se,sw}/talking_00.png .. talking_03.png`
- **`thinking`** (16 frames): `characters/hsiabo/chibi/{ne,nw,se,sw}/thinking_00.png .. thinking_03.png`

## 2. Memory Collectible Icons (70 items)

### `big_a` (10)
- `memory.big_a.cup_charm` — Cup charm
- `memory.big_a.encouragement_card` — Encouragement Card
- `memory.big_a.leaf_card` — Park memory card
- `memory.big_a.menu_card` — Menu souvenir
- `memory.big_a.notebook` — Notebook
- `memory.big_a.pen` — Pen
- `memory.big_a.snack_wrapper` — Snack Wrapper
- `memory.big_a.study_card` — Vocabulary study card
- `memory.big_a.tea_bag` — Tea Bag
- `memory.big_a.ticket` — Movie ticket stub

### `big_c` (10)
- `memory.big_c.arcade_keychain` — Arcade keychain
- `memory.big_c.game_token` — Game Token
- `memory.big_c.joke_card` — Joke Card
- `memory.big_c.meme_bookmark` — Meme bookmark
- `memory.big_c.meme_sticker` — Meme sticker
- `memory.big_c.novelty_toy` — Novelty Toy
- `memory.big_c.park_postcard` — Park postcard
- `memory.big_c.puzzle_pin` — Puzzle Pin
- `memory.big_c.sticker_sheet` — Sticker Sheet
- `memory.big_c.ticket` — Movie ticket stub

### `big_j` (10)
- `memory.big_j.arcade_keychain` — Arcade keychain
- `memory.big_j.cafe_card` — Cafe postcard
- `memory.big_j.menu_card` — Menu souvenir
- `memory.big_j.omamori_style_charm` — Omamori Style Charm
- `memory.big_j.origami` — Origami
- `memory.big_j.river_postcard` — Riverside postcard
- `memory.big_j.station_card` — Station Card
- `memory.big_j.ticket` — Movie ticket stub
- `memory.big_j.train_ticket` — Train Ticket
- `memory.big_j.travel_pin` — Travel Pin

### `gia` (10)
- `memory.gia.cafe_card` — Cafe postcard
- `memory.gia.figurine` — Mini figurine
- `memory.gia.leaf_card` — Park memory card
- `memory.gia.menu_card` — Menu souvenir
- `memory.gia.mini_figurine` — Mini Figurine
- `memory.gia.postcard` — Postcard
- `memory.gia.souvenir_pin` — Souvenir Pin
- `memory.gia.stationery` — Stationery
- `memory.gia.ticket` — Movie ticket stub
- `memory.gia.travel_charm` — Travel Charm

### `jj` (10)
- `memory.jj.arcade_keychain` — Arcade keychain
- `memory.jj.delegate_card` — Delegate Card
- `memory.jj.event_pin` — Event Pin
- `memory.jj.lanyard` — Lanyard
- `memory.jj.leaf_card` — Park memory card
- `memory.jj.mun_badge` — Mun Badge
- `memory.jj.park_badge` — Amusement park badge
- `memory.jj.speech_card` — Speech practice card
- `memory.jj.ticket` — Movie ticket stub
- `memory.jj.yellow_charm` — Yellow Charm

### `melody` (10)
- `memory.melody.arcade_keychain` — Arcade keychain
- `memory.melody.cafe_card` — Cafe postcard
- `memory.melody.controller_pin` — Controller Pin
- `memory.melody.game_card` — Game Card
- `memory.melody.menu_card` — Menu souvenir
- `memory.melody.mini_figurine` — Mini Figurine
- `memory.melody.pixel_sticker` — Pixel Sticker
- `memory.melody.river_postcard` — Riverside postcard
- `memory.melody.star_charm` — Star Charm
- `memory.melody.ticket` — Movie ticket stub

### `qvb` (10)
- `memory.qvb.bookmark` — Bookmark
- `memory.qvb.cafe_card` — Cafe postcard
- `memory.qvb.leaf_card` — Park memory card
- `memory.qvb.menu_card` — Menu souvenir
- `memory.qvb.notebook` — Notebook
- `memory.qvb.pencil` — Pencil
- `memory.qvb.sticky_note` — Sticky Note
- `memory.qvb.tea_charm` — Tea Charm
- `memory.qvb.thank_you_card` — Thank You Card
- `memory.qvb.ticket` — Movie ticket stub

## 3. Missing CGs (220 images)

Expected format: 16:9 WebP/PNG (`1920x1080` master or `1280x720` runtime).

### `academic` (2)
- `cg/academic.annotation_finished.webp`
- `cg/academic.warning.webp`

### `big_a` (25)
- `cg/big_a.daily.01.webp`
- `cg/big_a.daily.02.webp`
- `cg/big_a.daily.03.webp`
- `cg/big_a.mutual_interest.webp`
- `cg/big_a.outing.cafe.01.webp`
- `cg/big_a.outing.cinema.01.webp`
- `cg/big_a.outing.library.01.webp`
- `cg/big_a.outing.park.01.webp`
- `cg/big_a.outing.restaurant.01.webp`
- `cg/big_a.route.01.webp`
- `cg/big_a.route.02.webp`
- `cg/big_a.route.03.webp`
- `cg/big_a.route.05.webp`
- `cg/big_a.stage.acquaintances.01.webp`
- `cg/big_a.stage.acquaintances.02.webp`
- `cg/big_a.stage.close_friends.01.webp`
- `cg/big_a.stage.close_friends.02.webp`
- `cg/big_a.stage.dating.01.webp`
- `cg/big_a.stage.dating.02.webp`
- `cg/big_a.stage.friends.01.webp`
- `cg/big_a.stage.friends.02.webp`
- `cg/big_a.stage.mutual_interest.01.webp`
- `cg/big_a.stage.mutual_interest.02.webp`
- `cg/big_a.stage.relationship.01.webp`
- `cg/big_a.stage.relationship.02.webp`

### `big_c` (25)
- `cg/big_c.daily.01.webp`
- `cg/big_c.daily.02.webp`
- `cg/big_c.daily.03.webp`
- `cg/big_c.mutual_interest.webp`
- `cg/big_c.outing.arcade.01.webp`
- `cg/big_c.outing.cafe.01.webp`
- `cg/big_c.outing.cinema.01.webp`
- `cg/big_c.outing.library.01.webp`
- `cg/big_c.outing.park.01.webp`
- `cg/big_c.route.01.webp`
- `cg/big_c.route.02.webp`
- `cg/big_c.route.03.webp`
- `cg/big_c.route.04.webp`
- `cg/big_c.stage.acquaintances.01.webp`
- `cg/big_c.stage.acquaintances.02.webp`
- `cg/big_c.stage.close_friends.01.webp`
- `cg/big_c.stage.close_friends.02.webp`
- `cg/big_c.stage.dating.01.webp`
- `cg/big_c.stage.dating.02.webp`
- `cg/big_c.stage.friends.01.webp`
- `cg/big_c.stage.friends.02.webp`
- `cg/big_c.stage.mutual_interest.01.webp`
- `cg/big_c.stage.mutual_interest.02.webp`
- `cg/big_c.stage.relationship.01.webp`
- `cg/big_c.stage.relationship.02.webp`

### `big_j` (25)
- `cg/big_j.daily.01.webp`
- `cg/big_j.daily.02.webp`
- `cg/big_j.daily.03.webp`
- `cg/big_j.mutual_interest.webp`
- `cg/big_j.outing.arcade.01.webp`
- `cg/big_j.outing.cafe.01.webp`
- `cg/big_j.outing.cinema.01.webp`
- `cg/big_j.outing.restaurant.01.webp`
- `cg/big_j.route.01.webp`
- `cg/big_j.route.02.webp`
- `cg/big_j.route.03.webp`
- `cg/big_j.route.04.webp`
- `cg/big_j.route.05.webp`
- `cg/big_j.stage.acquaintances.01.webp`
- `cg/big_j.stage.acquaintances.02.webp`
- `cg/big_j.stage.close_friends.01.webp`
- `cg/big_j.stage.close_friends.02.webp`
- `cg/big_j.stage.dating.01.webp`
- `cg/big_j.stage.dating.02.webp`
- `cg/big_j.stage.friends.01.webp`
- `cg/big_j.stage.friends.02.webp`
- `cg/big_j.stage.mutual_interest.01.webp`
- `cg/big_j.stage.mutual_interest.02.webp`
- `cg/big_j.stage.relationship.01.webp`
- `cg/big_j.stage.relationship.02.webp`

### `boys` (18)
- `cg/boys.expansion.01.webp`
- `cg/boys.expansion.02.webp`
- `cg/boys.expansion.03.webp`
- `cg/boys.expansion.04.webp`
- `cg/boys.expansion.05.webp`
- `cg/boys.expansion.06.webp`
- `cg/boys.expansion.07.webp`
- `cg/boys.expansion.08.webp`
- `cg/boys.expansion.09.webp`
- `cg/boys.expansion.10.webp`
- `cg/boys.expansion.11.webp`
- `cg/boys.expansion.12.webp`
- `cg/boys.normal.01.webp`
- `cg/boys.normal.02.webp`
- `cg/boys.qvb.02.webp`
- `cg/boys.war.01.webp`
- `cg/boys.war.02.webp`
- `cg/boys.war.rejoin.webp`

### `gia` (25)
- `cg/gia.daily.01.webp`
- `cg/gia.daily.02.webp`
- `cg/gia.daily.03.webp`
- `cg/gia.mutual_interest.webp`
- `cg/gia.outing.arcade.01.webp`
- `cg/gia.outing.cafe.01.webp`
- `cg/gia.outing.cinema.01.webp`
- `cg/gia.outing.park.01.webp`
- `cg/gia.outing.restaurant.01.webp`
- `cg/gia.route.01.webp`
- `cg/gia.route.02.webp`
- `cg/gia.route.03.webp`
- `cg/gia.route.04.webp`
- `cg/gia.stage.acquaintances.01.webp`
- `cg/gia.stage.acquaintances.02.webp`
- `cg/gia.stage.close_friends.01.webp`
- `cg/gia.stage.close_friends.02.webp`
- `cg/gia.stage.dating.01.webp`
- `cg/gia.stage.dating.02.webp`
- `cg/gia.stage.friends.01.webp`
- `cg/gia.stage.friends.02.webp`
- `cg/gia.stage.mutual_interest.01.webp`
- `cg/gia.stage.mutual_interest.02.webp`
- `cg/gia.stage.relationship.01.webp`
- `cg/gia.stage.relationship.02.webp`

### `jj` (32)
- `cg/jj.daily.01.webp`
- `cg/jj.daily.02.webp`
- `cg/jj.daily.03.webp`
- `cg/jj.mun.01.webp`
- `cg/jj.mun.02.webp`
- `cg/jj.mun.03.webp`
- `cg/jj.mun.04.webp`
- `cg/jj.mun.05.webp`
- `cg/jj.mun.06.webp`
- `cg/jj.mun.07.webp`
- `cg/jj.mutual_interest.webp`
- `cg/jj.outing.amusement_park.01.webp`
- `cg/jj.outing.arcade.01.webp`
- `cg/jj.outing.cafe.01.webp`
- `cg/jj.outing.cinema.01.webp`
- `cg/jj.outing.park.01.webp`
- `cg/jj.route.01.webp`
- `cg/jj.route.02.webp`
- `cg/jj.route.05.webp`
- `cg/jj.route.06.webp`
- `cg/jj.stage.acquaintances.01.webp`
- `cg/jj.stage.acquaintances.02.webp`
- `cg/jj.stage.close_friends.01.webp`
- `cg/jj.stage.close_friends.02.webp`
- `cg/jj.stage.dating.01.webp`
- `cg/jj.stage.dating.02.webp`
- `cg/jj.stage.friends.01.webp`
- `cg/jj.stage.friends.02.webp`
- `cg/jj.stage.mutual_interest.01.webp`
- `cg/jj.stage.mutual_interest.02.webp`
- `cg/jj.stage.relationship.01.webp`
- `cg/jj.stage.relationship.02.webp`

### `melody` (25)
- `cg/melody.daily.01.webp`
- `cg/melody.daily.02.webp`
- `cg/melody.daily.03.webp`
- `cg/melody.mutual_interest.webp`
- `cg/melody.outing.arcade.01.webp`
- `cg/melody.outing.cafe.01.webp`
- `cg/melody.outing.cinema.01.webp`
- `cg/melody.outing.park.01.webp`
- `cg/melody.outing.restaurant.01.webp`
- `cg/melody.route.01.webp`
- `cg/melody.route.02.webp`
- `cg/melody.route.04.webp`
- `cg/melody.route.05.webp`
- `cg/melody.stage.acquaintances.01.webp`
- `cg/melody.stage.acquaintances.02.webp`
- `cg/melody.stage.close_friends.01.webp`
- `cg/melody.stage.close_friends.02.webp`
- `cg/melody.stage.dating.01.webp`
- `cg/melody.stage.dating.02.webp`
- `cg/melody.stage.friends.01.webp`
- `cg/melody.stage.friends.02.webp`
- `cg/melody.stage.mutual_interest.01.webp`
- `cg/melody.stage.mutual_interest.02.webp`
- `cg/melody.stage.relationship.01.webp`
- `cg/melody.stage.relationship.02.webp`

### `mun` (1)
- `cg/mun.unprepared_arrival.webp`

### `quiz` (4)
- `cg/quiz.good.webp`
- `cg/quiz.helped.webp`
- `cg/quiz.refused.webp`
- `cg/quiz.reported.webp`

### `qvb` (25)
- `cg/qvb.daily.01.webp`
- `cg/qvb.daily.02.webp`
- `cg/qvb.daily.03.webp`
- `cg/qvb.mutual_interest.webp`
- `cg/qvb.outing.cafe.01.webp`
- `cg/qvb.outing.cinema.01.webp`
- `cg/qvb.outing.library.01.webp`
- `cg/qvb.outing.park.01.webp`
- `cg/qvb.outing.restaurant.01.webp`
- `cg/qvb.route.01.webp`
- `cg/qvb.route.02.webp`
- `cg/qvb.route.04.webp`
- `cg/qvb.route.05.webp`
- `cg/qvb.stage.acquaintances.01.webp`
- `cg/qvb.stage.acquaintances.02.webp`
- `cg/qvb.stage.close_friends.01.webp`
- `cg/qvb.stage.close_friends.02.webp`
- `cg/qvb.stage.dating.01.webp`
- `cg/qvb.stage.dating.02.webp`
- `cg/qvb.stage.friends.01.webp`
- `cg/qvb.stage.friends.02.webp`
- `cg/qvb.stage.mutual_interest.01.webp`
- `cg/qvb.stage.mutual_interest.02.webp`
- `cg/qvb.stage.relationship.01.webp`
- `cg/qvb.stage.relationship.02.webp`

### `special` (10)
- `cg/special.birthday_npc.webp`
- `cg/special.birthday_player.webp`
- `cg/special.christmas.webp`
- `cg/special.lantern.webp`
- `cg/special.midterm_week.webp`
- `cg/special.moon.webp`
- `cg/special.new_semester.webp`
- `cg/special.new_year.webp`
- `cg/special.ngplus.webp`
- `cg/special.valentine.webp`

### `vex` (1)
- `cg/vex.debrief.webp`

### `wallet` (2)
- `cg/wallet.648.webp`
- `cg/wallet.allowance.webp`
