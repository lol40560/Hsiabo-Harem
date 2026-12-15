# Codex / Antigravity Development Prompts — 1.0

Use one prompt at a time. Suggested stack is Next.js, TypeScript, Phaser (client-only), React, Zustand, IndexedDB, Howler; choose compatible versions at implementation time and pin lockfile. No AI API, backend, login, actual payment, or private photo in git. Vercel deployment later. This pack does not install dependencies or implement anything.

## Common instructions — prepend each phase
```text
Read docs/01-MASTER-GDD.md through docs/06-ASSET-MANIFEST.md and the existing repo first. LOCKED rules outrank draft suggestions. Implement only the requested phase, preserving existing working behavior. Use TypeScript strict mode, data-driven authored content, original placeholder assets if final art is missing, and no external AI APIs or real payment integrations. Keep the world game-first, not dashboard-first. Never embed raw personal photos, private messages, identifying school details or unlicensed assets. Use fictional age-appropriate characters and nonsexual romance events; all money is simulated. Report decisions and gaps. Run lint, typecheck, tests, production build and browser smoke checks; provide screenshots where possible, exact commands/results, files changed, and a short handoff. Do not claim untested features work. Do not push or deploy unless requested. Stop after the phase acceptance criteria are met.
```

## Phase 0 — Foundation (first prompt)
```text
Create the foundation for Hsiabo's Harem in the current repo. If empty, initialize a compatible Next.js TypeScript app. Set up client-only Phaser host, React overlay layer, Zustand store, IndexedDB save adapter with schema version and migrations, deterministic seeded RNG, test framework and asset resolver with graceful local placeholders. Create a playable title screen with New Game, Continue, Gallery and Settings; New Game opens a basic world scene. Implement shared action transactions and a sample action that advances the game clock once. No elapsed-world-time on movement, modal open or wall clock. Build a content schema and validate sample data. Add README commands and AGENTS.md containing locked rules. Write unit tests for clock, effect transactions, clamping, save roundtrip, RNG and invalid data. Add browser smoke test for New Game → action → save → reload → Continue. Use original geometric placeholders, not final art. Do not build later gameplay yet.
```

### Proposed structure
```text
app/                         Next.js pages and entry
src/game/world/              Phaser scene, projection, collisions
src/game/core/               pure clock, economy, RNG, rules, transactions
src/game/state/              store, save, migrations
src/game/vn/                 authored scene runner and validators
src/game/minigames/          Rizz, vocabulary, annotation
src/game/ui/                 HUD, centered overlays, phone, VN, gallery
src/content/                 JSON data and schemas
public/assets/               approved final art / generated placeholders
docs/                        production kit
tests/                       unit + browser
```

State: version, saveId, day, minuteOfDay, scene, position, resources, relationships keyed by ID, scheduled events, flags, history, inventory, RNG seed/state, completed transaction IDs. Meta profile stores gallery/settings separately. A scene transition commits effects once; choices validated against current conditions. JSON conditions/effects use typed allowlisted operators, no eval or arbitrary code. Version migration and invalid save recovery required. Use data-driven content and stable asset keys. Keep gameplay state serializable; don't store Phaser objects.

## Phase 1 — Hsiabo Exists
```text
Implement bedroom isometric scene with walkable grid, depth sort, collisions, WASD/arrow movement, E interaction, touch fallback, camera, bed, desk, PC, door. Four-direction Chibi sprite resolver plus neutral idle; placeholder art supported. Confirmed study/HSR/rest/sleep actions update clock and energy exactly once. Idle animation does not advance time. Implement HUD and centered modal/dock pattern from UI Bible; Esc closes panel and restores world input. Save on stable action commits, manual slot save/load. Add browser tests: walk, blocked obstacle, modal focus, action time, energy 0 recovery, sleep and reload. Validate no horizontal scroll on mobile.
```

## Phase 2 — School Life
```text
Add classroom and corridor or scene transition. Hsiabo + exactly eight grey male classmates, QVB/Big C/Big A colored sprites, configurable additional grey female classmates; total class size TBD, not hardcoded as real. Use weekly seeded seating, one eligible behind NPC for quiz event, navigation, interaction and schedule. Add first-day authored intro and ordinary school conversations. Classroom actions advance time only after completion. Test count, seat assignment, repeatability, collisions, NPC interaction and save/reload.
```

