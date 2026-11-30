// Exploring a region (build plan step 10): walk from room to room, fight
// what blocks the path, open chests, rest at the shrine, and walk home.
//
// Step 11 adds secrets: a hollow-sounding stone in some rooms opens (strike
// it) into a hidden cave with a trial (bells to ring in order, or waves to
// survive) and an inheritance (data/inheritances.js).
//
// Each room is one screen. Its fight uses the normal battle engine (in
// "room" mode: no victory screen; the paths open once it is beaten). HP and
// Qi carry over from room to room; the shrine restores them.
CA.Scenes.register("explore", (function () {
  const DIRS = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
  const OPPOSITE = { n: "s", s: "n", e: "w", w: "e" };

  let regionId = null, region = null;
  let roomId = null;
  let battle = null, view = null;
  let layouts = {}, layoutAt = -1;
  let cleared = {};          // rooms beaten on this trip
  let carry = null;          // { hp, qi } between rooms
  let fade = null;           // { t, out, to, dir } room transition
  let roomTitleT = 0;
  let fallen = null;
  let hintTime = 0;
  let restedT = 0;
  let puzzle = null;         // bell trial: { seq, phase, t, idx, lit, struck }
  let modal = null;          // inheritance claimed: { id, t }
  let say = null;            // short message under the room title: { text, t, color }

  const world = () => CA.state.world;
  const room = () => region.rooms[roomId];

  function layoutFor(id) {
    if (layoutAt !== CA.Screen.resizeCount) { layouts = {}; layoutAt = CA.Screen.resizeCount; }
    if (!layouts[id]) layouts[id] = CA.CombatView.buildLayout({ ground: regionId + ":" + id, mountains: regionId + ":hills" });
    return layouts[id];
  }

  function chestKey() { return regionId + ":" + roomId; }
  function chestOpen() { return !!world().opened[chestKey()]; }

  // Where things sit in this room's arena.
  function spots(L) {
    const bd = L.bounds;
    const r = room();
    const out = { midX: (bd.x0 + bd.x1) / 2, midY: (bd.y0 + bd.y1) / 2 };
    if (r.chest) out.chest = { x: bd.x0 + r.chest.x * (bd.x1 - bd.x0), y: bd.y0 + r.chest.y * (bd.y1 - bd.y0) };
    if (r.shrine) out.shrine = { x: out.midX, y: bd.y0 + (bd.y1 - bd.y0) * 0.3 };
    const at = (p) => ({ x: bd.x0 + p.x * (bd.x1 - bd.x0), y: bd.y0 + p.y * (bd.y1 - bd.y0) });
    if (r.secret) out.secret = at(r.secret);
    if (r.back) out.back = at(r.back);
    if (r.trial && r.trial.type === "bells") out.bells = r.trial.bells.map(at);
    if (r.inheritance) out.carving = { x: out.midX, y: bd.y0 + 34 };
    return out;
  }

  function locked() {
    return room().waves.length > 0 && !cleared[roomId] && !(battle && battle.cleared);
  }

  function secretKey(id) { return regionId + ":" + (id || roomId); }
  function secretOpen(id) { return !!world().secrets[secretKey(id)]; }
  function claimed() { return room().inheritance && !!world().inheritances[room().inheritance]; }
  // The room whose secret leads into this hidden one.
  function originOf(id) {
    for (const k in region.rooms) if (region.rooms[k].secret && region.rooms[k].secret.to === id) return k;
    return region.start;
  }
  function tell(text, color) { say = { text, t: 0, color }; }

  // at: { x, y } (0..1) to place the hero somewhere other than an edge.
  function loadRoom(id, fromDir, at) {
    roomId = id;
    const r = room();
    const L = layoutFor(id);
    const enc = {
      name: region.name + " · " + r.name, room: true,
      waves: cleared[id] ? [] : r.waves, scrollPool: region.scrollPool,
    };
    battle = CA.Combat.create(enc, L.bounds, regionId + ":" + id + ":" + Date.now(), CA.Fight.mods({
      enemyHp: region.difficulty, enemyDmg: region.difficulty, lootMult: region.lootMult,
    }));
    const h = battle.hero, bd = L.bounds, sp = spots(L);
    if (carry) { h.hp = Math.min(carry.hp, h.maxHp); h.qi = Math.min(carry.qi, h.maxQi); }
    // Come in from the side we walked toward.
    const side = fromDir ? OPPOSITE[fromDir] : "w";
    if (side === "w") { h.x = bd.x0 + 40; h.y = sp.midY; h.facing = { x: 1, y: 0 }; }
    if (side === "e") { h.x = bd.x1 - 40; h.y = sp.midY; h.facing = { x: -1, y: 0 }; }
    if (side === "n") { h.x = sp.midX; h.y = bd.y0 + 40; h.facing = { x: 0, y: 1 }; }
    if (side === "s") { h.x = sp.midX; h.y = bd.y1 - 30; h.facing = { x: 0, y: -1 }; }
    if (at) { h.x = bd.x0 + at.x * (bd.x1 - bd.x0); h.y = bd.y0 + at.y * (bd.y1 - bd.y0); }
    view = CA.CombatView.create();
    puzzle = null;
    if (r.trial && r.trial.type === "bells" && !claimed()) {
      const n = r.trial.bells.length, seq = [];
      while (seq.length < r.trial.length) {
        const b = Math.floor(Math.random() * n);
        if (b !== seq[seq.length - 1]) seq.push(b);
      }
      puzzle = { seq, phase: "wait", t: 0, idx: 0, lit: -1, struck: -1, struckT: 0 };
    }
    roomTitleT = 0;
    const v = world().visited[regionId] = world().visited[regionId] || [];
    if (v.indexOf(id) < 0) { v.push(id); CA.Save.request(); }
  }

  // Which exit is the hero standing in, if any?
  function exitHere(L) {
    const h = battle.hero, bd = L.bounds, sp = spots(L);
    const ex = room().exits;
    if (ex.n && h.y <= bd.y0 + h.r * 0.5 + 3 && Math.abs(h.x - sp.midX) < 80) return "n";
    if (ex.s && h.y >= bd.y1 - 5 && Math.abs(h.x - sp.midX) < 80) return "s";
    if (ex.e && h.x >= bd.x1 - h.r - 3 && Math.abs(h.y - sp.midY) < 80) return "e";
    if (ex.w && h.x <= bd.x0 + h.r + 3 && Math.abs(h.y - sp.midY) < 80) return "w";
    return null;
  }

  function leave(dir) {
    const to = room().exits[dir];
    carry = { hp: battle.hero.hp, qi: battle.hero.qi };
    fade = { t: 0, out: true, to, dir };
  }

  // Through a cave mouth (no edge): go to `to`, standing at `at`.
  function goThrough(to, at) {
    carry = { hp: battle.hero.hp, qi: battle.hero.qi };
    fade = { t: 0, out: true, to, dir: null, at };
  }

  // The inheritance: a gold moment and a permanent gift.
  function claim() {
    const id = room().inheritance;
    if (!id || world().inheritances[id]) return;
    world().inheritances[id] = true;
    const inh = CA.Data.inheritances[id];
    if (inh.reward.technique) CA.Techniques.learn(inh.reward.technique);
    modal = { id, t: 0 };
    // Nothing else on screen while the scroll is read.
    CA.Touch.setButtons([]);
    CA.Touch.setJoystick(false);
    battle.events.push({ type: "chest", x: battle.hero.x, y: battle.hero.y });
    CA.Save.request();
  }

  // The bell trial: watch the order, then strike the bells in it.
  function updateBells(dt, sp) {
    const p = puzzle;
    p.t += dt;
    p.struckT = Math.max(0, p.struckT - dt);
    if (p.phase === "wait" && p.t > 1.2) { p.phase = "show"; p.t = 0; }
    if (p.phase === "show") {
      const step = Math.floor(p.t / 0.8);
      p.lit = step < p.seq.length && (p.t % 0.8) < 0.55 ? p.seq[step] : -1;
      if (step >= p.seq.length) { p.phase = "input"; p.idx = 0; p.lit = -1; p.t = 0; }
    } else if (p.phase === "wrong" && p.t > 1) {
      p.phase = "show"; p.t = 0;
    } else if (p.phase === "input" && CA.Input.pressed("attack")) {
      const h = battle.hero;
      let near = -1, best = 70;
      sp.bells.forEach((b, i) => { const d = Math.hypot(h.x - b.x, h.y - b.y); if (d < best) { best = d; near = i; } });
      if (near < 0) return;
      p.struck = near; p.struckT = 0.35;
      if (near === p.seq[p.idx]) {
        p.idx++;
        if (p.idx >= p.seq.length) { p.phase = "done"; claim(); }
      } else {
        p.phase = "wrong"; p.t = 0;
        tell("The echo breaks. Listen again.");
      }
    }
  }

  // ---------------------------------------------------------- drawing

  function drawPaths(ctx, L) {
    const bd = L.bounds, sp = spots(L);
    const shut = locked();
    for (const d in room().exits) {
      const home = room().exits[d] === "_home";
      // A pale worn path running off the edge.
      let x0, y0, x1, y1;
      if (d === "e") { x0 = bd.x1 - 90; x1 = bd.x1 + 20; y0 = y1 = sp.midY; }
      if (d === "w") { x0 = bd.x0 + 90; x1 = bd.x0 - 20; y0 = y1 = sp.midY; }
      if (d === "n") { y0 = bd.y0 + 70; y1 = bd.y0 - 20; x0 = x1 = sp.midX; }
      if (d === "s") { y0 = bd.y1 - 70; y1 = bd.y1 + 20; x0 = x1 = sp.midX; }
      CA.Ink.stroke(ctx, [{ x: x0, y: y0 }, { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 3 }, { x: x1, y: y1 }],
        { width: 46, color: CA.Ink.tone(0.55), alpha: 0.16, seed: "path" + d, taperStart: 0.5, taperEnd: 0 });
      if (shut) {
        // Closed: red brush slashes across the path (danger, CLAUDE.md §2).
        const cx = (x0 * 0.35 + x1 * 0.65), cy = (y0 * 0.35 + y1 * 0.65);
        for (let i = -1; i <= 1; i += 2) {
          CA.Ink.stroke(ctx, [{ x: cx - 18, y: cy - 18 * i }, { x: cx + 18, y: cy + 18 * i }],
            { width: 5, color: CA.Ink.accent("red"), alpha: 0.65, seed: "bar" + d + i, taperStart: 0.1, taperEnd: 0.5, dry: 0.4 });
        }
      } else if (home) {
        const tx = d === "w" ? bd.x0 + 12 : d === "e" ? bd.x1 - 12 : sp.midX;
        CA.Text.body(ctx, "home", tx, (d === "n" ? bd.y0 + 40 : d === "s" ? bd.y1 - 30 : sp.midY - 30),
          { size: 16, align: d === "w" ? "left" : d === "e" ? "right" : "center", alpha: 0.6 });
      }
    }
    const s = spots(L);
    if (s.chest) drawChest(ctx, s.chest.x, s.chest.y, chestOpen());
    if (s.shrine) drawShrine(ctx, s.shrine.x, s.shrine.y);
    if (s.secret) drawSecret(ctx, s.secret.x, s.secret.y, secretOpen());
    if (s.back) drawCaveMouth(ctx, s.back.x, s.back.y, "the way out");
    if (s.carving) drawCarving(ctx, s.carving.x, s.carving.y, claimed());
    if (s.bells) s.bells.forEach((b, i) => drawBell(ctx, b.x, b.y, i));
  }

  // A boulder with a hairline crack; once struck open, a cave mouth.
  function drawSecret(ctx, x, y, open) {
    if (open) { drawCaveMouth(ctx, x, y, "hidden cave"); return; }
    CA.Ink.blot(ctx, x, y - 14, 24, { color: CA.Ink.tone(0.35), alpha: 0.85, seed: "boulder", rough: 0.18 });
    CA.Ink.stroke(ctx, [{ x: x - 4, y: y - 34 }, { x: x + 2, y: y - 20 }, { x: x - 3, y: y - 6 }],
      { width: 1.6, color: CA.Ink.tone(0.85), seed: "crack", taperStart: 0, taperEnd: 0.6, smooth: false });
  }

  function drawCaveMouth(ctx, x, y, label) {
    ctx.save();
    ctx.translate(x, y - 10);
    ctx.scale(1, 0.6);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 32);
    g.addColorStop(0, CA.Ink.tone(0.02, 0.95));
    g.addColorStop(1, CA.Ink.tone(0.2, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    CA.Text.body(ctx, label, x, y + 22, { size: 16, align: "center", alpha: 0.6 });
  }

  // The split bowl carved into the wall: the Cracked Vessel's mark.
  function drawCarving(ctx, x, y, done) {
    const col = done ? CA.Ink.accent("gold") : CA.Ink.tone(0.2);
    CA.Ink.stroke(ctx, [{ x: x - 26, y: y - 8 }, { x: x - 16, y: y + 10 }, { x, y: y + 14 }, { x: x + 16, y: y + 10 }, { x: x + 26, y: y - 8 }],
      { width: 4, color: col, seed: "bowl", taperStart: 0.1, taperEnd: 0.1, dry: 0.4 });
    CA.Ink.stroke(ctx, [{ x: x + 2, y: y - 10 }, { x: x - 3, y: y + 2 }, { x: x + 3, y: y + 16 }],
      { width: 2, color: col, seed: "bowlcrack", taperStart: 0, taperEnd: 0.5, smooth: false });
  }

  function drawBell(ctx, x, y, i) {
    const p = puzzle;
    const lit = p && p.lit === i;
    const struck = p && p.struck === i && p.struckT > 0;
    CA.Ink.stroke(ctx, [{ x, y: y - 62 }, { x, y: y - 40 }], { width: 1.5, color: CA.Ink.tone(0.3), seed: "rope" + i, smooth: false });
    if (lit || struck) {
      ctx.save();
      ctx.globalAlpha = lit ? 0.5 : 0.35;
      CA.Ink.blot(ctx, x, y - 28, 26, { color: lit ? CA.Ink.accent("gold") : CA.Ink.tone(0.4), seed: "glow" + i });
      ctx.restore();
    }
    CA.Ink.stroke(ctx, [{ x: x - 12, y: y - 16 }, { x: x - 9, y: y - 34 }, { x, y: y - 40 }, { x: x + 9, y: y - 34 }, { x: x + 12, y: y - 16 }],
      { width: 9, color: lit ? CA.Ink.accent("gold") : CA.Ink.tone(0.15), seed: "bell" + i, taperStart: 0.1, taperEnd: 0.1 });
    CA.Ink.stroke(ctx, [{ x: x - 15, y: y - 14 }, { x: x + 15, y: y - 14 }], { width: 4, color: CA.Ink.tone(0.15), seed: "lip" + i, smooth: false });
  }

  function drawModal(ctx, L) {
    const inh = CA.Data.inheritances[modal.id];
    const k = Math.min(1, modal.t / 0.6);
    ctx.save();
    ctx.globalAlpha = k;
    ctx.fillStyle = CA.Ink.tone(0.93, 0.92);
    ctx.fillRect(0, 0, L.W, L.H);
    const cx = L.W / 2, w = Math.min(L.W - 40, 560);
    let y = Math.max(80, L.H * 0.22);
    CA.Text.title(ctx, "Inheritance", cx, y, { size: 26, align: "center", alpha: 0.7 });
    y += 46;
    CA.Text.title(ctx, inh.name, cx, y, { size: Math.min(40, L.W / 11), align: "center", color: CA.Ink.accent("gold") });
    y += 40;
    for (const line of inh.lore) {
      const n = CA.Text.bodyWrapped(ctx, line, cx, y, w, { size: 18, align: "center" });
      y += n * 22 + 10;
    }
    const t = CA.Data.techniques[inh.reward.technique];
    if (t) {
      y += 8;
      CA.Text.body(ctx, "You learned " + t.name + (t.type === "method" ? " (a cultivation method)" : " (a technique)"),
        cx, y, { size: 18, weight: 600, align: "center" });
      CA.Text.bodyWrapped(ctx, t.desc, cx, y + 24, w, { size: 16, align: "center", alpha: 0.75 });
      // The red seal beside the small "Inheritance" heading, clear of the name.
      CA.Ink.seal(ctx, cx + 104, Math.max(80, L.H * 0.22) - 10, 34, "承", { seed: "inh-seal" });
    }
    if (modal.t > 1.2) {
      CA.Text.body(ctx, (CA.Touch.enabled ? "Tap" : "Press Enter") + " to continue", cx, L.H - 40, { size: 18, align: "center", alpha: 0.75 });
    }
    ctx.restore();
  }

  function drawChest(ctx, x, y, open) {
    ctx.save();
    ctx.globalAlpha = open ? 0.4 : 1;
    CA.Ink.stroke(ctx, [{ x: x - 16, y: y - 8 }, { x: x + 16, y: y - 8 }], { width: 18, seed: "chestb", taperStart: 0.05, taperEnd: 0.05, smooth: false });
    if (open) {
      CA.Ink.stroke(ctx, [{ x: x - 16, y: y - 20 }, { x: x + 10, y: y - 32 }], { width: 5, seed: "chestl", taperStart: 0, taperEnd: 0.2, smooth: false });
    } else {
      CA.Ink.stroke(ctx, [{ x: x - 18, y: y - 19 }, { x: x + 18, y: y - 19 }], { width: 6, seed: "chestl", taperStart: 0.05, taperEnd: 0.1, smooth: false });
      CA.Ink.blot(ctx, x, y - 10, 3.5, { color: CA.Ink.accent("gold"), seed: "chests" });
    }
    ctx.restore();
  }

  function drawShrine(ctx, x, y) {
    // A small stone lantern.
    const ink = CA.Ink.tone(0.25);
    CA.Ink.stroke(ctx, [{ x: x - 14, y }, { x: x + 14, y }], { width: 7, color: ink, seed: "sh1", smooth: false });
    CA.Ink.stroke(ctx, [{ x, y: y - 2 }, { x, y: y - 26 }], { width: 7, color: ink, seed: "sh2", smooth: false });
    CA.Ink.stroke(ctx, [{ x: x - 11, y: y - 32 }, { x: x + 11, y: y - 32 }], { width: 12, color: ink, seed: "sh3", smooth: false });
    CA.Ink.stroke(ctx, [{ x: x - 18, y: y - 42 }, { x, y: y - 52 }, { x: x + 18, y: y - 42 }], { width: 5, color: ink, seed: "sh4" });
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(Date.now() / 400);
    CA.Ink.blot(ctx, x, y - 32, 3, { color: CA.Ink.tone(0.95), seed: "sh5" });
    ctx.restore();
  }

  // The minimap: rooms you have seen, top right.
  function drawMinimap(ctx, L) {
    const rooms = region.rooms;
    let maxX = 0, maxY = 0;
    for (const id in rooms) { maxX = Math.max(maxX, rooms[id].x); maxY = Math.max(maxY, rooms[id].y); }
    const cell = 16, gap = 5;
    const w = (maxX + 1) * (cell + gap) - gap;
    const x0 = L.W - 16 - w, y0 = 16;
    const seen = world().visited[regionId] || [];
    // Known = seen, or next to a seen room.
    const known = new Set(seen);
    for (const id of seen) for (const d in rooms[id].exits) if (rooms[id].exits[d] !== "_home") known.add(rooms[id].exits[d]);
    // Hidden rooms only show once their secret is found.
    for (const id of Array.from(known)) if (rooms[id].hidden && seen.indexOf(id) < 0) known.delete(id);
    ctx.save();
    ctx.fillStyle = CA.Ink.tone(0.92, 0.6);
    ctx.fillRect(x0 - 6, y0 - 6, w + 12, (maxY + 1) * (cell + gap) - gap + 12);
    for (const id of known) {
      const r = rooms[id];
      const x = x0 + r.x * (cell + gap), y = y0 + r.y * (cell + gap);
      if (id === roomId) ctx.fillStyle = CA.Ink.tone(0.05, 0.9);
      else if (seen.indexOf(id) >= 0) ctx.fillStyle = CA.Ink.tone(0.45, cleared[id] || !r.waves.length ? 0.35 : 0.6);
      else ctx.fillStyle = CA.Ink.tone(0.6, 0.15);
      ctx.fillRect(x, y, cell, cell);
      if (r.chest && seen.indexOf(id) >= 0 && !world().opened[regionId + ":" + id]) {
        ctx.fillStyle = CA.Ink.accent("gold");
        ctx.fillRect(x + cell / 2 - 2.5, y + cell / 2 - 2.5, 5, 5);
      }
    }
    ctx.restore();
  }

  return {
    get battle() { return battle; },       // for tests
    get roomId() { return roomId; },
    get puzzle() { return puzzle; },
    get modal() { return modal; },
    debugGo(id, at) { loadRoom(id, null, at); },   // tests only

    enter(params) {
      regionId = (params && params.region) || "ash_valley";
      region = CA.Data.regions[regionId];
      cleared = {};
      carry = null;
      fade = null;
      fallen = null;
      hintTime = 0;
      modal = null;
      say = null;
      CA.Fight.touchButtons();
      loadRoom(region.start, null);
    },

    update(dt) {
      hintTime += dt;
      roomTitleT += dt;
      restedT = Math.max(0, restedT - dt);
      if (say) { say.t += dt; if (say.t > 2.6) say = null; }
      // The inheritance scroll holds everything until it is read.
      if (modal) {
        modal.t += dt;
        if (modal.t > 1.2 && (CA.Input.pressed("tap") || CA.Input.pressed("confirm") || CA.Input.pressed("attack"))) {
          modal = null;
          CA.Fight.touchButtons();
          CA.Touch.setJoystick(true);
        }
        return;
      }
      const L = layoutFor(roomId);
      if (battle.bounds !== L.bounds) battle.bounds = L.bounds;

      // Room transitions: an ink wash out, then in.
      if (fade) {
        fade.t += dt;
        if (fade.out && fade.t >= 0.25) {
          if (fade.to === "_home") { CA.Save.request(); CA.Scenes.switchTo("meditation"); return; }
          loadRoom(fade.to, fade.dir, fade.at);
          fade = { t: 0, out: false };
        } else if (!fade.out && fade.t >= 0.25) fade = null;
        if (fade && fade.out) return;
      }

      if (battle.result === "defeat" && !fallen) {
        fallen = CA.Fight.fall();
        battle.fallen = fallen;
      }
      if (battle.result) {
        if (battle.resultTime > 0.8 && (CA.Input.pressed("confirm") || CA.Input.pressed("attack") || CA.Input.pressed("tap"))) {
          CA.Scenes.switchTo("meditation");
          return;
        }
      }

      CA.Combat.update(battle, CA.Fight.input(), dt);
      if (battle.cleared) cleared[roomId] = true;
      CA.Fight.drain(battle);

      if (!battle.result) {
        const sp = spots(L), h = battle.hero;
        // Chests open when you walk up to them, once the room is safe.
        if (sp.chest && !chestOpen() && !locked() && Math.hypot(h.x - sp.chest.x, h.y - sp.chest.y) < 40) {
          world().opened[chestKey()] = true;
          battle.events.push({ type: "chest", x: sp.chest.x, y: sp.chest.y });
          CA.Combat.grant(battle, CA.Data.chests[room().chest.loot], sp.chest.x, sp.chest.y);
          CA.Fight.drain(battle);
          CA.Save.request();
        }
        // The shrine restores HP and Qi.
        if (sp.shrine && Math.hypot(h.x - sp.shrine.x, h.y - sp.shrine.y) < 60 && (h.hp < h.maxHp || h.qi < h.maxQi)) {
          h.hp = h.maxHp; h.qi = h.maxQi;
          restedT = 2.2;
        }
        // A hollow-sounding stone: strike it to open the hidden cave.
        if (sp.secret) {
          const d = Math.hypot(h.x - sp.secret.x, h.y - sp.secret.y);
          if (!secretOpen()) {
            if (d < 75 && CA.Input.pressed("attack") && !locked()) {
              world().secrets[secretKey()] = true;
              battle.events.push({ type: "chest", x: sp.secret.x, y: sp.secret.y });
              tell("The stone cracks open: a hidden cave!", CA.Ink.accent("gold"));
              CA.Save.request();
            } else if (d < 90 && !say) {
              tell(locked() ? "Something about that stone... (deal with them first)" : "The stone here sounds hollow. Strike it.");
            }
          } else if (d < 26 && !locked()) {
            const cave = region.rooms[room().secret.to];
            goThrough(room().secret.to, { x: cave.back.x + 0.08, y: cave.back.y });
          }
        }
        // The way out of a hidden cave, back to where its secret was.
        if (sp.back && Math.hypot(h.x - sp.back.x, h.y - sp.back.y) < 26 && roomTitleT > 0.6) {
          const from = originOf(roomId), s = region.rooms[from].secret;
          goThrough(from, { x: s.x, y: Math.min(0.95, s.y + 0.12) });
        }
        if (puzzle) updateBells(dt, sp);
        if (room().trial && room().trial.type === "waves" && battle.cleared && !claimed()) claim();
        const ex = exitHere(L);
        if (ex && !locked()) leave(ex);
      }

      view.consume(battle);
      view.update(dt, battle);
      CA.Fight.updateTouch(battle);
    },

    render(ctx) {
      const L = layoutFor(roomId);
      L.drawUnder = (c) => drawPaths(c, L);
      view.render(ctx, battle, L);
      drawMinimap(ctx, L);

      // The room's name, for a moment after arriving.
      if (roomTitleT < 2.4 && !battle.result) {
        const a = Math.min(1, roomTitleT * 3, (2.4 - roomTitleT) * 1.5);
        CA.Text.title(ctx, room().name, L.W / 2, 110, { size: Math.min(34, L.W / 12), align: "center", alpha: a });
      }
      if (say) {
        CA.Text.body(ctx, say.text, L.W / 2, 140, { size: 18, align: "center", color: say.color,
          alpha: Math.min(1, (2.6 - say.t) * 2), panel: true });
      } else if (puzzle && puzzle.phase !== "done" && roomTitleT > 2.4) {
        CA.Text.body(ctx, puzzle.phase === "input" ? "Strike the bells in the order they rang" : "Listen to the bells...",
          L.W / 2, 140, { size: 16, align: "center", alpha: 0.75, panel: true });
      } else if (restedT > 0) {
        CA.Text.body(ctx, "The shrine's stillness restores you", L.W / 2, 140, { size: 18, align: "center", alpha: Math.min(1, restedT), panel: true });
      } else if (locked() && battle.enemies.length && roomTitleT > 2.4 && roomTitleT < 5) {
        CA.Text.body(ctx, "The way on is blocked until they fall", L.W / 2, 140, { size: 16, align: "center", alpha: 0.7, panel: true });
      }
      if (!CA.Touch.enabled && hintTime < 10 && !battle.result) {
        CA.Text.body(ctx, "WASD move  ·  J strike  ·  Space dodge  ·  K / L techniques", L.W / 2, L.H - 18,
          { size: 16, align: "center", alpha: Math.min(1, 10 - hintTime) * 0.8, panel: true });
      }
      if (modal) drawModal(ctx, L);
      if (fade) {
        const k = fade.out ? fade.t / 0.25 : 1 - fade.t / 0.25;
        ctx.fillStyle = CA.Ink.tone(0.88, Math.max(0, Math.min(1, k)));
        ctx.fillRect(0, 0, L.W, L.H);
      }
      CA.Debug.line("room " + roomId + (locked() ? " (locked)" : ""));
    },
  };
})());
