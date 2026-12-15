# Gemini / Nano Banana — Manual Prompt Pack

This pack is model-agnostic: paste prompts into your image-generation session manually. The user plans to use Gemini for images and GIFs; exact availability, transparency, resolution, frame extraction and animation support vary and have not been verified here. Use only images you have permission to upload and use, particularly for students. If permission is unavailable, omit the real photo and request a new fictional design. Do not upload private photos to the repository. All characters in romance scenes must be fictionalized, age-appropriate, nonsexual.

## Workflow
1. Upload one authorized reference photo (if applicable); generate one neutral master portrait. Save it privately and approve it before anything else.
2. In the same session attach the approved master image, not just the original photo, for each follow-up generation. Ask for a single pose/expression at a time when consistency matters.
3. Generate Chibi master from the approved VN master; then request direction-specific frame sets. Generate classroom turn frames from the same master portrait.
4. Export and inspect assets; use PNG with alpha for individual frames, WebP optional after validation. If Gemini provides only GIF, extract composited frames to PNG with a local tool; do not assume GIF is usable as a sprite sheet. If it generates static images only, use those for animation.
5. Save using 06-ASSET-MANIFEST.md. Never overwrite approved master without checking dependent assets. Record prompt version and source rights/consent status privately.

## A. Universal master character prompt (all eight characters)
Upload the authorized real-person reference photograph with this prompt. Use exactly the same prompt for every character. No written physical descriptions are needed.
```text
Create a polished original Japanese anime visual novel character sprite based on the attached real-person reference photo. Follow the reference closely for the visible hairstyle, facial features, clothing and overall appearance, translating them naturally into a consistent anime art style. Do not invent or redesign their appearance unnecessarily. Clean lineart, soft cel shading, natural proportions, age-appropriate everyday clothing, neutral friendly expression. Waist-up, relaxed three-quarter front pose, centered vertical 2:3 canvas, full hair and shoulders visible, generous padding. Transparent background if supported, otherwise a single plain solid background. No text, logo, watermark, other characters or UI. Match the attached approved anime style reference if supplied. Produce one standalone image.
```

## B. Repeat for each character
Use the universal prompt with the respective photo for Hsiabo, QVB, Big C, Big A, Gia, JJ, Big J and Melody. Save each approved result separately. Attach Hsiabo's approved anime master as an art-style reference when generating the other characters, clearly identify the new person's photo as the appearance reference. Never blend the two identities. If permission is unavailable, use an original fictional character without a real photo.

## C. Expression variant prompt (repeat for each expression)
```text
Use the attached approved anime master portrait as the sole character-design reference. Produce exactly one new expression variant: [EXPRESSION]. Preserve the same fictional character's facial structure, eye shape and color, hair silhouette, outfit, line thickness, lighting, scale, body angle, canvas size, and position pixel-for-pixel as closely as possible. Change only the necessary brows, eyes, mouth and minor facial expression. Full hair and shoulders visible, transparent background or same plain solid background, vertical 2:3. No extra characters, text, framing or collage. This asset will be swapped in a visual novel, so registration is more important than a dramatic composition.
```
Replace `[EXPRESSION]`: neutral, natural smile, genuine laugh, mildly annoyed, surprised, slightly embarrassed, serious, thoughtful. Hsiabo extras: confident grin, skeptical raised eyebrow, tired, gentle shy smile. For head scratch use below.

## D. Hsiabo signature head-scratch pose
```text
Using the attached approved fictional Hsiabo anime character, create one waist-up visual-novel sprite. He looks slightly aside with a gentle shy smile and scratches the back/side of his head with one hand. Preserve the character appearance, clothing, scale, lighting and vertical canvas from the attached master. Natural hand anatomy, age-appropriate casual gesture, no exaggerated blush. Transparent background if supported. Do not add another person, captions, symbols or UI.
```

