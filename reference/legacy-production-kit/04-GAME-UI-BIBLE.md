# Game UI Bible — 1.0

## Principles
Game-first, scene-first. No SaaS dashboard, no sidebar of permanent cards, no giant stats blocks. Original Japanese anime art, ivory/sakura/sky/lavender with midnight text. Use character accents only for speaker tags and selected elements. Main play area fills viewport; stable 16:9 design coordinate system (1920×1080), scale within available canvas, responsive overlays respect safe areas. Use readable CJK sans-serif for mixed dialogue, restrained serif title. No copied game UI. Target keyboard/mouse first; mobile touch controls and scrollable panels. Reduced-motion, mute, text speed, keyboard remap where possible.

## Screen specifications
| Screen | Layout | Interaction / states |
|---|---|---|
| Title | full-bleed campus art, protagonist right, title and menu left | New Game, Continue (disabled if no valid save), Gallery, Settings; confirm overwrite |
| Exploration | isometric scene center, time/day top left, compact Rizz/Energy top right, bottom icon dock | WASD/arrows, E interact, touch tap-to-move or joystick; NPC name on proximity; unobstructed world |
| Life | same scene in bedroom; idle animation | Hsiabo sits/studies/games visually; only confirmed action changes time/resources |
| Galgame | full-screen background, up to 2–3 portraits, bottom translucent dialog box | click/Space advance, Enter select focused choice, speaker label, typewriter, backlog, auto, skip seen, save/load; no time advance while reading |
| Rizz | 2D seated POV; board view when released; character view while holding Space | 30s timer, score, combo, failures; no persistent warning label outside tutorial; visible turn frames; mobile hold button; pause on blur |
| Vocab | paper-style quiz overlay, current item, countdown, answer choices | keyboard/touch, Ask behind once, branch dialog, 0 score if reported; summary and review |
| Phone | centered phone-like panel, contacts, chat bubbles, group chat | authored message choices, unread indicators, date invitations; no free-text AI |
| Social | compact character portraits, relationship stage, relevant flags and CP | view route and invite; hide unavailable options with reason or disable with explanation |
| Schedule | week view and upcoming action | shows homework deadline, classes, competition, confirmed dates; warning on conflict |
| Wallet | cash, simulated parents card, monthly usage, purchase confirm | no real payment; insufficient funds/limit explicit |
| Date | planning panel then full-screen VN | select venue/time, confirm availability and cost, branch; no exploration minigame |
| Academic | grades, remaining annotation, study options | quiz review, action duration, recoverable warnings |
| Ending | scene art or simple original artwork, ending title and summary | load, new game, title; route ending may continue sandbox |
| Gallery | unlocked thumbnails / silhouettes | replay read-only, no reward, ending collection |

## Layout baseline
At 1920×1080: top HUD ~72 px; bottom dock ~90 px; world may extend underneath both. VN text box ~25% of scene height with comfortable padding; on small screens allow internal scroll and avoid portrait overlap. Dialogue options appear in centered column or lower-middle above text; never cover critical text. Keep visible focus ring and 44px touch targets. Avoid text smaller than ~14 CSS px on desktop at normal zoom. Use subtle shadows and short transitions (~150–250ms), no unnecessary glass on every element.

## Overlay contract
All dock panels are centered relative to the game viewport, not document scroll. One primary panel at a time; clicking selected dock item or Escape closes it; click another swaps panel; modal traps focus and restores it to trigger. Panel max-width ~680px (phone ~420px), max-height ~85dvh, overflow inside panel, not page. World position and animation remain stable, gameplay input is blocked while modal active. No accidental Space input leakage between VN, minigames and world. UI animation independent of game clock. Pause countdown on visibility loss; require explicit resume. Save allowed at stable checkpoints; during active minigame show clear restriction. Persist settings independently.

## Audio / feedback
Original or licensed BGM for title, classroom, evening, comedy, heartfelt scene, competition. Crossfade scene tracks; distinct SFX for selection, typing, bell, success, caught, message, result. Browser audio begins after user gesture. Global mute, separate music/effects volume, reduced typing sound. Never require audio to detect turn cues.

## Visual QA
Test 1440×900, 1280×720, 390×844 and landscape mobile. Check safe areas, no horizontal page scroll, no clipped text, all controls reachable with keyboard, modal centers and scrolls, no input conflicts. Test in actual browser with screenshots; ensure no jump between modes, no layout shift when art loads, text remains readable with placeholder assets. Do not claim finished visual quality until approved assets are imported.