## Phase 3 — Rizz Update
```text
Build 2D first-person class minigame with forward board and held-Space character view, six authored turn frames, state machine FORWARD/PRE_TURN/TURNED/RETURNING/FAKE_TURN, seeded randomized timings, fair visible warning, configurable assist mode. 30s default, points and combo per GDD, failure penalty and three-strike end, immediate stop if NPC objects. On keyup/pointerup/cancel/blur release; pause on hidden tab and require fresh input. No double scoring, repeat key exploit or repeated reward. Main clock advances 50 min once on class result. Test simulated timestamps, fake turn, release boundaries, tab blur, mobile pointer, duplicate completion. Use independently aligned frame files, not GIF delay as scoring logic.
```

## Phase 4 — Galgame + dating
```text
Implement authored VN engine: text, speaker, expression, BG, BGM, typewriter, backlog, choices, next nodes, conditions, bounded effects, seen/once/cooldown flags. No AI. Content validator catches missing nodes/assets, impossible links, unknown IDs. Add QVB/Big C/Big A initial relationship routes, ordinary conversations, six authored date scenes as target, date planner, time/money/Rizz checks, CP independent per character, explicit acceptance/rejection, friendship branch. Start with one complete end-to-end route then expand. Prevent duplicate rewards on replay/load. Tests: choice branch, locked option, stage gate, rejected date no full charge, double booking and cancellation, gallery replay no rewards.
```

## Phase 5 — Academic Hell
```text
Add 10-question/90-second vocab engine with sample questions labeled sample until real list provided; seed selection/shuffle, score and review. Once per quiz Ask behind opens fictional relationship-dependent scripted branch, report sets full quiz to zero, refusal or authored help possible; no real cheating methods. Add Secret Book, English literature assignment and short analysis activity, 7h maximum homework split into segments, grade report and warnings. Test deadline, score, zero branch, timer, time charge only once, quiz reload behavior. Add import schema for user-provided word list, do not invent source-specific entries.
```

## Phase 6 — Wallet, Phone and Vertical Slice
```text
Implement simulated occasional allowance and parents authorized card, monthly budget reset, cost checks, no real transactions; phone chat, The Boys group, two authored conflict/leave/rejoin events with ordinary peaceful chats dominating. Add bad ending logic with warnings and recovery, ending gallery, save slots. Connect bedroom/classroom/cafe loop, three heroines, 60–100 authored scenes target and six dates/three endings. Playtest at least one in-game week, including energy 0, late day, failed quiz and save/load. Document content counts accurately; do not pad with repeated boilerplate.
```

## Phase 7 — VEX
```text
Add VEX lab and competition scene, team all grey male NPCs, readiness/morale/actions, deterministic simple match scoring, Gia/JJ routes and phone events, captain responsibilities and conflict flags. No assumption about actual team size. Add tests for time conflicts and match progression. Keep optional assets replaceable.
```

## Phase 8 — 648 / dreams
```text
Add fictional HSR-inspired daily tasks, Stellar Jade counter and simulated 648 card transaction; no real payments, no monetized random rewards. Add Melody gaming chats and Silver Wolf/Sparkle dream-only comedy scenes using original placeholder art unless rights confirmed. No dream romance route. Test spending and bedtime triggers, repeated rewards and gallery. No copied official UI/audio.
```

## Phase 9 — Japan
```text
Implement Big J/Melody remote scripted events, optional virtual Japan trip with configured budget, holidays, homework, family approval and mutually confirmed meetup. Use fictional city and VN dates, add street/station/arcade as needed. Ensure remote route playable before trip. Test schedule, cost, decline and travel return.
```

## Phase 10 — Release polish
```text
Audit all seven routes, dialogue tone, accessibility, input handling, licensed art/audio, placeholder and missing asset reports, save migration, deterministic balance, all ending branches, responsive layouts. Run tests, production build and full browser smoke passes. Provide release checklist, known gaps, performance metrics and deployment instructions. Do not publish until user authorizes and asset permissions are confirmed.
```

## Content examples (illustrative, not finished scripts)
```json
{"id":"qvb.school.greeting.01","speaker":"qvb","background":"classroom_day","nodes":[{"id":"start","text":"Good morning, Hsiabo.","expression":"smile","next":"choice"},{"id":"choice","choices":[{"label":"Morning!","next":"end","effects":[{"type":"relationship_delta","character":"qvb","stat":"familiarity","value":1}]}]},{"id":"end","text":"See you in class.","end":true}],"cooldownDays":1}
```
Example vocabulary schema: id, word, partOfSpeech, definition, example, options, correctAnswer, sourceLabel, difficulty. Validate exactly one correct option where MCQ; spelling normalization explicit. All balance values configurable. Do not consider this one example a full script or vocabulary bank.
