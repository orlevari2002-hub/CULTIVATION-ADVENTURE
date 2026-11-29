// Exploring a region (build plan step 10): walk from room to room, fight
// what blocks the path, open chests, rest at the shrine, and walk home.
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
    return out;
  }

  function locked() {
    return room().waves.length > 0 && !cleared[roomId] && !(battle && battle.cleared);
  }

  function loadRoom(id, fromDir) {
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
    view = CA.CombatView.create();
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

    enter(params) {
      regionId = (params && params.region) || "ash_valley";
      region = CA.Data.regions[regionId];
      cleared = {};
      carry = null;
      fade = null;
      fallen = null;
      hintTime = 0;
      CA.Fight.touchButtons();
      loadRoom(region.start, null);
    },

    update(dt) {
      hintTime += dt;
      roomTitleT += dt;
      restedT = Math.max(0, restedT - dt);
      const L = layoutFor(roomId);
      if (battle.bounds !== L.bounds) battle.bounds = L.bounds;

      // Room transitions: an ink wash out, then in.
      if (fade) {
        fade.t += dt;
        if (fade.out && fade.t >= 0.25) {
          if (fade.to === "_home") { CA.Save.request(); CA.Scenes.switchTo("meditation"); return; }
          loadRoom(fade.to, fade.dir);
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
      if (restedT > 0) {
        CA.Text.body(ctx, "The shrine's stillness restores you", L.W / 2, 140, { size: 18, align: "center", alpha: Math.min(1, restedT), panel: true });
      } else if (locked() && battle.enemies.length && roomTitleT > 2.4 && roomTitleT < 5) {
        CA.Text.body(ctx, "The way on is blocked until they fall", L.W / 2, 140, { size: 16, align: "center", alpha: 0.7, panel: true });
      }
      if (!CA.Touch.enabled && hintTime < 10 && !battle.result) {
        CA.Text.body(ctx, "WASD move  ·  J strike  ·  Space dodge  ·  K / L techniques", L.W / 2, L.H - 18,
          { size: 16, align: "center", alpha: Math.min(1, 10 - hintTime) * 0.8, panel: true });
      }
      if (fade) {
        const k = fade.out ? fade.t / 0.25 : 1 - fade.t / 0.25;
        ctx.fillStyle = CA.Ink.tone(0.88, Math.max(0, Math.min(1, k)));
        ctx.fillRect(0, 0, L.W, L.H);
      }
      CA.Debug.line("room " + roomId + (locked() ? " (locked)" : ""));
    },
  };
})());
