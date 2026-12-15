# Hsiabo Narrative Expansion Pack 2.0

Data-only consolidated successor to Narrative Pack 1.2. No game or handoff has been performed. Keep the Production Kit separately; newer gameplay decisions in the conversation and `docs/09-EXPANSION-v2.md` override old proposals. All scripts are fictional; do not infer real people's feelings. Use non-identifying original fictional designs for romantic routes, and authorized art for other use.

## Contents
- `scripts_readable/`: complete readable scene scripts grouped by character and common events, including every branch.
- `src/content/`: 307 scenes, 2,684 line nodes (including narration), 92 choice nodes / 191 options, 32 endings. Existing scene IDs and schema retained.
- `src/content/dialogue/stage_pools.json`: 84 newly authored daily conversations (seven characters × six stages × two).
- `src/content/events/outings.json`: 35 additional location-specific outing scenes with choices; five per character.
- `src/content/events/boys_expansion.json`: 12 new group chats; original two wars and rejoin scene expanded in `events/index.json`.
- `src/content/events/special.json`: holiday, birthday, dream, NG+ and MUN fallback scripts.
- `src/content/calendar/`: first 30 days, 221 entries including classes, windows, conditional events and deadlines; outing catalog; fictional birthday and annual/dream rules.
- `src/content/collectibles/memories.json`: 70 collectible definitions and gift dialogue; 10 per character.
- `src/content/vocabulary/`: exact original list, 196 entries, 189 provisionally eligible words and 567 candidate questions (three formats). Seven suspected spellings marked for review, not silently changed.
- `validation_report.json`, `expansion_validation.json`: static checks. Actual engine, asset availability, semantic question quality and play balance remain untested.

This is a substantial authored first content release, not the final 1,000+ event target. Do not merge both narrative packs simultaneously; v2 supersedes v1.2. Existing node IDs are preserved where possible, but the new calendar and stage adapters are not implemented. Read the new expansion notes first. No accounts, repo, builds, network requests or asset generation were performed.
