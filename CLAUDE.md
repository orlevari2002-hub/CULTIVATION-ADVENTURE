# CLAUDE.md — Cultivation Adventure (working title)

This is the design document and the working rules for the project. Read it before
changing anything. When a design decision changes, update this file **in the
same commit** as the code that follows it.

---

## 1. The pitch

A browser cultivation game that mixes **idle** and **action**.

Power grows in two ways that feed each other:

- **Idle meditation.** Qi builds up over time, also while the game is closed
  (offline progress).
- **Exploration and adventure.** Real-time fights, hidden caves, inheritances,
  loot, story events.

Idle gives steady, slow growth. Adventure gives big jumps and the things that
idle alone can never give (inheritances, techniques, materials for
breakthroughs). Neither one should be enough by itself.

**The goal: become as strong as possible.** The game has no real ending.
It grows with new content over time, and there is always a next step of
power to reach.

---

## 2. World and tone

- **Original** dark, harsh fantasy world. The core rule of the world is
  *"the strong survive"*. Weak people are ignored, used, or killed.
- We **borrow ideas** from xianxia (sects, cultivation realms, spirit beasts,
  inheritances, pills, spirit stones) but we **do not copy** any existing
  novel, game, setting, character, place name or realm-name list. All names,
  places, sects and lore are our own.
- **No demonic cultivation path for the hero.** Demonic cultivators can exist
  as enemies or a temptation in the story, but the player can never take that
  path. The hero grows through stubbornness, cleverness and other ways, not by
  giving up his humanity.
- Tone: serious and grim, with small moments of warmth (a mentor, a friend).
  It is not a comedy, and it is not edgy for its own sake.

### Art direction: ink-wash (sumi-e) inspired, drawn in code

**Not pixel art.** The look is inspired by East Asian ink-wash painting and is
**drawn entirely in code** on the canvas (no sprite sheets).

- **Paper background.** Warm off-white rice-paper tone with subtle grain and
  fibres. Darker "night" scenes use dark paper and light ink, not pure black.
- **Layered misty mountains.** Several parallax layers of brush-painted
  ridges, each one paler toward the back, with mist bands between them.
  This is the signature image of the game.
- **Brush-stroke shapes.** Everything is made of strokes with varying width,
  tapered ends, slight wobble and "dry brush" breaks — no clean vector lines,
  no hard rectangles in the final art.
- **Ink shades, not colours.** The palette is ink black → many greys → paper.
  Depth and importance come from ink density (dark = near / important,
  pale = far / background).
- **Stylized silhouette characters.** Hero, people and spirit beasts are
  strong dark silhouettes with a few expressive strokes (robe, hair, weapon).
  Readability in combat comes from the silhouette and the pose, not from
  detail. Enemy wind-ups must be clear in silhouette.
- **Accent colours: red and gold, each with its own job.** Colour is used
  *only* for what matters. If everything is coloured, nothing is, so keep it
  rare.
  - **Red (vermilion): combat.** Qi techniques and their effects, critical
    hits, danger, and the red seal stamp in the UI.
  - **Gold: growth and fate.** Breakthroughs, inheritances, rare items, key
    story moments.
  - **Some variety in combat techniques is allowed.** A technique may use a
    secondary accent from a **small fixed set**: deep indigo, jade green
    and pale azure, chosen in its data. Red stays the default.
  - Starting hex values (to be tuned on the paper in step 0b): vermilion
    `#C23B22`, gold `#C9A227`, indigo `#2F3B6B`, jade `#3D8B6A`,
    azure `#7FA6C6`.
    Rules: one accent per technique, never more than two accent colours on
    screen in normal combat, and gold is never used for ordinary attacks.
- **UI** looks like part of the painting: brush-stroke bars, scroll-like
  panels, a seal stamp for confirmations.
- **Typography: two fonts, each with one job.**
  - **Brush font** for titles, chapter names, technique names when they are
    cast, realm names at a breakthrough, and the names of important
    characters: big text, few words, read in a glance.
    Choice: **Kaushan Script** (SIL OFL), a brush-painted Latin font.
  - **Clean, very readable font** for everything you actually *read*:
    dialogue, descriptions, menus, numbers, tooltips. It should still fit the
    mood (e.g. a calm serif), but readability comes first.
    Choice: **EB Garamond** (SIL OFL), a classic, calm serif.
  - If either one doesn't look right on the ink paper in step 0b, swap it
    for another OFL font and update this file.
  - Readability rules: body text never in the brush font; dark ink text on
    light paper (or the reverse) with strong contrast; a minimum text size
    at the logical resolution; a soft paper-coloured panel behind text that
    sits on busy backgrounds.
  - Fonts come from Google Fonts (the only font host the Claude app allows).
    **Game text is in English.** Fall back to system fonts if a font fails
    to load.
