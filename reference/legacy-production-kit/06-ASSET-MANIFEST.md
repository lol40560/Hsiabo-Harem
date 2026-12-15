# Asset Manifest — 1.0

## Path contract
Root `public/assets/`. Store raw photos privately outside the repo. Approved anime exports only. PNG alpha for sprites, WebP optional after alpha verification, JPG/WebP for opaque backgrounds, OGG/MP3 for audio. Do not assume Gemini can export every requested format; normalize locally. GIF optional input, not a requirement.

| Asset key / path | Format and purpose |
|---|---|
| `characters/{id}/vn/master.png` | approved 2:3 waist-up master |
| `characters/{id}/vn/{expression}.png` | registered expression frame |
| `characters/{id}/chibi/{direction}/idle_{00..03}.png` | 256×256 frames |
| `characters/{id}/chibi/{direction}/walk_{00..05}.png` | 256×256 frames |
| `characters/hsiabo/chibi/{direction}/scratch_{00..07}.png` | optional one-shot |
| `characters/{id}/rizz/turn_{00..05}.png` | six aligned 1:1 frames for QVB/Big C/Big A |
| `characters/npc_male_gray/...` | generic monochrome male |
| `characters/npc_female_gray/...` | generic monochrome female |
| `backgrounds/vn/{location}_{time}.webp` | 1920×1080 opaque VN scene |
| `backgrounds/pov/classroom_forward.webp` | board view |
| `backgrounds/pov/classroom_target.webp` | character view, separate sprite layer |
| `world/{scene}/concept.webp` | guide image only; not collision map |
| `world/{scene}/props/{id}.png` | transparent isometric props |
| `cg/{event_id}.webp` | original fictional nonsexual story art |
| `ui/title.webp` | title key art |
| `audio/bgm/{id}.ogg`, `audio/sfx/{id}.ogg` | original/licensed audio |

IDs: hsiabo, qvb, big_c, big_a, gia, jj, big_j, melody. Directions: ne, nw, se, sw. Expressions: neutral, smile, laugh, annoyed, surprised, embarrassed, serious, thoughtful; Hsiabo head_scratch, confident, skeptical, tired. Approved masters define appearance, not written descriptions.

## First batch (generate in order)
- Hsiabo VN master, neutral/smile/embarrassed/head_scratch, Chibi master, four directions idle/walk.
- Bedroom concept, bedroom day/night VN BG, desk/PC/bed/door props, title artwork.
- QVB/Big C/Big A master and neutral/smile/serious/embarrassed, Chibi master, classroom BG and POV, turn_00–05 each.
- Generic grey male/female sprites, desks/chairs/board props, cafe BG, basic audio.
- Later: remaining expressions, four other characters, location art, CG, VEX, Japan, dream assets.

For GIFs, extract fully composited frames, check disposal/alpha and crop, then normalize all frames to the same canvas and anchor. No camera movement, no drift, no extra end frame. GIF timing is illustrative, runtime owns animation and Rizz scoring. Verify alpha is real, not a painted checkerboard. Keep a manifest JSON of key/path, frameCount, width, height, anchor, fps, status (placeholder/approved), rights status. Never store personal source photo paths or identities in public manifest.

All entries are planned, not generated. Missing assets must fall back to local original placeholders. Validate file existence and case-sensitive paths during build or asset audit. Replace art without changing story/scene IDs.
