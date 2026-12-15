# Character Art Bible — 1.0

## Art direction
Original polished Japanese school-life visual novel: warm daylight, clean confident linework, restrained cel shading, subtle gradients, recognizable silhouettes, contemporary East Asian school setting. Emotional beats through posture and expression rather than exaggerated romantic or sexual imagery. A unified anime aesthetic across all seven fictionalized heroines and the protagonist. Isometric art uses chibi proportions (roughly 2.5–3 heads tall), consistent overhead lighting and ground scale. Color palette: ivory #FFF7EC, sakura #E5A9BD, sky #9DBCD8, lavender #B5A3D1, midnight #292638. Heroine theme colors are UI accents, not required hair or clothing colors.

## Character sheets — reference-first
Use the attached authorized real-person reference photo as the primary visual guide when creating the original anime interpretation. Do not prescribe hair, eyes, face shape, skin tone, height, ethnicity, outfit colors or body details in text; preserve the visible visual identity from the reference. If the reference does not show an element, use a simple age-appropriate design without inventing identifying details. The approved anime master is the source for all subsequent sprites. If permission is absent, use a non-identifiable fictional character instead. Theme colors below are UI accents only.

| ID | UI accent | Expression / animation direction |
|---|---|---|
| hsiabo | #E9C64B | confident with friends, gentle smile, shy head scratch, thoughtful, tired |
| qvb | #C7A5D6 | polite smile, thoughtful, neutral |
| big_c | #849ACF | teasing, laugh, deadpan, serious |
| big_a | #94BDA8 | warm smile, concerned, listening |
| gia | #C68E78 | conversational, technical explanation |
| jj | #E7C367 | enthusiastic, bright smile, bouncy idle |
| big_j | #DD96AD | curious, questioning, listening |
| melody | #A196CF | playful, laugh, gaming focus |

These are fictional performance directions, not appearance specifications or psychological judgments about photographed people.

## Deliverable sets
### VN portrait — required per lead
- Master reference: neutral front 3/4 waist-up, relaxed arms, plain backdrop, full hair/shoulders in frame. Original 1024×1536 or larger, consistent canvas. Export separate transparent PNG/WebP, 768×1152 minimum target. Never crop hair or change head size/pose anchor between expressions.
- Eight expressions: neutral, smile, laugh, annoyed, surprised, embarrassed, serious, thoughtful. For Hsiabo add head_scratch, confident, skeptical, exhausted, studying; optional voice posture variant. Separate images with fixed framing and transparent alpha. Eye/mouth details consistent.
- Pose variants only when useful; no need to generate 8 full costumes. Keep face, lighting, clothing, palette fixed. Optional normal school and weekend variants after core sprites complete.

### Chibi isometric — required per lead
- Full-body 2.5–3 heads tall, front/NE/NW/SE/SW as required by the projection. Use four diagonal directions for movement, same foot anchor, camera angle (~30–35° above horizontal), no perspective zoom. Sprite export 256×256 per frame; consistent feet at x128/y224, transparent canvas. Reference front face optional, not an extra movement direction.
- Idle: 4 frames; walk: 6 frames/direction; Hsiabo scratch: 6 frames; sit/study/game: 4–6 frames. JJ bounce optional; background NPCs 2 neutral silhouettes with hair/clothing variants, no recognizable likeness.
- 8–12 fps walk, 4–8 fps idle, 8–12 fps gestures. Loop seamless for idle/walk; gestures return to exact neutral pose. Four directions may be generated separately; mirrored frames acceptable only if asymmetry is not important.

### Rizz frame sequence — QVB, Big C, Big A
First-person 2D, same back-of-head shoulder-up or seated waist-up framing, looking toward fictional classroom board. Age-appropriate ordinary posture. Export six separate images per character with identical canvas and anchor (target 1024×1024 transparent PNG):
0. forward, rear view; 1. slight shoulder movement, head still forward; 2. subtle partial head rotation; 3. clear side profile; 4. look-back 3/4; 5. full look-back, neutral/curious. Return by reversing frames; fake turn uses 0→1→2→1→0. Runtime controls timing: no hard-coded GIF delay controls game logic. Keep torso/desk silhouette and hairstyle consistent; do not change background, framing, face proportions or outfit. Use one consistent turn direction; a separate mirrored variation optional. No voyeuristic angles; eye-level classroom composition only.

### Backgrounds and CG
- VN 1920×1080 (16:9) clean background with center/lower third free for UI, no baked dialogue or text. Bedroom morning/night, classroom morning/afternoon, cafe first. Later VEX, park, arcade, cinema, library, Japanese city, virtual dream backdrop. Matching lighting and architecture.
- Isometric modular room floor/wall/props, separate transparent PNG layers for furniture, 128×64 logical tile; use same projection and scale. Single background concept can guide layer art, not be the collision map itself. Collision geometry separate. Character sprite display ~110–140 px height at reference scene scale, tune by test.
- CG: non-sexual fictionalized friendship/romance events with consenting participants, e.g., studying, coffee, robotics, walking, park sunset; no real-person intimate composites. 1920×1080. Do not reproduce copyrighted game screenshots or logos. For public release, use original licensed substitutes for dream assets.

## Quality gate
Check consistent hairline, face, eye size, clothing, color, lighting, canvas, proportions and foot anchor. Reject flicker, duplicate limbs, drifting background, inconsistent direction, baked text or checkerboard faux transparency. Generated images may have imperfect alpha and frames; inspect and normalize them before import. Use reference-sheet-first approach; never regenerate from text only for an expression. No private reference image bundled in repository.