## E. Isometric Chibi master
```text
Convert the attached approved fictional anime character into a polished 2D isometric chibi game sprite, approximately 2.5 to 3 heads tall, full body. Maintain hairstyle, clothing and color identity while simplifying details. Orthographic isometric view, camera about 30–35 degrees above horizontal, facing southeast (toward lower right of screen). Soft top-left light, clean cel shading, no ground plane or floor shadow baked in. Feet together at a fixed anchor near center-bottom (target x128 y224 in a 256x256 export), transparent background if supported, generous padding, no cropping, no text. One neutral standing frame. Consistent scale for a classroom life simulation game.
```
For other directions, attach approved chibi master and replace southeast with southwest (lower left), northeast (upper right), northwest (upper left). Specify same camera, feet and proportions. Do not alter angle or costume.

## F. Chibi walk / idle loop
```text
Animate the attached approved isometric chibi character in place, facing [DIRECTION], in a seamless [6-frame walk / 4-frame breathing idle] loop. Same fixed camera, clothing, hair, body proportions, lighting and transparent canvas in every frame. Feet remain at the same ground anchor, no horizontal drift, no camera motion, no change in crop. Walk cycle has alternating left/right contact and passing poses; idle uses subtle breathing and blink only. Output separate evenly sized frames if possible, or one clean horizontal strip with exactly [N] equal cells, no margins or separators, or a GIF if that is the supported animation output. No text. The last-to-first transition must loop naturally; do not duplicate the first frame as an extra end frame.
```
Generate four directions separately. Target walk 8–12 fps, idle 4–8 fps. If returned strip cells differ or bleed, regenerate separate images. For scratch gesture replace action with raise hand → scratch twice → lower hand → exact neutral; 6–8 frames, one-shot. For study/game seated loops use furniture as separate layer; no baked room.

## G. Classroom Rizz first-person frames (QVB, Big C, Big A)
Generate these frames individually, in order, each time attach the master character and previous accepted frame. Prefer stills over GIF for exact timing.
```text
Create one frame of a fictional classroom reaction animation, using the attached approved anime character design. Normal seated student posture at eye level, seen from behind at a slight three-quarter angle by another student in a classroom. Show head, hair and shoulders; ordinary clothing. No suggestive framing, no hidden-camera aesthetic. Fixed camera, character centered, same canvas and torso position, no background or text. The ONLY change in this frame is: [FRAME ACTION]. Keep hairstyle volume, outfit, scale, light direction and face identity consistent across all frames. Transparent background if supported, square 1:1 canvas, generous padding. The image will be layered over a separately rendered classroom background. No motion blur; clear readable silhouette.
```
Frame actions:
- 00: head faces forward toward the board, back of head visible, shoulders relaxed.
- 01: subtle shoulder shift and tiny head movement; back of head still visible, early readable cue.
- 02: head rotates slightly further, edge of cheek just starts to appear.
- 03: clear side profile, gaze still angled sideways.
- 04: three-quarter look back, eyes begin facing observer direction.
- 05: full look back over shoulder, neutral curious expression, not romantic.
Reverse 05→00 for return; fake turn reverses after 02. Game controls milliseconds; visual frames must be perceptibly distinct. If requesting GIF: ask for exactly this sequence, stationary camera and constant framing; export frames after generation, do not use GIF delay as scoring logic.

## H. First-person classroom background
```text
Original clean Japanese anime visual novel background, 1920x1080 widescreen. Eye-level seated student perspective in a contemporary East Asian high school classroom, looking toward the front chalkboard. Desks and chairs in plausible perspective, soft afternoon daylight from windows, neutral colors, calm school atmosphere, no people, no readable school name, no text or logos. Leave foreground/middle composition open so separate seated student sprites can be placed at a fixed anchor. Match the attached character art's cel-shaded style. No UI, no typography, no watermark.
```
Generate a second neutral view aimed slightly down at Hsiabo's own desk/notebook, same room, lighting and perspective continuity; used when Space is released. Keep test paper texture and UI separate.

