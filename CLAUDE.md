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
    secondary accent from a **small fixed set** (for example deep indigo,
    jade green, pale azure), chosen in its data. Red stays the default.
    Rules: one accent per technique, never more than two accent colours on
    screen in normal combat, and gold is never used for ordinary attacks.
- **UI** looks like part of the painting: brush-stroke bars, scroll-like
  panels, a seal stamp for confirmations.
- **Typography: two fonts, each with one job.**
  - **Brush font** for titles, chapter names, technique names when they are
    cast, realm names at a breakthrough, and the names of important
    characters: big text, few words, read in a glance.
  - **Clean, very readable font** for everything you actually *read*:
    dialogue, descriptions, menus, numbers, tooltips. It should still fit the
    mood (e.g. a calm serif), but readability comes first.
  - Readability rules: body text never in the brush font; dark ink text on
    light paper (or the reverse) with strong contrast; a minimum text size
    at the logical resolution; a soft paper-coloured panel behind text that
    sits on busy backgrounds.
  - Fonts must have a licence that allows bundling (e.g. SIL Open Font
    License) and are vendored in `assets/fonts/`. **Game text is in
  English**, so both fonts need full Latin support (no need for Hebrew). Fall back to system fonts
    if a font fails to load.
- **Motion.** Ink spreads and fades: hits leave splashes that dry away,
  techniques bloom like ink in water, scene transitions as ink washes.

---

## 3. The hero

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

Our own names (placeholders, to change later). Each realm has a few
sub-stages (e.g. early / middle / late / peak).

1. Mortal Body
2. Qi Gathering
3. Foundation
4. (more later — the list is open-ended and data-driven)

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

**Status:** Plan A not tested yet.

---

## 7. Death and saving

- On death the player **returns to the last save point** (a meditation spot,
  a sect room, a cave entrance).
- What is lost: progress since that save point (loot picked up on the way,
  map position). What is kept: decided later, write it here when decided.
- Idle Qi gained offline is applied at load time, with a cap (e.g. max 12
  hours) so that leaving the game closed is not better than playing.
- Save format: one JSON object in `localStorage`, with a `version` field and
  a **migration** function for each version change. Never break old saves
  without a migration.

---

## 8. Scope

- **Big and open-ended.** The game will grow for a long time: new regions,
  realms, sects, story chapters.
- So: **data-driven and modular.** Adding a new enemy, item, technique or
  realm should mean adding data, not writing new code (unless it has a truly
  new mechanic).
- Always keep the game **playable** after each step. Small steps, each one
  committed.

---

## 9. Technical decisions

### Platform

- **Single-page browser game**: HTML + plain JavaScript + `<canvas>`.
- **Procedural ink-wash art drawn in code** (see "Art direction" in §2).
  Canvas 2D paths, gradients, `globalAlpha` and blend modes. No sprite
  sheets, so almost no image assets.
- **Resolution.** The game uses a fixed *logical* size (e.g. 1280×720) and
  the canvas is scaled to fit the window, keeping the aspect ratio, at the
  real device resolution (`devicePixelRatio`) so strokes stay smooth.
- **Runs locally**: open `index.html` by double-clicking it. **No build step,
  no npm, no server required.**

### Why no ES modules and no `fetch()` for data

Browsers block ES modules (`<script type="module">`) and `fetch()` of local
files when the page is opened via `file://`. To keep "double-click to play":

- Code is split into many plain `<script>` files loaded in order from
  `index.html`.
- All code lives under **one global namespace object**: `window.CA`
  (e.g. `CA.Combat`, `CA.Data.enemies`). No other globals.
- Data files are `.js` files that assign plain objects, e.g.
  `CA.Data.enemies = { ... }`. They contain **only data, no logic**.

If we ever need a dev server or a bundler, that is a conscious decision
recorded here.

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
  fonts/              vendored fonts, if any (no CDN)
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
- No external libraries unless clearly worth it; if added, they are vendored
  into the repo (no CDN, so the game works offline).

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
- **Fonts** are loaded with `@font-face` from `assets/fonts/` and wrapped by
  two helpers (e.g. `CA.Text.title(...)`, `CA.Text.body(...)`), so no scene
  picks a font by itself. Wait for fonts to load (`document.fonts.ready`)
  before drawing text to the canvas. Check in step 0b that local fonts load
  when opened via `file://` in Chrome and Firefox.
- **Performance target:** 60 FPS on an ordinary laptop. If a brush effect is
  too slow, cache it or simplify it — feel in combat beats pretty strokes.

### Testing

- A `tests.html` page that runs plain-JS tests for the systems (cultivation
  math, breakthroughs, save migration) in the browser.
- Before each commit: open the game, check it starts and the new feature works.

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
   the palette (red, gold, technique accents), and the two fonts (pick
   them, vendor them, test that they load on `file://`). *Visible:* the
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

- What exactly is kept/lost on death?
- Final realm names and how many realms.
- Rough length of a play session we're aiming for (idle check-ins vs long
  sessions).
- The exact set of secondary technique accents (2–3 colours) and their
  hex values — decide in step 0b by seeing them on the paper.
- Which two fonts exactly (decide in step 0b).
- Hero's name.

## 13. Progress log

- 2026-11-29 — Design document created. No game code yet. Next: step 0.
- 2026-11-29 — Art style changed from pixel art to ink-wash (sumi-e)
  inspired art drawn in code. Added step 0b (ink toolkit).
- 2026-11-29 — Decided: red = combat, gold = growth/fate, a small set of
  secondary accents for technique variety. Two fonts: brush font for
  titles/names, clean font for all reading text.
- 2026-11-29 — Decided: all game text is in English.
