# Master GDD v3 — authoritative design

## Vision / scope
Anime School Life RPG × Galgame × action-based time management × comedy sandbox. Tagline: Born to Rizz. Forced to Annotate. Destined to Book. Single-player story, optional online social layer; no runtime generative AI. Web/macOS/Windows identical game content, web-first greybox now. Guest optional login after initial invite; Google + Email later. Ten timelines, local-first, desktop offline and later sync; friends + global and friends rankings + achievement shares. Invite-only gradually expanding to public if appropriate. Free infrastructure preferred. No mobile-native launch requirement; responsive web is a bonus. Native auto-update later. No live deploy now.

## Player experience
The main game world is isometric 2.5D, keyboard WASD and mouse click-to-move; connected campus plus travel menu city hubs. Small room fixed camera, large scene follow and zoom. Four modes: world exploration, life actions/autopilot, full-screen VN, minigames. World state persists across mode changes. Right sidebar, central popups. Player chooses how to balance school, robotics, MUN, social life and gaming. World time advances only by actions, not reading/idle movement or real elapsed time. A separately running animation clock brings the world alive. Infinite virtual calendar from Year 1 March 1 Monday. Ordinary classes fast-simulate; important ones have minigames. Energy only; no hunger/hygiene/stress bars. Fixed room with automatically placed earned memories, no decorating shop. Easy/Normal/Hard, Gallery + New Game+.

## Cast and voice
All are fictional working aliases; no real-person inference or photo-based romance. Hsiabo begins neutral, no designated crush. He sometimes abruptly says QVB to bros in unrelated conversations (count genuine occurrences only). Cheerful STEM/robotics-strong, literature weaker, talks softly around girls, scratches head. Uses emojis 🤔 🧐 🫩 and book 瘋了 fairly often; Kill me is occasional exaggerated frustration; other catchphrases sparingly: 就這樣吧, 叫！, 我求你了, “I'm here to tell you— we don't care” as one phrase. Less meme-heavy around girls. Claims not to study while secretly studying. VEX captain, all-male fictional team. HSR-like game resource hoarder, occasional 648 simulated purchase. Group chats usually peaceful, two rare conflicts, potential leave and later rejoin.

| ID | Voice / route |
|---|---|
| qvb | Chinese primarily, occasional English, polite 🙂; The Meaning of 🙂 |
| big_c | Indirect remarks, laughs with other girls, not constant direct insults; More Than a Punchline |
| big_a | Often starts 欸你, listens, shares her own concerns; Someone Who Listens |
| gia | Talks about ordinary life, not primarily VEX, met through cross-school events; More Than Robotics |
| jj | Talkative and energetic, MUN optional double delegate arc; Never a Boring Day |
| big_j | Former classmate in Japan, guiding and pointless questions, remote calls; Across the Distance |
| melody | Former classmate in Japan, game builds, laughter, saving resources; Beyond the Screen |

Class has 9 boys including protagonist; 8 unique bro IDs, generic grey male models; other classmates generic grey female. No actual classroom seating data. All seven routes start with normal relationships and allow friendship. No preferred girlfriend. Greybox can test fictional peer romance; no real likenesses, no points-for-consent. Gia peer eligibility explicit. Excluded: Karina/Alya, any official HSR game content or assets, sexual scenes, real payments, real classmates' private info, live AI, multiplayer shared world.

## Narrative
Use canonical 307 scenes, 7 routes × 8 core chapters, separate explicit interest, 35 additional outings, 105 daily/dialogue scenes including 84 stage chats, group chats, 32 endings and common scenes. Route chronology by prerequisites, later days, availability and player choice, not mandatory day number. Chapter themes: prologue Duality, Rizz, annotation weekend, cross-school VEX, social conflict, remote/Japan, something real, epilogue. JJ MUN invitation optional, two-day conference with preparatory activities and low-preparation fallback. Big J/Melody online from early days; physical Japan meetups need trip. No relationship necessary for success. Major good/friend endings continue life; only explicitly terminal global failure stops timeline. Gallery replay read-only. NG+ retains meta collection, resets relationship/time/money/room; special scripted events.

## Scope boundaries
All current features and supplied scripts playable in preview, not just a vertical slice. Implement progressively to control bugs, don't stop after initial room. Final art insertion later via registry. 1000+ event / 10k lines / 120 achievements / 70 memory candidates are production goals; pack has 307 scenes and 70 memories now. Provide actual achievement definitions for implemented triggers and label any planned entries. No promise of new authored dialogue every day in endless mode. Numerical tuning is proposed, not playtested; do not change user-confirmed mechanics without explaining. See rules/config for reproducible defaults.
