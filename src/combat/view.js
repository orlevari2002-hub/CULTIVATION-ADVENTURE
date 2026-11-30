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
    let banner = null; // technique name shown when cast

    function add(e) {
      e.t = 0;
      // Several messages at once in the same spot (a chest, a big kill):
      // stack them instead of printing them on top of each other.
      if (e.type === "number") {
        // Move up until no recent message sits on the same line.
        const clash = () => effects.some((f) => f.type === "number" && f.t < 1 &&
          Math.abs(f.x - e.x) < 110 && Math.abs((f.y - f.t / f.life * 26) - e.y) < 20);
        for (let i = 0; i < 8 && clash(); i++) e.y -= 22;
      }
      effects.push(e);
    }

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
          case "hit": {
            const col = ev.accent ? CA.Ink.accent(ev.accent) : CA.Ink.PALETTE.ink;
            splash(ev.x, ev.y, ev.dir, CA.Ink.PALETTE.ink, 7, id);
            if (ev.accent) splash(ev.x, ev.y, ev.dir, col, 5, id + 2);
            add({ type: "number", x: ev.x, y: ev.y - 40, text: String(ev.dmg), color: col, life: 0.8, big: !!ev.accent });
            break;
          }
          case "cast": banner = { name: ev.name, accent: ev.accent, t: 0 }; break;
          case "nova": add({ type: "nova", x: ev.x, y: ev.y, range: ev.range, color: CA.Ink.accent(ev.accent), life: 0.5, seed: id }); shake = 0.18; break;
          case "burst": add({ type: "burst", x: ev.x, y: ev.y, dir: ev.dir, range: ev.range, color: CA.Ink.accent(ev.accent), life: 0.45, seed: id }); break;
          case "noqi":
            // One message at a time, even if the button is tapped again and again.
            if (!effects.some((f) => f.noqi)) {
              add({ noqi: true, type: "number", x: ev.x, y: ev.y - 70, text: "not enough Qi", color: CA.Ink.tone(0.3), life: 0.7, small: true });
            }
            break;
          case "fizzle":
            add({ type: "puff", x: ev.x, y: ev.y, color: ev.owner === "hero" ? CA.Ink.accent(ev.accent) : CA.Ink.tone(0.2), life: 0.35, seed: id });
            break;
          case "kill": splash(ev.x, ev.y, ev.dir, CA.Ink.PALETTE.ink, 16, id + 1); break;
          case "hurt":
            splash(ev.x, ev.y, ev.dir, CA.Ink.accent("red"), 9, id);
            add({ type: "number", x: ev.x, y: ev.y - 60, text: String(ev.dmg), color: CA.Ink.accent("red"), life: 0.9 });
            shake = 0.25;
            break;
          case "warded":
            add({ type: "puff", x: ev.x, y: ev.y - 24, color: CA.Ink.accent(ev.accent), life: 0.4, seed: id });
            add({ type: "number", x: ev.x, y: ev.y - 70, text: "warded", color: CA.Ink.accent(ev.accent), life: 0.6, small: true });
            break;
          case "body":
            add({ type: "number", x: ev.x, y: ev.y - 110, text: "Body tempered: " + ev.text,
              color: CA.Ink.tone(0.1), life: 2.6, small: true });
            break;
          case "cleared":
            add({ type: "number", x: b.hero.x, y: b.hero.y - 90, text: "The way opens", color: CA.Ink.tone(0.2), life: 1.6, small: true });
            break;
          case "chest":
            add({ type: "puff", x: ev.x, y: ev.y - 12, color: CA.Ink.accent("gold"), life: 0.6, seed: id });
            break;
          case "gear":
            add({ type: "number", x: ev.x, y: ev.y - 96, text: "Found: " + CA.Data.gear.items[ev.id].name,
              color: CA.Ink.accent("gold"), life: 2.4, small: true });
            break;
          case "scroll":
            add({ type: "number", x: ev.x, y: ev.y - 96, text: "Scroll: " + CA.Data.techniques[ev.id].name,
              color: CA.Ink.accent("gold"), life: 2.2, small: true });
            break;
          case "evade": add({ type: "number", x: ev.x, y: ev.y - 66, text: "evaded", color: CA.Ink.tone(0.3), life: 0.6, small: true }); break;
          case "loot": {
            const rare = CA.Data.items[ev.item].rare;
            add({ type: "number", x: ev.x, y: ev.y - 80, text: "+" + ev.n + " " + CA.Inventory.name(ev.item, ev.n),
              color: rare ? CA.Ink.accent("gold") : CA.Ink.tone(0.15), life: 1.4, small: true });
            break;
          }
          case "spawn": add({ type: "bloom", x: ev.x, y: ev.y, life: 0.55 }); break;
        }
      }
      b.events.length = 0;
    }

    function update(dt, b) {
      time += dt;
      shake = Math.max(0, shake - dt);
      if (banner) { banner.t += dt; if (banner.t > 1.1) banner = null; }
      // Dodge afterimages.
      const h = b.hero;
      if (h.state === "dodge" || h.state === "dash") {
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
      if (e.def.ai === "caster") {
        // A thin red line of intent toward where the dart will fly.
        const p = Math.min(1, e.stateTime / at.windup);
        ctx.save();
        ctx.globalAlpha = 0.15 + 0.35 * p;
        ctx.strokeStyle = CA.Ink.accent("red");
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + e.dir.x * 220, e.y + e.dir.y * 220);
        ctx.stroke();
        ctx.restore();
        return;
      }
      const p = Math.min(1, e.stateTime / at.windup);
      const L = at.lungeSpeed * at.lungeTime + 10;
      CA.Ink.stroke(ctx, [
        { x: e.x, y: e.y },
        { x: e.x + e.dir.x * L * 0.5, y: e.y + e.dir.y * L * 0.5 },
        { x: e.x + e.dir.x * L, y: e.y + e.dir.y * L },
      ], {
        width: Math.min(24, e.r * 1.4), color: CA.Ink.accent("red"), alpha: 0.1 + 0.3 * p,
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
      const look = e.def.look;
      let alpha = 1, tone = look.tone !== undefined ? look.tone : 0.05;
      if (e.state === "spawn") alpha = Math.min(1, e.stateTime / 0.5);
      if (e.dead) { alpha = Math.max(0, 1 - e.deathTime / 1.2); tone = tone + e.deathTime * 0.5; }
      if (e.flash > 0) tone = 0.75;
      if (look.type === "figure") {
        const armUp = e.state === "windup" ? Math.min(1, e.stateTime / e.def.attack.windup * 1.5) : 0;
        CA.Ink.figure(ctx, e.x, e.y, {
          facing: f, time: time + e.id, moving: e.state === "approach", size: look.size,
          tone, alpha, seed: "fig" + e.id, hat: look.hat, armUp,
        });
        if (armUp > 0 && !e.dead) {
          // Qi gathering in the raised hand: the danger sign.
          ctx.save();
          ctx.globalAlpha = 0.4 + 0.5 * armUp;
          CA.Ink.blot(ctx, e.x + f * 20 * look.size, e.y - 62 * look.size, 3 + armUp * 4, { color: CA.Ink.accent("red"), seed: "hand" });
          ctx.restore();
        }
      } else {
        const draw = look.type === "boar" ? CA.Ink.boar : CA.Ink.wolf;
        draw(ctx, e.x, e.y, {
          facing: f, time: time + e.id, pose: e.dead ? "stagger" : pose, poseT,
          size: look.size, tone, alpha, seed: look.type + e.id,
        });
      }
      if (!e.dead && e.hp < e.maxHp) {
        const w = 30, fr = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = CA.Ink.tone(0.7, 0.6);
        const top = e.y - (look.type === "figure" ? 70 : 48);
        ctx.fillRect(e.x - w / 2, top, w, 3);
        ctx.fillStyle = CA.Ink.tone(0.05, 0.9);
        ctx.fillRect(e.x - w / 2, top, w * fr, 3);
      }
    }

    function drawHero(ctx, b) {
      const h = b.hero;
      heroFacing = sign(h.facing.x, heroFacing);
      let alpha = 1, tone = 0;
      if (h.flash > 0) tone = 0.75;
      else if (h.invuln > 0 && h.state !== "dodge" && Math.floor(time * 16) % 2) alpha = 0.45;
      if (h.state === "dead") { alpha = Math.max(0.25, 1 - b.resultTime); tone = Math.min(0.6, b.resultTime * 0.5); }
      const armUp = h.state === "cast" ? 1 : 0;
      CA.Ink.figure(ctx, h.x, h.y, { facing: heroFacing, moving: h.moving, time, size: 0.72, tone, alpha, armUp });
      // Jade Ward: a ring of coloured ink around the hero while it holds.
      if (h.wardUntil > b.time && h.ward) {
        const left = h.wardUntil - b.time;
        const pts = [];
        for (let i = 0; i <= 20; i++) {
          const a = time * 2 + (i / 20) * Math.PI * 2 * 0.92;
          pts.push({ x: h.x + Math.cos(a) * 34, y: h.y - 28 + Math.sin(a) * 40 });
        }
        CA.Ink.stroke(ctx, pts, { width: 5, color: CA.Ink.accent(h.ward.accent), alpha: Math.min(1, left * 2) * 0.8,
          seed: "ward", taperStart: 0.1, taperEnd: 0.3, dry: 0.6, smooth: false });
      }
    }

    function drawProjectile(ctx, p) {
      const a = Math.atan2(p.vy, p.vx);
      // Soft shadow on the ground under it.
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = CA.Ink.PALETTE.ink;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + p.groundOffset, p.r, p.r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (p.owner === "hero") {
        // Severing Crescent: a curved blade of coloured ink.
        const pts = [];
        for (let i = 0; i <= 6; i++) {
          const ang = a - 1.3 + (i / 6) * 2.6;
          pts.push({ x: p.x + Math.cos(ang) * 18 - Math.cos(a) * 8, y: p.y + Math.sin(ang) * 18 - Math.sin(a) * 8 });
        }
        CA.Ink.stroke(ctx, pts, { width: 7, color: CA.Ink.accent(p.accent), seed: "crescent", taperStart: 0.3, taperEnd: 0.3, dry: 0.5 });
        CA.Ink.stroke(ctx, [{ x: p.x - Math.cos(a) * 40, y: p.y - Math.sin(a) * 40 }, { x: p.x - Math.cos(a) * 10, y: p.y - Math.sin(a) * 10 }],
          { width: 4, color: CA.Ink.accent(p.accent), alpha: 0.35, seed: "trail", taperStart: 0.9, taperEnd: 0.05, smooth: false });
      } else {
        // Qi dart: a dark drop with a red heart and a short trail.
        CA.Ink.stroke(ctx, [{ x: p.x - Math.cos(a) * 22, y: p.y - Math.sin(a) * 22 }, { x: p.x, y: p.y }],
          { width: p.r * 1.6, color: CA.Ink.tone(0.1), alpha: 0.5, seed: "dart", taperStart: 0.9, taperEnd: 0, smooth: false });
        CA.Ink.blot(ctx, p.x, p.y, p.r, { color: CA.Ink.tone(0.05), seed: "dart" });
        CA.Ink.blot(ctx, p.x, p.y, p.r * 0.45, { color: CA.Ink.accent("red"), seed: "dartc" });
      }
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
            size: e.small ? 16 : e.big ? 28 : 22, weight: 600, align: "center", color: e.color, alpha: 1 - k * k,
          });
        } else if (e.type === "burst") {
          // Ember Palm: a fan of coloured ink bursting forward, like ink in water.
          const a0 = Math.atan2(e.dir.y, e.dir.x);
          const rng = CA.Rng.create(e.seed);
          ctx.save();
          ctx.globalAlpha = 0.8 * (1 - k);
          for (let i = 0; i < 9; i++) {
            const a = a0 + rng.range(-0.8, 0.8);
            const r = e.range * (0.3 + rng.range(0.2, 0.8) * Math.min(1, k * 3));
            CA.Ink.blot(ctx, e.x + Math.cos(a) * r, e.y - 22 + Math.sin(a) * r * 0.8, rng.range(5, 13) * (1 + k), { color: e.color, seed: rng.int(1, 1e9) });
          }
          ctx.restore();
          const pts = [];
          for (let i = 0; i <= 8; i++) {
            const a = a0 - 0.9 + (i / 8) * 1.8;
            const r = e.range * Math.min(1, 0.4 + k * 2);
            pts.push({ x: e.x + Math.cos(a) * r, y: e.y - 22 + Math.sin(a) * r * 0.8 });
          }
          CA.Ink.stroke(ctx, pts, { width: 7, color: e.color, alpha: 0.9 * (1 - k), seed: e.seed, taperStart: 0.1, taperEnd: 0.5, dry: 0.6 });
        } else if (e.type === "nova") {
          // Overflowing Vessel: a ring of ink bursting outward on all sides.
          const r = e.range * Math.min(1, 0.25 + k * 2.2);
          const pts = [];
          for (let i = 0; i <= 24; i++) {
            const a = (i / 24) * Math.PI * 2;
            pts.push({ x: e.x + Math.cos(a) * r, y: e.y - 20 + Math.sin(a) * r * 0.75 });
          }
          CA.Ink.stroke(ctx, pts, { width: 10 * (1 - k) + 2, color: e.color, alpha: 0.85 * (1 - k), seed: e.seed, taperStart: 0.05, taperEnd: 0.05, dry: 0.5, smooth: false });
          const rng = CA.Rng.create(e.seed);
          ctx.save();
          ctx.globalAlpha = 0.6 * (1 - k);
          for (let i = 0; i < 14; i++) {
            const a = rng.range(0, Math.PI * 2), d = r * rng.range(0.6, 1.05);
            CA.Ink.blot(ctx, e.x + Math.cos(a) * d, e.y - 20 + Math.sin(a) * d * 0.75, rng.range(3, 8), { color: e.color, seed: rng.int(1, 1e9) });
          }
          ctx.restore();
        } else if (e.type === "puff") {
          ctx.save();
          ctx.globalAlpha = 0.5 * (1 - k);
          CA.Ink.blot(ctx, e.x, e.y, 6 + k * 14, { color: e.color, seed: e.seed });
          ctx.restore();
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
      const qy = y + 30;
      CA.Ink.stroke(ctx, [{ x, y: qy }, { x: x + w * 0.8, y: qy }],
        { width: 6, color: CA.Ink.tone(0.7), seed: "qibg", taperStart: 0.02, taperEnd: 0.1, smooth: false });
      const qf = h.qi / h.maxQi;
      if (qf > 0.01) {
        CA.Ink.stroke(ctx, [{ x, y: qy }, { x: x + w * 0.8 * qf, y: qy }],
          { width: 5, color: CA.Ink.tone(0.4), seed: "qi", taperStart: 0.02, taperEnd: 0.2, dry: 0.4, smooth: false });
      }
      CA.Text.body(ctx, "Qi " + Math.floor(h.qi), x + w * 0.8 + 8, qy + 5, { size: 16, alpha: 0.7 });

      // On a computer there are no buttons, so list the techniques and keys.
      if (!CA.Touch.enabled) {
        h.techniques.forEach((id, i) => {
          const t = CA.Data.techniques[id];
          const ty = L.H - 74 + i * 22;
          const cd = Math.max(0, h.techCd[i]);
          const ready = cd <= 0 && h.qi >= t.qiCost;
          CA.Text.body(ctx, (i === 0 ? "K" : "L") + "  " + t.name + "  (" + t.qiCost + " Qi)" + (cd > 0 ? "  " + cd.toFixed(1) + "s" : ""),
            18, ty, { size: 16, color: ready ? CA.Ink.accent(t.accent) : CA.Ink.tone(0.45), alpha: 0.9 });
        });
      }

      if (banner) {
        const k = banner.t / 1.1;
        CA.Text.title(ctx, banner.name, L.W / 2, y + 92 - k * 8, {
          size: Math.min(34, L.W / 12), align: "center", color: CA.Ink.accent(banner.accent), alpha: Math.min(1, (1 - k) * 2.5),
        });
      }

      if (!b.enc.room) {
        const waves = b.enc.waves.length;
        const wave = Math.max(1, b.waveIndex + 1);
        CA.Text.body(ctx, b.enc.name + "  ·  wave " + wave + " / " + waves, L.W - 18, y + 4, { size: 16, align: "right", alpha: 0.75 });
      }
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
      if (b.fallen) {
        const roman = ["I", "II", "III"][b.fallen.stacks - 1];
        CA.Text.body(ctx, "Nothing is lost. You wake with Shattered Breath " + roman + " (" + Math.round(b.fallen.minutes) + " min):",
          L.W / 2, L.H * 0.45 + 34, { size: 16, align: "center", color: CA.Ink.accent("red") });
        CA.Text.body(ctx, "weaker in fights, slower Qi, no breakthroughs. Meditating heals faster.",
          L.W / 2, L.H * 0.45 + 56, { size: 16, align: "center", alpha: 0.85 });
      }
      const got = Object.keys(b.loot);
      if (got.length || b.temper > 0) {
        const parts = got.map((id) => b.loot[id] + " " + CA.Inventory.name(id, b.loot[id]));
        if (b.temper > 0) parts.push("body +" + Math.round(b.temper));
        const text = "Gathered: " + parts.join(", ");
        CA.Text.body(ctx, text, L.W / 2, L.H * 0.45 - (b.scrolls.length || b.gear.length ? 88 : 62), { size: 18, align: "center", weight: 600 });
      }
      if (b.scrolls.length || b.gear.length) {
        const text = b.scrolls.map((id) => "Learned " + CA.Data.techniques[id].name)
          .concat(b.gear.map((id) => "Found " + CA.Data.gear.items[id].name)).join(", ");
        CA.Text.body(ctx, text, L.W / 2, L.H * 0.45 - 62, { size: 18, align: "center", weight: 600 });
      }
      if (b.resultTime > 0.8) {
        const hint = CA.Touch.enabled ? "Tap to " : "Press Enter to ";
        CA.Text.body(ctx, hint + "return to meditation", L.W / 2, L.H * 0.45 + (b.fallen ? 92 : 40), { size: 18, align: "center", alpha: 0.8 });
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
      if (L.drawUnder) L.drawUnder(ctx); // e.g. paths, chests, a shrine

      for (const e of b.enemies) if (!e.dead && e.state === "windup") drawTelegraph(ctx, e);
      drawEffectsUnder(ctx);

      // Draw back to front so nearer things overlap farther ones.
      const things = b.enemies.map((e) => ({ y: e.y, draw: () => drawEnemy(ctx, e) }));
      things.push({ y: b.hero.y, draw: () => drawHero(ctx, b) });
      things.sort((a, c) => a.y - c.y).forEach((t) => t.draw());
      for (const p of b.projectiles) drawProjectile(ctx, p);

      drawEffectsOver(ctx);
      ctx.restore();

      drawHud(ctx, b, L);
      if (b.result) drawResult(ctx, b, L);
    }

    return { consume, update, render };
  }

  // The arena background: paper, a ground wash with grass and stones, and
  // where the ground meets the sky, the mountains. Built once per resize.
  // opts: { ground, mountains } seeds, so each room of a region looks its own.
  function buildLayout(opts) {
    const o = Object.assign({ ground: "arena-ground", mountains: "arena-mountains" }, opts);
    const W = CA.Screen.W, H = CA.Screen.H;
    const horizon = Math.round(H * (CA.Screen.portrait ? 0.2 : 0.3));
    const ground = CA.Ink.makeLayer(0, 0, W, H, (ctx) => {
      CA.Ink.paper(ctx, W, H, "arena-paper");
      const rng = CA.Rng.create(o.ground);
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
      seed: o.mountains, count: 4,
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
