# Sakura III Phase A — UI Component Contract

## 1. Shared Device Access Policy (`packages/game-core/src/deviceAccess.ts`)
- **Entrypoint**: `evaluateDeviceAccess(state: GameState): DeviceAccessStatus`
- **Canonical Contexts (`DeviceContextKind`)**:
  - `home` (`bedroom`): Phone `allowed: true`, Computer `allowed: true`, `mode: 'home_desktop'` (`SakuraDesk OS`)
  - `school` (`classroom`, `corridor`, `school_gate`, `school_library`, `cafeteria`, `science_lab`, `english_classroom`, `sports_field`, `courtyard`): Phone `allowed: false` (`policyStatus: 'restricted_school'`), Computer `allowed: true`, `mode: 'school_laptop'` (`CampusBook OS`, `classInSession` telemetry)
  - `vex` (`vex_lab`, `vex_venue`): Phone `allowed: true`, Computer `allowed: true`, `mode: 'school_laptop'`
  - `mun` (`mun_venue`): Explicitly `policyStatus: 'unresolved_canonical'` (no invented fiction cutoff; preserved pending ChatGPT canonical rule)
  - `off_campus` / `japan`: Phone `allowed: true`, Computer `allowed: false` (`policyStatus: 'unavailable_location'`)
- **Messaging Gate**: `canUseMessagingOnDevice(state, 'phone' | 'computer')`

## 2. Shared UI Modules & State Ownership

| Component | Path | Shared Consumers | Primary `data-testid`s | Material / Surface |
|---|---|---|---|---|
| `MessagesClient` | `apps/game/src/ui/messaging/MessagesClient.tsx` | `PhoneOS` (`layout="phone"`), `ComputerOS` (`layout="desktop"`) | `messages-client`, `messages-inbox`, `messages-chat-pane`, `msg-thread-*`, `msg-unread-*`, `phone-boys-dynamic-btn`, `phone-optin-group-btn` | Dark smoked glass (`phone-os` / `computer-os`) |
| `ContactsProfileHub` | `apps/game/src/ui/contacts/ContactsProfileHub.tsx` | `SocialModal` (`mode="full"`), `PhoneOS` (`mode="compact"`) | `social-modal`, `bond-stats-toggle` | Galgame full-height portrait showcase (`neutral.png`) |
| `PhoneOS` | `apps/game/src/ui/phone/PhoneOS.tsx` | `ModalHost` (`phone_overlay`) | `phone-os`, `phone-calendar-widget`, `phone-app-*`, `phone-back-home-btn`, `phone-switch-to-laptop-btn`, `phone-unread-notif` | `data-material="phone-os"` |
| `CalendarView` | `apps/game/src/ui/calendar/CalendarView.tsx` | `ModalHost` (`calendar`), `PhoneOS`, `ComputerOS` | `calendar-view`, `calendar-prev-day-btn`, `calendar-next-day-btn`, `diary-selected-detail`, `diary-wait-toggle` | `data-material="diary-paper"` |
| `ComputerOS` & `OsWindow` | `apps/game/src/ui/computer/ComputerOS.tsx`, `OsWindow.tsx` | `ModalHost` (`device_computer`), `RightToolbar` (`rail-btn-computer`), `InteractionModal` | `computer-os`, `computer-workspace`, `computer-app-*`, `computer-window-*`, `computer-win-min-*`, `computer-win-max-*`, `computer-win-close-*`, `computer-taskbar-*` | `data-material="computer-os"` |
| `CharacterSelectOverlay` | `apps/game/src/ui/characters/CharacterSelectOverlay.tsx` | `ModalHost` (`stage_fullscreen`), `GameHud` (`KeyT` / button) | `hud-character-select-btn`, `character-select-overlay`, `char-select-chip-*`, `char-select-talk-*` | `data-material="galgame-stage"` |
| `VNOverlay` & `SakuraIIVNPrototype` | `apps/game/src/ui/vn/VNOverlay.tsx`, `SakuraIIVNPrototype.tsx` | `GameShell` | `vn-overlay`, `vn-phone-overlay`, `vn-history-btn`, `vn-history-modal`, `vn-qsave-btn`, `vn-qload-btn` | `data-material="galgame-stage"` |

## 3. UI Slot Readiness (`UI_ASSET_SLOT_MANIFEST.json`)
- All UI-only chrome renders via CSS gradients, `lucide-react` icons, and inline SVG grain/petal textures (zero external network fetches, zero dependency on `assets/ui/*` or `assets/cg/*` before Muse Phase B delivery).
- All character portraits in Contacts, Character Selection, Messages, and Save Thumbnails consume approved entries from `apps/game/public/assets/production-pack.json` (`characters/*/vn/neutral.png`) and fall back cleanly when `hasPortrait === false`.
