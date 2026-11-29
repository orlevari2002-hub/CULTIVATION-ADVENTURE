// Drawing for a battle: arena, entities, effects, HUD. Reads the battle
// state from CA.Combat but never changes it.
//
//   const view = CA.CombatView.create()
//   view.consume(battle)          // turn new battle events into effects
//   view.update(dt)
//   view.render(ctx, battle, layout)
CA.CombatView = (function () {
  const sign = (v, prev) => (Math.abs(v) < 0.15 ? prev : v > 0 ? 1 : -1);

  function create() {
    const effects = [];
    let shake = 0;
    let time = 0;
    let heroFacing = 1;
    const wolfFacing = {};
    let ghostTimer = 0;

    function add(e) { e.t = 0; effects.push(e); }

    function splash(x, y, dir, color, count, seed) {
      const rng = CA.Rng.create(seed);
      const drops = [];
      for (let i = 0; i < count; i++) {
        const spread = rng.range(-0.9, 0.9);
        const c = Math.cos(spread), s = Math.sin(spread);
        const dx = dir.x * c - dir.y * s, dy = dir.x * s + dir.y * c;
        const sp = rng.range(60, 260);
        drops.push({ x, y: y - 14, vx: dx * sp, vy: dy * sp, r: rng.range(1.5, 5), seed: rng.int(1, 1e9) });
      }
      add({ type: "splash", drops, color, life: 0.8 });
    }

    function consume(b) {
      for (const ev of b.events) {
        const id = Math.round(ev.x * 7 + ev.y * 13 + time * 1000);
        switch (ev.type) {
          case "swing": add({ type: "slash", x: ev.x, y: ev.y, dir: ev.dir, life: 0.2, seed: id }); break;
          case "hit":
            splash(ev.x, ev.y, ev.dir, CA.Ink.PALETTE.ink, 7, id);
            add({ type: "number", x: ev.x, y: ev.y - 40, text: String(ev.dmg), color: CA.Ink.PALETTE.ink, life: 0.8 });
            break;
          case "kill": splash(ev.x, ev.y, ev.dir, CA.Ink.PALETTE.ink, 16, id + 1); break;
          case "hurt":
            splash(ev.x, ev.y, ev.dir, CA.Ink.accent("red"), 9, id);
            add({ type: "number", x: ev.x, y: ev.y - 60, text: String(ev.dmg), color: CA.Ink.accent("red"), life: 0.9 });
            shake = 0.25;
            break;
          case "evade": add({ type: "number", x: ev.x, y: ev.y - 66, text: "evaded", color: CA.Ink.tone(0.3), life: 0.6, small: true }); break;
          case "spawn": add({ type: "bloom", x: ev.x, y: ev.y, life: 0.55 }); break;
        }
      }
      b.events.length = 0;
    }

    function update(dt, b) {
      time += dt;
      shake = Math.max(0, shake - dt);
      // Dodge afterimages.
      const h = b.hero;
      if (h.state === "dodge") {
        ghostTimer -= dt;
        if (ghostTimer <= 0) { add({ type: "ghost", x: h.x, y: h.y, facing: heroFacing, life: 0.25 }); ghostTimer = 0.035; }
      }
      for (const e of effects) {
        e.t += dt;
        if (e.type === "splash") {
          for (const d of e.drops) {
            d.x += d.vx * dt; d.y += d.vy * dt;
            const fr = Math.exp(-7 * dt); d.vx *= fr; d.vy *= fr;
          }
        }
      }
      for (let i = effects.length - 1; i >= 0; i--) if (effects[i].t >= effects[i].life) effects.splice(i, 1);
    }

    // ------------------------------------------------------------ drawing

    function drawTelegraph(ctx, e) {
      const at = e.def.attack;
      const p = Math.min(1, e.stateTime / at.windup);
      const L = at.lungeSpeed * at.lungeTime + 10;
      CA.Ink.stroke(ctx, [
        { x: e.x, y: e.y },
        { x: e.x + e.dir.x * L * 0.5, y: e.y + e.dir.y * L * 0.5 },
        { x: e.x + e.dir.x * L, y: e.y + e.dir.y * L },
      ], {
        width: e.r * 1.6, color: CA.Ink.accent("red"), alpha: 0.1 + 0.3 * p,
        seed: "tele" + e.id, taperStart: 0.05, taperEnd: 0.6, dry: 0.4, smooth: false,
      });
    }

    function wolfPose(e) {
      switch (e.state) {
        case "approach": return ["walk", 0];
        case "windup": return ["crouch", e.stateTime / e.def.attack.windup];
        case "lunge": return ["lunge", 0];
        case "recover": return ["pant", 0];
        case "stagger": return ["stagger", 0];
        default: return ["idle", 0];
      }
    }

    function drawEnemy(ctx, e) {
      const prev = wolfFacing[e.id] || 1;
      const f = sign(e.dir.x, prev);
      wolfFacing[e.id] = f;
      const [pose, poseT] = wolfPose(e);
      let alpha = 1, tone = 0.05;
      if (e.state === "spawn") alpha = Math.min(1, e.stateTime / 0.5);
      if (e.dead) { alpha = Math.max(0, 1 - e.deathTime / 1.2); tone = 0.05 + e.deathTime * 0.5; }
      if (e.flash > 0) tone = 0.75;
      CA.Ink.wolf(ctx, e.x, e.y, {
        facing: f, time: time + e.id, pose: e.dead ? "stagger" : pose, poseT,
        size: e.def.look.size * 0.95, tone, alpha, seed: "wolf" + e.id,
      });
      if (!e.dead && e.hp < e.maxHp) {
        const w = 30, fr = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = CA.Ink.tone(0.7, 0.6);
        ctx.fillRect(e.x - w / 2, e.y - 44, w, 3);
        ctx.fillStyle = CA.Ink.tone(0.05, 0.9);
        ctx.fillRect(e.x - w / 2, e.y - 44, w * fr, 3);
      }
    }

    function drawHero(ctx, b) {
      const h = b.hero;
      heroFacing = sign(h.facing.x, heroFacing);
      let alpha = 1, tone = 0;
      if (h.flash > 0) tone = 0.75;
      else if (h.invuln > 0 && h.state !== "dodge" && Math.floor(time * 16) % 2) alpha = 0.45;
      if (h.state === "dead") { alpha = Math.max(0.25, 1 - b.resultTime); tone = Math.min(0.6, b.resultTime * 0.5); }
      CA.Ink.figure(ctx, h.x, h.y, { facing: heroFacing, moving: h.moving, time, size: 0.72, tone, alpha });
    }

    function drawEffectsUnder(ctx) {
      for (const e of effects) {
        const k = e.t / e.life;
        if (e.type === "bloom") {
          ctx.save();
          ctx.globalAlpha = (1 - k) * 0.5;
          CA.Ink.blot(ctx, e.x, e.y - 10, 8 + k * 30, { color: CA.Ink.tone(0.2), seed: "bloom" });
          ctx.restore();
        } else if (e.type === "ghost") {
          CA.Ink.figure(ctx, e.x, e.y, { facing: e.facing, size: 0.72, tone: 0.45, alpha: (1 - k) * 0.35, shadow: false });
        }
      }
    }

    function drawEffectsOver(ctx) {
      for (const e of effects) {
        const k = e.t / e.life;
        if (e.type === "slash") {
          const a0 = Math.atan2(e.dir.y, e.dir.x);
          const pts = [];
          const sweep = Math.min(1, k * 2.2); // the brush sweeps, then fades
          for (let i = 0; i <= 8; i++) {
            const a = a0 - 1.1 + (i / 8) * 2.2 * sweep;
            pts.push({ x: e.x + Math.cos(a) * 42, y: e.y - 20 + Math.sin(a) * 34 });
          }
          CA.Ink.stroke(ctx, pts, { width: 9, alpha: 0.85 * (1 - k * 0.8), seed: e.seed, taperStart: 0.1, taperEnd: 0.6, dry: 0.7 });
        } else if (e.type === "splash") {
          ctx.save();
          ctx.globalAlpha = 0.85 * (1 - k);
          for (const d of e.drops) CA.Ink.blot(ctx, d.x, d.y, d.r * (1 + k * 0.6), { color: e.color, seed: d.seed });
          ctx.restore();
        } else if (e.type === "number") {
          CA.Text.body(ctx, e.text, e.x, e.y - k * 26, {
            size: e.small ? 16 : 22, weight: 600, align: "center", color: e.color, alpha: 1 - k * k,
          });
        }
      }
    }

    function drawHud(ctx, b, L) {
      const h = b.hero;
      const x = 18, y = 26, w = Math.min(170, L.W * 0.36);
      CA.Text.body(ctx, "Vitality", x, y - 6, { size: 16, alpha: 0.75 });
      CA.Ink.stroke(ctx, [{ x, y: y + 8 }, { x: x + w, y: y + 8 }],
        { width: 9, color: CA.Ink.tone(0.75), seed: "hpbg", taperStart: 0.02, taperEnd: 0.1, smooth: false });
      const fr = h.hp / h.maxHp;
      if (fr > 0) {
        CA.Ink.stroke(ctx, [{ x, y: y + 8 }, { x: x + w * fr, y: y + 8 }], {
          width: 8, color: fr < 0.3 ? CA.Ink.accent("red") : CA.Ink.PALETTE.ink,
          seed: "hp", taperStart: 0.02, taperEnd: 0.15, dry: 0.3, smooth: false,
        });
      }
      const waves = b.enc.waves.length;
      const wave = Math.max(1, b.waveIndex + 1);
      CA.Text.body(ctx, b.enc.name + "  ·  wave " + wave + " / " + waves, L.W - 18, y + 4, { size: 16, align: "right", alpha: 0.75 });
    }

    function drawResult(ctx, b, L) {
      const k = Math.min(1, b.resultTime / 0.8);
      ctx.fillStyle = "rgba(236,228,210," + (0.7 * k) + ")";
      ctx.fillRect(0, 0, L.W, L.H);
      const win = b.result === "victory";
      const title = win ? "The valley falls silent" : "You have fallen";
      const size = Math.min(40, L.W / 11);
      ctx.save();
      ctx.globalAlpha = k;
      CA.Text.title(ctx, title, L.W / 2, L.H * 0.45, { size, align: "center" });
      if (b.resultTime > 0.8) {
        const hint = CA.Touch.enabled ? "Tap to " : "Press Enter to ";
        CA.Text.body(ctx, hint + (win ? "fight again" : "rise again"), L.W / 2, L.H * 0.45 + 40, { size: 18, align: "center", alpha: 0.8 });
      }
      ctx.restore();
    }

    function render(ctx, b, L) {
      ctx.save();
      if (shake > 0) {
        const m = shake * 28;
        ctx.translate(Math.sin(time * 90) * m, Math.cos(time * 77) * m);
      }
      CA.Ink.drawLayer(ctx, L.ground);
      CA.Ink.drawMountains(ctx, L.mountains, (b.hero.x - L.W / 2) * 0.6);

      for (const e of b.enemies) if (!e.dead && e.state === "windup") drawTelegraph(ctx, e);
      drawEffectsUnder(ctx);

      // Draw back to front so nearer things overlap farther ones.
      const things = b.enemies.map((e) => ({ y: e.y, draw: () => drawEnemy(ctx, e) }));
      things.push({ y: b.hero.y, draw: () => drawHero(ctx, b) });
      things.sort((a, c) => a.y - c.y).forEach((t) => t.draw());

      drawEffectsOver(ctx);
      ctx.restore();

      drawHud(ctx, b, L);
      if (b.result) drawResult(ctx, b, L);
    }

    return { consume, update, render };
  }

  // The arena background: paper, a ground wash with grass and stones, and
  // where the ground meets the sky, the mountains. Built once per resize.
  function buildLayout() {
    const W = CA.Screen.W, H = CA.Screen.H;
    const horizon = Math.round(H * (CA.Screen.portrait ? 0.2 : 0.3));
    const ground = CA.Ink.makeLayer(0, 0, W, H, (ctx) => {
      CA.Ink.paper(ctx, W, H, "arena-paper");
      const rng = CA.Rng.create("arena-ground");
      const g = ctx.createLinearGradient(0, horizon, 0, H);
      g.addColorStop(0, CA.Ink.tone(0.6, 0));
      g.addColorStop(0.25, CA.Ink.tone(0.6, 0.10));
      g.addColorStop(1, CA.Ink.tone(0.5, 0.16));
      ctx.fillStyle = g;
      ctx.fillRect(0, horizon, W, H - horizon);
      // Grass tufts: a few quick flicks of the brush.
      const tufts = Math.round((W * (H - horizon)) / 9000);
      for (let i = 0; i < tufts; i++) {
        const x = rng.range(0, W), y = rng.range(horizon + 30, H);
        const depth = (y - horizon) / (H - horizon);
        for (let k = 0; k < 3; k++) {
          const lean = rng.range(-6, 6);
          CA.Ink.stroke(ctx, [{ x: x + k * 3, y }, { x: x + k * 3 + lean, y: y - rng.range(6, 14) * (0.6 + depth) }],
            { width: 2, color: CA.Ink.tone(0.35), alpha: 0.35 + depth * 0.3, seed: rng.int(1, 1e9), taperStart: 0, taperEnd: 0.9 });
        }
      }
      // Stones: soft grey blots.
      for (let i = 0; i < 7; i++) {
        const x = rng.range(0, W), y = rng.range(horizon + 40, H);
        CA.Ink.blot(ctx, x, y, rng.range(4, 10), { color: CA.Ink.tone(0.45), alpha: 0.35, seed: rng.int(1, 1e9), rough: 0.25 });
      }
    });
    const mountains = CA.Ink.buildMountains({
      seed: "arena-mountains", count: 4,
      top: (horizon * 0.55) / H, bottom: (horizon + 8) / H,
      peakBack: horizon * 0.8, peakFront: horizon * 0.45,
    });
    return {
      W, H, horizon, ground, mountains,
      bounds: { x0: 10, x1: W - 10, y0: horizon + 26, y1: H - 8 },
    };
  }

  return { create, buildLayout };
})();
