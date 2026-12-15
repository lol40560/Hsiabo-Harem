# Hsiabo's Harem — Master Handoff v3.0
**Build target: complete playable greybox web preview.** No final art needed. This is an implementation specification and authored content, not an existing game. The included legacy Production Kit and Narrative v2 are consolidated here; do not separately import older ZIPs or follow their old agent prompts.

## Start here
1. Extract this folder into an empty development workspace (or keep as a reference folder beside a new repository). Open it in Antigravity.
2. Paste `START_HERE_ANTIGRAVITY.md` into Antigravity. Ask it to implement and run the game locally, not merely write a plan. No external accounts or artwork are required for the initial preview.
3. Read `docs/01-MASTER-GDD.md`, `02-TECHNICAL-ARCHITECTURE.md`, `03-GAMEPLAY-RULES.md`, `04-UI-UX.md`, `05-CONTENT-INTEGRATION.md`, `06-ASSET-SWAP.md`, `07-ROADMAP-ACCEPTANCE.md` in order. Config, asset registry and existing content are included as implementation inputs.
4. Run `python -m pip install jsonschema` in a virtual environment if necessary; `python tools/validate_content.py` and `python tools/validate_handoff.py` from this folder. The app should expose its own equivalent npm/pnpm checks.
5. After the greybox preview passes tests, iterate on UI first. Only then import approved Muse assets. Do not regenerate the UI or gameplay when art arrives.

## Authority / precedence
- `START_HERE_ANTIGRAVITY.md` defines this build's scope. `docs/` and `config/` contain current rules and proposed defaults. Where a specific event or dialogue differs, preserve canonical `src/content/` IDs, conditions, text, durations, and choices, and report conflict. Calendar fixed commitments outrank optional opportunities. `docs/05-CONTENT-INTEGRATION.md` describes adapters.
- `reference/narrative-v2/09-EXPANSION-v2.md`, `08-CONTENT-IMPORT.md`, `07-STORY-BIBLE-v1.2.md` describe actual content semantics; use alongside current docs. `scripts_readable/` are reading copies only, not a second import source.
- `reference/legacy-production-kit/` is historical art/design reference ONLY. Old Codex prompts, bottom dock, 3 slots, old vocabulary sample and no-autopilot restrictions are superseded. Do not execute historical prompts. Never include reference folders in public web assets.

## What is included
- All 307 authored scenes (2,684 line nodes, 92 choice nodes, 191 choices), 7 core character routes, 32 endings, 84 stage-specific conversations, 35 outings, group chats, MUN, dreams and special events.
- First 30 days / 221 calendar entries, 70 memory items, 196 original vocabulary entries; 567 candidate questions from 189 provisionally eligible words. Seven suspected spellings excluded from scored pool. No claim of external dictionary review.
- Generic named/posture SVG placeholders and stable logical-key registry; no real-person photos, final artwork, audio recordings, credentials or private chats. Initial layout definitions are illustrative, not verified against Muse art.
- Complete gameplay, technical, UI, import, asset, release and test specs, plus default balancing data and an engine flag coverage inventory.

## Preview vs production
Preview = fully playable single-player game with all supplied authored content, meaningful local simulated social/account/cloud adapters and explicit preview labels. Optional live Supabase integration only when the owner configures it; otherwise no fake OAuth, real cloud sync, remote players, or invite security claims. No hosting, repository push, paid services, signing, or actual account creation authorized by this handoff. Future web/desktop share engine and saves. Native installers and production backend are separate release gates, not needed to test gameplay now.

## Privacy
All placeholder cast are original fictional characters with simple non-identifying art. Story nicknames are working aliases, not claims about actual people. Do not include reference photos or identifying likenesses, true private dates/chats, or official game art. Nonsexual age-appropriate romance is enabled only for approved original fictional peer cast (including Gia); keep real-person likenesses out of romantic scenes. Do not expose private routes/social data to other users. Invite-only is not proof of privacy. All HSR-like resources and purchases are fictional and use no real payment. Use original/licensed audio and art only.

`config/annotation-practice.json` adds six original short practice questions for the greybox; `config/achievements.json` adds 21 explicit starter achievement definitions (120 remains the longer-term target). These are new proposed inputs, not part of the preserved 307-scene corpus. `config/content-sha256.json` records canonical source hashes. `config/world-layouts.json` contains 24 provisional map templates, not complete navigation maps.
