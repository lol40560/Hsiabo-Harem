# Audio Integration Contract (`v3.6A`)

**Machine-Readable Contract**: [`config/audio-contract.json`](../config/audio-contract.json)  
**Runtime Engine**: [`apps/game/src/audio/soundEngine.ts`](../apps/game/src/audio/soundEngine.ts)  
**Release Status**: `unapproved_placeholder_only` — **Zero external or unapproved audio files are bundled.** The previously noted 91 SFX and 57 BGM candidates remain excluded and unapproved until rights clearance and explicit owner approval.

---

## 1. Bus Architecture & Volume Controls

| Bus | Default Gain | Ducking Rules | User Setting Mapping |
|---|---|---|---|
| `master` | `0.65` | `0` when `muted === true` or page hidden | `accountMeta.settings.audioVolume` & `muted` |
| `bgm` | `0.55` | `0.85×` on VN choices; `0.75×` during minigames | Derived under `master` (per-bus UI slider deferred to v3.6B) |
| `sfx` | `0.80` | None | Derived under `master` |
| `ui` | `0.75` | None | Derived under `master` |
| `ambience` | `0.45` | None | Derived under `master` |

---

## 2. Logical SFX IDs (`20` Contracts)

All 20 logical SFX IDs route through `soundEngine.playSfx(id)` and fall back to deterministic synthesized Web Audio tones when `approvalStatus !== 'approved'` or `approvedPath === null`:

| Logical ID | Bus | Polyphony | Synth Fallback | Trigger Surface |
|---|---|---|---|---|
| `sfx/ui_click` | `ui` | 4 | `playClick` | Modal open/close/toggle, VN choice select |
| `sfx/ui_page` | `ui` | 3 | `playPage` | VN advance line |
| `sfx/ui_success` | `ui` | 2 | `playSuccess` | Core command success |
| `sfx/ui_error` | `ui` | 2 | `playError` | Validation / action failure |
| `sfx/ui_save_confirm` | `ui` | 1 | `playSuccess` | Manual save / checkpoint |
| `sfx/world_footstep` | `sfx` | 2 | `playFootstep` | Overworld step |
| `sfx/world_door` | `sfx` | 2 | `playDoor` | Map / portal transition |
| `sfx/school_bell` | `ambience` | 1 | `playBell` | Class attendance |
| `sfx/phone_notify` | `ui` | 2 | `playPhone` | Incoming phone thread/alert |
| `sfx/phone_send` | `ui` | 2 | `playClick` | Phone chat reply |
| `sfx/vn_advance` | `ui` | 2 | `playPage` | VN line advance |
| `sfx/vn_choice` | `ui` | 2 | `playClick` | VN choice pick |
| `sfx/memory_unlock` | `sfx` | 1 | `playSuccess` | Collectible memory unlocked |
| `sfx/rizz_warning` | `sfx` | 1 | `playError` | Rizz shoulder warning cue |
| `sfx/rizz_caught` | `sfx` | 1 | `playError` | Rizz eye-contact miss |
| `sfx/rizz_perfect` | `sfx` | 2 | `playSuccess` | Rizz perfect dodge |
| `sfx/vex_score` | `sfx` | 2 | `playSuccess` | VEX autonomous/driver score |
| `sfx/vocab_correct` | `sfx` | 2 | `playSuccess` | Vocab quiz correct answer |
| `sfx/vocab_wrong` | `sfx` | 2 | `playError` | Vocab quiz wrong answer |
| `sfx/sleep_chime` | `ambience` | 1 | `playBell` | Sleep until 07:00 transition |

---

## 3. Logical BGM Context IDs (`14` Contracts)

`soundEngine.resolveBgmContext(...)` resolves context deterministically from `{ route, playScreen, mapId, timeTheme, inJapan, activeSceneCategory, activeModal }`. Until `approvalStatus === 'approved'`, `transitionBgm` updates state telemetry and remains **silent**:

| Context ID | Loop Start (s) | Fade In (ms) | Fade Out (ms) | Crossfade (ms) | Target LUFS |
|---|---:|---:|---:|---:|---:|
| `bgm/title_sakura` | 0 | 600 | 400 | 500 | -16 |
| `bgm/home_morning` | 0 | 500 | 450 | 600 | -18 |
| `bgm/home_night` | 0 | 600 | 500 | 700 | -19 |
| `bgm/campus_day` | 0 | 450 | 400 | 550 | -17 |
| `bgm/campus_dusk` | 0 | 550 | 450 | 650 | -18 |
| `bgm/city_taipei` | 0 | 450 | 400 | 550 | -17 |
| `bgm/japan_spring` | 0 | 600 | 500 | 700 | -17 |
| `bgm/vn_daily` | 0 | 400 | 400 | 500 | -18 |
| `bgm/vn_emotional` | 0 | 650 | 550 | 750 | -19 |
| `bgm/vn_tension` | 0 | 250 | 350 | 400 | -16 |
| `bgm/vn_ending` | 0 | 800 | 700 | 900 | -17 |
| `bgm/minigame_rizz` | 0 | 200 | 300 | 350 | -16 |
| `bgm/minigame_vex` | 0 | 200 | 300 | 350 | -16 |
| `bgm/minigame_quiz` | 0 | 250 | 300 | 400 | -18 |

---

## 4. Browser Playback & Lifecycle Guarantees

1. **Autoplay Gesture Unlock**: `App.tsx` attaches passive `pointerdown` and `keydown` listeners calling `soundEngine.unlock()`. Any `transitionBgm(...)` triggered before the first gesture is queued in `pendingBgmContext` and flushed cleanly on unlock.
2. **Visibility Pause / Resume**: `document.visibilitychange` triggers `pauseForVisibility()` when hidden (ramping `master` gain to `0` and suspending `AudioContext`) and `resumeFromVisibility()` when visible (respecting `muted`).
3. **Save / Load Transitions**: `loadFromSlot()` invokes `soundEngine.handleSaveLoadTransition(targetContext)` (`250ms` fade-out, `350ms` fade-in). Manual saves keep BGM uninterrupted.
4. **Offline Compatibility**: Approved audio files in v3.6B+ must use local relative paths (`./assets/audio/...` in `.ogg`/`.mp3`/`.webm`); external HTTP audio URLs are forbidden.