- **Motion.** Ink spreads and fades: hits leave splashes that dry away,
  techniques bloom like ink in water, scene transitions as ink washes.

---

## 3. The hero

- **The player names the hero** at the start of a new game (a default name
  is offered). Story text uses a `{hero}` token, never a fixed name.
- An **orphan** with **damaged meridians**. Society labels him "no talent".
- Everyone expects him to stay weak. Normal cultivation (absorbing Qi into
  meridians) works badly for him: lower Qi gain, a lower Qi cap, more risk
  when he tries a breakthrough.
- **His theme: he finds other ways to grow.** Body cultivation, blood
  refinement, inheritances that others ignore, strange techniques that work
  *because* his meridians are broken, smart use of items.
- Over the long story the damaged meridians can be partly healed, rebuilt or
  turned into something unique. **This is a story arc, not an early fix.**
- Game design consequence: the "meridians" path should feel harder for the
  hero than the other paths, at least early on. This pushes the player
  toward variety.
- **Lore: the Cracked Vessel** (Claude's decision, user agreed). Centuries
  ago a wanderer was born with broken meridians like the hero; mocked as
  "the Cracked Vessel", his real name lost. He found that the body around
  the cracks can soak up Qi and pour it out at once, and sealed his
  insights in hidden caves marked with a carved bowl split down the middle.
  His inheritances are the hero's first real hope. Text in
  `data/inheritances.js`.

---

## 4. Power sources

Power must come from **many sources**, not only from realm breakthroughs.
Each source is its own module with its own data file (see §9).

| Source | What it gives | How you get it |
|---|---|---|
| **Realms & breakthroughs** | Big jumps in stats, new abilities, a higher Qi cap | Fill the Qi bar, then try a breakthrough. **It can fail.** |
| **Inheritances** | Unique techniques, stat boosts, story | Hidden caves, puzzles, trials in exploration |
| **Techniques & cultivation methods** | Active combat skills (Qi techniques) and passive methods (Qi/s, stats) | Inheritances, sects, mentors, loot, scrolls |
| **Weapons & spirit items** | Gear stats, special effects; **can be upgraded** | Loot, crafting, sect shops |
| **Body / blood cultivation** | HP, defense, strength, regen; does **not** depend on meridians | Training, beast blood, rare materials, pain |

### Breakthrough rules (first version)

- When Qi reaches the cap of the current stage, the player *may* try a
  breakthrough. It does not happen by itself.
- Success chance depends on: the realm, meridian state, prepared items
  (pills, a safe place), and the method.
- **Failure** has a cost: lost Qi, a temporary "injured" debuff, and
  sometimes a small lasting penalty. Failure must never brick a save file.
- All numbers live in data files, not in code.

### Realms

**9 major realms**, each with **4 sub-stages**: Early, Middle, Late, Peak
(36 steps in all). Our own names, not taken from any existing work.
A breakthrough between sub-stages is a small risk; a breakthrough into a
new major realm is a big event with a much higher risk (and gold accent).

| # | Realm | Idea |
|---|---|---|
| 1 | **Mortal Dust** | An ordinary human. The hero starts here. |
| 2 | **Kindled Breath** | The first spark of Qi is felt and held. |
| 3 | **River Vein** | Qi flows through the meridians like a river. |
| 4 | **Stone Foundation** | Qi hardens into a solid base. Long life begins. |
| 5 | **Inner Sun** | A burning core of Qi forms inside the body. |
| 6 | **Severed Shadow** | The spirit can leave the body for a short time. |
| 7 | **Mountain Sovereign** | Qi shapes the land around the cultivator. |
| 8 | **Heaven's Edge** | Touching the laws of heaven itself. |
| 9 | **Unbroken Sky** | The highest realm anyone in this world knows of. |

**Pacing: a game to play for years.** With idle meditation alone, clearing
a realm takes about: Mortal Dust 30 min (user's choice), Kindled Breath 1.5 h, River Vein
3 h, Stone Foundation 1 day, Inner Sun 4 days, Severed Shadow 2 weeks,
Mountain Sovereign 6 weeks, Heaven's Edge 4 months, Unbroken Sky 1 year
(Qi rate ×3 per realm). The other power sources multiply the Qi rate and
shorten this, so there is always something to do besides waiting. The
numbers live in `data/realms.js`.

**Endless growth.** Realms are data, so new realms *beyond* Unbroken Sky
can be added later as the story reveals that the sky is not the limit.
Body cultivation has the **same shape as the Qi path** (user's choice): 9
body realms × 4 stages (Hardened Skin, Corded Sinew, Iron Bone, Jade
Marrow, Boiling Blood, Drumming Heart, Mountain Frame, Undying Flesh,
Heaven-Forged Body), also extendable in data. **Techniques and gear are different (user's decision
for techniques; gear follows the same idea):** each technique's mastery stops at a limit (5 levels for now),
and techniques belong to realms (`tier`): higher realms unlock new,
stronger techniques that fit them, so growth in techniques means finding
better ones, not grinding one forever. Gear works the same way: each piece
has an upgrade limit (`maxLevel`) and a realm tier. Numbers will get big: see "Big numbers" in §9.

---

## 5. Sects and characters

- **Joining a sect is optional.** The player can stay a lone cultivator.
  Sects give resources, missions and a mentor, but they cost freedom and come
  with obligations and politics.
- Important characters: **mentors**, **rivals**, allies, enemies.
- **A real story**, told in chapters, with characters who remember what
  happened.
- **Little diplomacy.** No faction-reputation systems with dozens of numbers.
  Choices in the story matter, but there is no diplomacy minigame.

---

## 6. Combat

### Plan A: real-time top-down action

- Move (WASD / arrows), **dodge** (short dash with brief invulnerability),
  basic attack, and **Qi techniques with cooldowns** that cost Qi.
- Enemies: spirit beasts and cultivators with clear, readable attack
  patterns (wind-up → attack → recovery).
- Hit feedback: knockback, flash, short hit-stop, damage numbers.

### Prototype first

Build a **small combat prototype** before anything else depends on combat:
one arena, the hero, 2–3 enemy types, dodge, one or two techniques.

**Test it honestly:** is it fun for ~5 minutes? Does the dodge feel tight?
Do the techniques feel strong?

### Plan B: turn-based with timing commands

If the real-time prototype doesn't feel good, switch to **turn-based combat
with timing commands** (pressing a key at the right moment to boost an attack
or block). Keep combat behind a clear interface (`startBattle(encounter) →
result`) so that the rest of the game doesn't care which version is used.

**Status: decided — Plan A (real-time) stays.** After playing step 1 the
user said the dodge and the strikes feel good and the wolves are fine. Plan B
is dropped unless a later test shows a problem. Re-check the dodge against
enemies with more complex attacks.

---

## 7. Death and saving

- On death the player **returns to the last save point** (a meditation spot,
  a sect room, a cave entrance).
- **Nothing is ever lost.** No items, no loot picked up on the way, no Qi,
  no realm or sub-stage, no techniques, no story progress. The only thing
  that resets is the hero's position on the map.
- **The penalty is a temporary injury: "Shattered Breath".** The hero wakes
  up hurt, and for a while he is weaker:
  - Lower Qi gain (e.g. −50%), also during offline time.
  - Lower combat stats (e.g. −20% damage and max HP).
  - **No breakthrough attempts** while injured. (This is the part that
    really hurts, and it fits the theme: you can't push higher while broken.)
  - It lasts a real-time duration (e.g. 10 minutes at first) that grows a
    little with the realm. The timer runs offline too.
  - **Dying again while injured stacks it** (longer duration, stronger
    debuff, up to 3 stacks), so careless repeated deaths cost more.
  - It can be **healed early**: by meditating actively (the timer runs
    faster), or with a healing pill / a sect healer.
- The enemies of the area where the hero died are reset; a boss is back to
  full HP.
- All numbers are in data (`data/rules.js`), so the penalty can be tuned.
- Idle Qi gained offline is applied at load time, with a cap (e.g. max 12
  hours) so that leaving the game closed is not better than playing.
- Save format: `CA.state` as one JSON object with `version` and `savedAt`,
  and a **migration** function for each version change. Never break old
  saves without a migration. Stored in the artifact's `db` (the player's own
  private `data/users/<id>/save`, so it follows them between phone and
  computer) with a `localStorage` copy as fallback; on load the newer copy
  wins, and a newer save from the other device replaces the open game.
  The page must be published with `capabilities: {db: {}, user: {}}`.

---

## 8. Scope

- **Big and open-ended.** The game will grow for a long time: new regions,
  realms, sects, story chapters.
- So: **data-driven and modular.** Adding a new enemy, item, technique or
  realm should mean adding data, not writing new code (unless it has a truly
  new mechanic).
- Always keep the game **playable** after each step. Small steps, each one
  committed.
- **No real ending.** The aim is to keep getting stronger. No system may
  have a hard level cap in code; caps, if any, live in data and can be
  raised later. (Technique mastery has a cap per technique, in data: see
  §4.)

---

## 9. Technical decisions

### Platform

- **Single-page browser game**: HTML + plain JavaScript + `<canvas>`.
- **The only platform is the Claude app**, on phones and computers. The game
  is published there as a claude.ai Artifact. Nothing else is supported or
  tested. **Mobile comes first**:
  - Works in portrait and landscape. The screen's short side is always 480
    logical units and the long side follows the device (`CA.Screen.W/H`
    change on resize; scenes lay out from them every frame).
  - **Touch controls** (`src/ui/touch.js`): a floating joystick on the left
    half, action buttons bottom-right in ink style. Each scene chooses its
    buttons. On a computer the keyboard is used (WASD, J, Space, K, L, Enter).
  - Text is never smaller than 16 logical units (about 13 CSS px on a phone).
  - **Layouts are computed from the screen size** (stacked on narrow screens,
    a button column on wide ones), never from fixed fractions that assume a
    tall phone. Test at least: phone portrait, near-square (the Claude app's
    side panel), and wide.
  - No hover-only UI, no right-click, no scrolling or pinch-zoom.
- **Procedural ink-wash art drawn in code** (see "Art direction" in §2).
  Canvas 2D paths, gradients, `globalAlpha` and blend modes. No sprite
  sheets, so almost no image assets.
- **Resolution.** Logical units (short side = 480) scaled to fill the
  window, at the real device resolution (`devicePixelRatio`, capped at 3)
  so strokes stay smooth.
- **No npm, no server.** `index.html` is the development entry point.
  The Artifact viewer only runs inline scripts, so `tools/build_artifact.py`
  bundles everything into `dist/cultivation-adventure.html` (git-ignored),
  which is published as the Artifact. Rebuild and republish after each step.
  The game fills `#stage`, not the window, so the app's safe-area padding is
  respected. The canvas is capped at ~4.5M pixels.

### One namespace, plain scripts

- Code is split into many plain `<script>` files loaded in order from
  `index.html` (no ES modules: the bundle inlines them in that order).
- All code lives under **one global namespace object**: `window.CA`
  (e.g. `CA.Combat`, `CA.Data.enemies`). No other globals.
- Data files are `.js` files that assign plain objects, e.g.
  `CA.Data.enemies = { ... }`. They contain **only data, no logic**.

### Planned folder layout

```
index.html            entry point, loads scripts in order
css/style.css
src/
  core/               game loop, input, renderer, scene manager, save/load, rng, events
  systems/            cultivation, breakthrough, inventory, techniques, body, sects, story
  combat/             combat interface + real-time implementation
  scenes/             title, meditation (idle), world map, exploration, combat, menus
  ui/                 HUD, panels, text boxes
  render/             ink toolkit: brush strokes, ink splashes, paper, mountains, mist,
                      silhouettes, accent effects, layer cache
data/                 realms.js, techniques.js, items.js, enemies.js, regions.js, story/...
                      (visual look of enemies/regions is also data: shape + brush params)
assets/
  audio/
docs/                 longer design notes, story bible, balance notes
tools/                optional helper scripts (not needed to play)
```

### Code rules

- **Separate logic from rendering.** Systems (cultivation, combat math,
  inventory) don't draw. Scenes and UI draw. This keeps systems easy to test
  and lets us change visuals later.
- **Fixed-timestep game loop** (e.g. 60 updates/s), rendering with
  `requestAnimationFrame`. Idle math uses real elapsed time.
- **Game state is one plain serializable object** (`CA.state`). No class
  instances inside the save data. Everything needed to restore the game is
  in it.
- **Data refers to data by string id** (`"tech_ember_palm"`), never by
  array index.
- Systems talk through a small **event bus** (`CA.Events.emit / on`) to stay
  decoupled (e.g. `breakthrough:success` → story system reacts).
- **Seeded RNG** (`CA.Rng`) for anything random, so bugs can be reproduced.
- Plain, readable JavaScript. Comments explain *why*, not *what*.
- No external libraries unless clearly worth it.

### Rendering rules for the ink style

- **All drawing goes through `src/render/`** (e.g. `CA.Ink.stroke`,
  `CA.Ink.splash`, `CA.Ink.mountains`). Scenes describe *what* to draw;
  the ink toolkit decides *how* it looks. This keeps the style consistent and
  lets us restyle in one place.
- **Brush wobble uses seeded randomness**, so a shape looks the same every
  frame (no flickering) unless it is meant to move.
- **Cache static layers.** Paper, mountains and mist are drawn once to
  offscreen canvases and reused; only redraw on resize or scene change.
  Only characters and effects are drawn every frame.
- **Accent colours are named constants** in one palette object
  (`CA.Ink.PALETTE`: `red`, `gold`, plus the small set of technique
  accents). Data refers to them by name (`accent: "indigo"`), never by hex
  value. They are used only for the cases listed in §2; everything else
  uses ink tones.
- **Fonts** are wrapped by two helpers (`CA.Text.title(...)`,
  `CA.Text.body(...)`), so no scene picks a font by itself. Wait for fonts
  to load before drawing text to the canvas.
- **Cached layers are drawn 1:1 on whole device pixels** (`CA.Ink.drawLayer`
  fast path): build them at `CA.Screen.pixelScale`. Scaled or sub-pixel
  `drawImage` was measured ~5–10x slower (47 ms → 10 ms per frame at 2x DPR).
- **Performance target:** 60 FPS on an ordinary laptop. If a brush effect is
  too slow, cache it or simplify it — feel in combat beats pretty strokes.

### Big numbers

Because growth is endless, stats and Qi will grow very large. Use plain JS
numbers (they go up to about 1e308, enough for a long time), and always
show them through one formatting helper (`CA.Format.num`: 1,234 → 12.3K →
4.56M → ... → scientific notation). Balance with multipliers per realm,
not with huge flat values.

### Testing

- A `tests.html` page that runs plain-JS tests for the systems (cultivation
  math, breakthroughs, save migration) in the browser.
- Before each commit: run `node --check` on every script (a syntax error
  breaks the whole game), then check the game starts and the new feature works, on a
  phone-sized portrait screen and a computer-sized one (headless browser,
  including a simple bot that plays the fight).
- Progress reports to the user describe what changed in the game, not the
  code. Code details belong in this file and in comments.

---

## 10. Build plan

Each step ends with something **playable** and a commit. Don't start a step
before the previous one works.

### Phase 0 — Foundations
0. **Skeleton.** `index.html`, canvas scaled to fit the window (logical
   resolution + `devicePixelRatio`), the `CA` namespace, fixed-timestep loop,
   input (keyboard), a simple scene manager, debug overlay (FPS).
   *Playable:* a shape you can move on screen.
0b. **Ink toolkit, first version.** Paper background, one brush-stroke
   function, layered misty mountains (cached), a simple silhouette figure,
   the palette (red, gold, technique accents), and the two fonts. *Visible:* the
   moving figure in front of ink mountains on paper, with a brush-font
   title and a line of body text. This sets the look early, before combat.

### Phase 1 — Smallest playable version (the core loop)
1. **Combat prototype (Plan A test).** One arena; hero with move, dodge
   (dash + i-frames), basic attack; one enemy type with a telegraphed attack;
   HP bars; hit feedback. *Playable:* fight and kill (or die to) an enemy.
2. **Combat prototype, part 2.** Qi bar in combat, 2 Qi techniques with
   cooldowns, 2 more enemy types, a small wave. **Decision point:** keep
   real-time, or switch to Plan B. Write the decision in §6.
3. **Meditation scene (idle).** Qi grows over time, the first realm with
   sub-stages, a breakthrough button with success chance and failure cost.
   All values from `data/realms.js`.
4. **Save / load.** `localStorage` save with `version`, offline Qi with a
   cap, the "return to last save point" rule.
5. **Connect the loop.** Meditate → go out to a small area → fight → bring
   back loot (e.g. beast cores that help breakthroughs) → meditate again.
   *This is the Minimum Playable Version: the idle + action loop works.*

### Phase 2 — Make power varied
6. **Techniques system.** Learn techniques from scrolls; equip active
   techniques for combat; passive cultivation methods change Qi/s. Data in
   `data/techniques.js`.
7. **Items and inventory.** Weapons and spirit items, equipping, upgrading
   with materials. Data in `data/items.js`.
8. **Body / blood cultivation.** A second progress track that doesn't use
   meridians (training, beast blood). The hero's "other way".
9. **The damaged meridians.** Apply the hero's handicap to the meridian path
   and balance it so the other paths matter.

### Phase 3 — The world
10. **Exploration map.** A small region made of rooms/screens from data,
    with enemies, chests and exits.
11. **Hidden caves and inheritances.** Secret entrances, a small trial or
    puzzle, a unique reward.
12. **Ink art pass 1.** Polish the ink toolkit: better hero and enemy
    silhouettes with poses/animation, ink-splash hits, technique effects in
    red and the technique accents, ink-wash scene transitions, one region fully painted.

### Phase 4 — Story and people
13. **Dialogue / story system.** Text boxes, simple choices, story flags,
    chapters from data.
14. **Chapter 1.** The orphan, the "no talent" test, the first humiliation,
    the first secret. Introduce one mentor and one rival.
15. **Sects (optional join).** One sect with missions, a shop, a mentor, and
    a choice to join or stay independent.

### Phase 5 onward — Grow
New regions, realms, enemies, bosses, techniques, chapters, audio, balance
passes. Each addition is mainly **new data**, following the rules above.

---

## 11. Working agreement

- Work in small, playable steps. Commit after each one.
- Keep this file up to date: decisions, the build plan status, open questions.
- Simple ink placeholders (plain silhouettes, basic strokes) are fine until
  Phase 3. Even placeholders follow the palette: ink tones + the accents.
- When in doubt about a design question, ask — don't invent big lore or
  systems without checking.

## 12. Open questions

- Exact balance numbers (Qi rates, breakthrough chances, injury
  duration) — decided by playing, step by step.

## 13. Progress log

- 2026-11-29 — Design document created. No game code yet. Next: step 0.
- 2026-11-29 — Art style changed from pixel art to ink-wash (sumi-e)
  inspired art drawn in code. Added step 0b (ink toolkit).
- 2026-11-29 — Decided: red = combat, gold = growth/fate, a small set of
  secondary accents for technique variety. Two fonts: brush font for
  titles/names, clean font for all reading text.
- 2026-11-29 — Decided: all game text is in English.
- 2026-11-29 — Decided: nothing is lost on death, the penalty is the
  "Shattered Breath" injury. 9 realms × 4 sub-stages, open for more. The
  game is endless, the goal is to become as strong as possible. The player
  names the hero. Fonts: Kaushan Script (brush) + EB Garamond (reading).
- 2026-11-29 — **Step 0 done.** Skeleton: `CA` namespace, canvas fitted to
  the window at 1280×720 logical with devicePixelRatio, keyboard input as
  named actions (`CA.Input`), scene manager, fixed-timestep loop (60 UPS)
  with render interpolation, debug overlay. Sandbox scene: a circle you
  move with WASD/arrows. Tested on `file://` in headless Chromium.
  Next: step 0b (ink toolkit).
- 2026-11-29 — **Step 0b done.** Ink toolkit in `src/render/`: palette
  (`CA.Ink.PALETTE`, `tone()`, `accent()`), brush stroke with taper, wobble,
  ragged edges and dry-brush streaks (`CA.Ink.stroke`, `CA.Ink.blot`),
  cached layers, rice paper, 5-layer parallax mountains with mist,
  silhouette figure with walk cycle, red seal stamp, two-font text helpers
  (`CA.Text.title / body`). Seeded RNG in `src/core/rng.js`. Fonts vendored
  in `assets/fonts/` with their OFL licences; they load on `file://` in
  Chromium. Accent hex values and both fonts kept as planned after seeing
  them on the paper (swatches show with the debug overlay).
  Next: step 1 (combat prototype).
- 2026-11-29 — Platforms decided: phones, the Claude app and Chrome only
  (Firefox dropped). Screen became adaptive (short side 480, portrait or
  landscape), touch controls added (joystick + ink buttons). The user wants
  progress reports about the game, not the code.
- 2026-11-29 — **Step 1 done (combat prototype).** Arena "Ash Valley":
  hero with walk, dodge (dash + i-frames, afterimages), strike (auto-aims at
  the nearest enemy, can chain, dodge cancels the end). Ash Wolf: circles,
  crouches with a red danger streak on the ground (wind-up can't be
  interrupted), leaps, then pants (the opening to punish). 3 waves. Hit
  feedback: hit-stop, flash, knockback, ink splashes, damage numbers,
  screen shake when hurt. Victory/defeat screen, tap to restart. Data in
  `data/combat.js` and `data/enemies.js`. Next: user plays it; then step 2.
- 2026-11-29 — **Platform narrowed to the Claude app only** (phone and
  computer). Chrome/`file://` support removed: no vendored fonts (Google
  Fonts), no local-file workarounds. Keyboard stays for the computer app.
- 2026-11-29 — **Combat decision: real-time (Plan A).** User feedback on
  step 1: dodge feels good, strikes fine, wolves killed fairly easily but not
  instantly. Ash Wolves are early-region enemies.
- 2026-11-29 — **Step 2 done.** Qi in battle (pool 100, starts at 50,
  slow regen, basic strikes draw Qi from enemies). Two techniques in
  `data/techniques.js`: Ember Palm (red, close cone burst that breaks a
  beast's guard) and Severing Crescent (indigo, flying blade that cuts
  through). Name shown in brush font when cast; phone buttons "Palm"/"Arc"
  grey out without Qi and show cooldowns; on a computer K / L with a list.
  New enemies: Ironbristle Boar (paws the ground, long charge, dazed when it
  hits a wall) and Rogue Disciple (straw hat, keeps away, raises a red-lit
  hand and throws Qi darts). Ash Valley now has 5 waves. Next: user tests;
  then step 3 (meditation / idle).
- 2026-11-29 — Fix: the boar's charge was cancelled whenever it touched an
  arena edge (e.g. charging along it). Now it only ends when the charge is
  mostly blocked head-on.
- 2026-11-29 — **Step 3 done (meditation).** The game now opens on the
  meditation screen. Realms and numbers in `data/realms.js` (all 9 realms,
  4 sub-stages, cap = qiBase × 1.45^stage). Logic in
  `src/systems/cultivation.js`; state in `CA.state` (`src/core/state.js`).
  Qi flows in all the time, also during fights (`CA.Loop.addSystem`), and
  stops at the cap. An ensō ring fills with Qi and turns gold when full.
  Focused breathing: tap (Space) at the top of each breath for bonus Qi,
  streaks up to ×4. Break Through (B / Enter): minor 85%, major 55%, +8% per
  failure; failure = "Backlash" (lose 35% of the stage's Qi, half Qi rate
  and no attempts for 30 s, 60 s for a major one). Venture Out (E) goes to
  Ash Valley; after the fight you return to meditation. Menu buttons work by
  tap or mouse click (`src/ui/buttons.js`). Numbers shown via
  `CA.Format.num`. Not yet: saving (step 4), rewards from fights (step 5).
- 2026-11-29 — Meditation fixes after user feedback: buttons and Qi text
  overlapped on a near-square screen (layout assumed a tall phone). Layout
  is now computed from the space (stacked / button column). New meditation
  backdrop, different from the combat valley: a cliff ledge above a sea of
  clouds under a pale moon, a wind-bent pine, distant birds
  (`src/render/scenery.js`). Pacing re-tuned for years of play (see §4).
- 2026-11-29 — User set realm 1 to take ~30 min (Kindled Breath raised to
  ~1.5 h so each realm is longer than the last).
- 2026-11-29 — **Step 4 done (save / load).** `src/core/save.js`: saves to
  the artifact `db` (private per player, follows them across devices) plus a
  localStorage copy; newer copy wins on load; a newer save from another
  device replaces the open game; autosave every 30 s, on breakthroughs, on
  falling, and when the app goes to the background. Offline catch-up
  (capped at 12 h, simulated a minute at a time). "While you were away"
  note on the meditation screen; red warning if saving is impossible.
  Death rule: `src/systems/injury.js` + `data/rules.js` — Shattered Breath
  (10 min +2/realm, stacks to 3 ×1.5 longer; Qi rate ×0.5/0.4/0.3; HP and
  damage ×0.8/0.7/0.6; no breakthroughs; heals 3× faster while meditating).
  The fall screen explains it. Note: offline Qi stops at the stage cap, so
  long absences in early realms are partly wasted (by design for now).
- 2026-11-29 — **Step 5 done: the core loop is closed (Minimum Playable
  Version).** Meditate → Venture Out → fight → loot → use it → meditate.
  `data/items.js` + `src/systems/inventory.js` (`CA.state.inventory`):
  **Beast Cores** (wolves 40%, boars 1-2) add +5% to the next breakthrough,
  up to +30%, spent on the attempt either way (`hero.prepBonus`);
  **Spirit Stones** (rare, gold; rogue disciples 35%, +1 for clearing Ash
  Valley) give 10 minutes of Qi at once. Loot goes into the inventory the
  moment it drops (nothing lost if you fall); floating "+1 Beast Core" text
  and a "Gathered:" line on the end screen. Meditation has two item buttons
  (keys 1 / 2). Cultivation now makes the hero stronger in fights: HP and
  damage ×1.08 per sub-stage, ×1.6 per realm (`data/realms.js`).
  Known gap: there is only one area, so it gets easy as you grow; harder
  regions come with the exploration map (step 10) or earlier if needed.
- 2026-11-29 — **Step 6 done (techniques).** `CA.state.techniques`
  {known, equipped, method, uses} + `src/systems/techniques.js`. New
  Techniques screen (`src/scenes/techniques.js`, button top-left on
  meditation / T): Combat tab puts known techniques into slots I / II and
  shows mastery; Methods tab picks the practised cultivation method;
  unknown ones show as "still out there". New actives: **Jade Ward** (jade;
  1.6 s shell that blocks everything, throws attackers back and dazes them)
  and **Azure Step** (azure; a cutting dash). Methods: Dust Road (start),
  Ember Lung (+25% Qi), Still Water (+10% Qi, double breath bonus), Iron
  Marrow (+10% Qi, +15% combat). Scrolls drop in Ash Valley (rogue
  disciples 15%, clearing 50%; `scrollPool` in the encounter) and are
  learned at once; if all are known, a Spirit Stone instead. Mastery: each
  use in a fight trains it, level = floor(sqrt(uses/8)), +8% damage per
  level, no cap. Desktop keys in fights are still K / L for slots I / II.
- 2026-11-29 — User decision: technique mastery is capped (5 levels,
  `CA.Data.mastery.maxLevel`, per-technique `maxMastery`), and techniques
  have a realm `tier`: scrolls only drop once the hero reaches that realm,
  and a known technique of a higher tier can't be equipped yet. First tier-1
  technique: Scattered Ember Rain (a fan of five embers; projectile `count`
  / `spread`). The Techniques screen hides unknown higher-realm entries,
  shows "needs <realm>" for locked ones, and pages the list when it doesn't
  fit.
- 2026-11-29 — **Step 7 done (gear).** `data/gear.js` + `src/systems/gear.js`
  (`CA.state.gear` {owned: {id: level}, weapon, charm}) + Gear screen
  (`src/scenes/gear.js`, button top-right on meditation / G). One weapon and
  one charm equipped. Effects: strike, reach, hp, tech (multipliers), qiRate,
  qiRegen, combatQi (added). Tier 0: Rusted Iron Sword (start), Wolf-Fang
  Blade, Ashwood Staff; Cracked Jade Pendant, Boar-Bone Talisman, Ink-Stone
  Bead. Upgrades +1..+5 cost Beast Cores (and Spirit Stones from +3), so
  cores now compete between breakthroughs and gear. Drops: wolves 5%, boars
  10%, rogue disciples 8% (`gear` drops with a `pool`); a duplicate becomes 2
  Beast Cores. Gear follows the same rule as techniques: upgrade limit +
  realm tier (applied without asking; user can veto).
- 2026-11-29 — Fix (user report): Beast Cores could be used when the
  breakthrough chance was already at its 97% limit, wasting them. Now the
  button is disabled ("chance is at its highest").
- 2026-11-29 — **Step 8 done (body cultivation).** `data/body.js` +
  `src/systems/body.js` (`CA.state.body` {realm, stage, temper}) + Body
  screen (`src/scenes/body.js`, top bar on meditation / Y). Tempering comes
  only from fighting (strike +1, wound +3, kill: enemy `tempering`) and from
  refining **Beast Blood** (new drop: wolves 25%, boars 60%; +25 each).
  Stages advance by themselves; Peak → next body realm costs Beast Blood
  ×3 per realm ("Break the Body", no failure). Body gives HP ×1.06/stage
  ×1.5/realm, strike ×1.04/×1.3, damage taken ×0.98/×0.88. Fights show
  "Body tempered" when a stage is reached and "body +N" on the end screen.
  Meditation's top bar is now Techniques · Body · Gear.
- 2026-11-29 — **Step 9 done (damaged meridians).** `data/meridians.js`,
  `hero.meridians = "damaged"`: Qi flow ×0.6 and breakthroughs −10 points
  (minor 75%, major 45%), shown under the realm name on the meditation
  screen. To keep the pacing the user agreed (realm 1 ~30 min), the realm
  Qi rates in `data/realms.js` are now written for a healthy body (÷0.6);
  so mending the meridians later (story arc) will be a big, felt boost.
  The other paths (methods, gear, body) are what make up for it now.
- 2026-11-29 — **Step 10 done (exploration map).** "Venture Out" opens a
  world map (`src/scenes/map.js`) with region cards (locked by realm tier);
  a region is explored room by room (`src/scenes/explore.js`, data in
  `data/regions.js`). Each room is one screen with exits on its edges; its
  enemies (`waves`) block the paths (red slashes) until beaten; HP and Qi
  carry over between rooms; a shrine room heals; chests (`CA.Data.chests`)
  open once forever (`CA.state.world.opened`); a minimap top-right shows
  seen rooms and unopened chests (gold dot); "home" exit returns to
  meditation; falling returns home injured. Regions: **Ash Valley** (tier 0,
  6 rooms, 3 chests) and **Red Pine Ridge** (tier 1 / Kindled Breath, enemy
  HP & damage ×2.6, loot ×2). Battle engine: encounter objects with
  `room: true`, region mods `enemyHp/enemyDmg/lootMult`, `CA.Combat.grant`
  for loot tables. Shared fight glue moved to `src/combat/fight.js`; the
  old single-arena scene was removed (its encounter stays in data as
  `ash_valley_arena`). Floating texts stack instead of overlapping.
- 2026-11-30 — **Step 11 done (hidden caves and inheritances).** Some rooms
  hold a hollow-sounding boulder (`secret`): strike it to open a hidden cave
  (`hidden` room with a `back` way out; shown on the minimap once found;
  `CA.state.world.secrets`). Trials: **Cave of Echoes** (Ash Valley, off
  Wolf Rise) — bells ring in a sequence (gold), strike them in the same
  order; **Tomb of the Split Bowl** (Red Pine Ridge, off Hermit's Ruin) —
  survive three hard waves. Each gives an inheritance once
  (`CA.state.world.inheritances`), shown as a gold scroll with lore and a
  red seal: **Cracked Vessel Sutra** (method: Qi +20%, body tempers 50%
  faster) and **Overflowing Vessel** (tier 1 technique: pours out ALL held
  Qi in a burst around the hero; damage grows with the Qi spent). Unique
  techniques (`unique: true`) never drop as scrolls and stay hidden in the
  Techniques screen until found. Saves now fill missing fields at any depth
  (`withDefaults` in save.js), so older saves keep working.