## I. VN background batch
```text
Original polished anime visual novel background, 1920x1080 widescreen, clean linework, restrained shading, warm natural light, consistent contemporary East Asian school-life visual style. Location: [LOCATION]. Time: [TIME]. Eye-level cinematic composition, enough unobstructed space in center for waist-up character sprites and lower third for an overlay dialogue box. No characters, no lettering, no logos, no UI, no watermarks. Match attached style reference.
```
Priority locations: student bedroom morning; same bedroom night; school classroom daytime; classroom late afternoon; cozy cafe afternoon; school corridor. Later: VEX venue, library, park, cinema lobby, arcade, fictional Japanese street, station. Use separate location images; do not generate one collage.

## J. Isometric scene concept and modular props
```text
Design one original isometric 2D anime game room concept, orthographic 30–35 degree overhead camera, consistent 2:1 floor grid, no UI, no people, no labels. [ROOM DESCRIPTION]. Crisp silhouettes, warm anime cel shading, soft top-left lighting, furniture arranged with clear walkable pathways. Use a cutaway room, readable walls and floor. Render at widescreen 16:9, generous margins around room. This is a visual reference for a modular game tilemap, not a final sprite sheet.
```
Bedroom: single bed, desk, computer, books, shelf, door, soft blue/yellow accents. Classroom: board, teacher desk, student desks, aisle, door, windows, enough capacity for nine boys and other classmates; do not hardcode actual total class size. Cafe: tables, counter, warm windows.

For props attach approved room concept and prompt:
```text
Create one isolated modular isometric prop: [PROP]. Match the attached room concept's orthographic camera, scale, lighting and palette. Transparent background, no surrounding floor or wall, no text, no characters. Keep complete object visible, aligned to a 128x64 logical isometric floor grid. Make the base/ground contact clear. One object only.
```
Props: bed, desk, PC+monitor, chair, book stack, door, student desk, classroom chair, chalkboard, teacher desk, cafe table, cafe chair, counter. Generate floor and wall tile separately; engine owns walkability/depth sorting.

## K. Grey background NPCs
```text
Create two generic original isometric chibi student designs as SEPARATE assets, one male silhouette and one female silhouette, in neutral monochrome greys. Ordinary age-appropriate school clothing, simple indistinct facial details, no resemblance to any real person. Match attached chibi master camera, height, foot anchor and proportions. Transparent backgrounds, no text. These are background classmates, not detailed character portraits.
```
If the tool only returns one image, request each separately. Generate walk and idle using F. Use varied grey shades/hair silhouettes without making identities recognizable.

## L. Main title art / dream placeholders
```text
Original polished Japanese school-life anime key visual, widescreen 1920x1080. The attached approved fictional protagonist standing in a softly lit campus courtyard. Warm spring afternoon, subtle cherry-blossom atmosphere, tasteful visual comedy suggested by his slightly puzzled smile. Character on right third, generous calm negative space on left for title and menu, no text, no logos, no UI. Use attached approved fictional character master. Age-appropriate nonsexual design.
```
Dream art: use original cyber-gamer and theatrical trickster archetypes in surreal digital backgrounds; official HSR character assets only with appropriate rights. Avoid duplicating official character models or logos. No romantic route for dreams.

## M. Example non-romantic CG
```text
Original anime visual novel story illustration, widescreen 1920x1080. Two fictional high-school peers (use attached approved fictional sprites only) collaborate on a robotics project at a bright competition workbench, discussing a robot design with friendly expressions. Natural age-appropriate clothing and ordinary posture, hands interacting with parts, no text or logos. Match established visual style, no UI. Do not use a real-person photograph to generate intimate or sexual imagery.
```

## First generation order
Hsiabo master → Hsiabo 8 key expressions → Hsiabo Chibi master → four direction idle/walk → bedroom concept/background → three classroom heroines masters → classroom VN & POV backgrounds → six turn frames each → grey NPCs → classroom props → other expressions/CG. Developers can use placeholders for missing items.
