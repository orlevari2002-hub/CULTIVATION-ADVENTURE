// Meditation (build plan step 3): the idle heart of the game.
//
// The hero sits on a cliff ledge above the clouds. Qi flows in on its own (also during
// fights). An ink ring (an ensō) fills as the stage fills; when it is full,
// the player may try to break through. Tapping at the top of each breath
// ("focused breathing") gives extra Qi.
CA.Scenes.register("meditation", (function () {
  let time = 0;
  let phase = "idle";          // "idle" | "attempt" | "result"
  let phaseT = 0;
  let result = null;
  let streak = 0;
  let lastScoredCycle = -1;
  let feedback = null;         // { text, color, t }
  const motes = [];
  const blooms = [];
  let rng = null;
  let moteTimer = 0;
  let notice = null;           // { text, color, t, life } under the title
  let welcomed = false;

  // Layout: everything is placed from the screen size so nothing overlaps,
  // whatever the shape of the window. Narrow screens stack (title, ring,
  // Qi text, buttons); wide ones put the buttons in a column on the right.
  function layout() {
    const W = CA.Screen.W, H = CA.Screen.H;
    const L = { W, H, stacked: W < 700 };
    // title + subtitle + room for breath feedback (+ a top bar when stacked)
    const top = L.stacked ? 150 : 124;
    let areaW;
    if (L.stacked) {
      const bw = Math.min(210, (W - 40) / 2);
      const by = H - 16 - 29;
      L.breakBtn = { x: W / 2 - bw / 2 - 6, y: by, w: bw, h: 58 };
      L.ventureBtn = { x: W / 2 + bw / 2 + 6, y: by, w: bw, h: 58 };
      const iy = by - 29 - 8 - 25;
      L.coreBtn = { x: L.breakBtn.x, y: iy, w: bw, h: 50 };
      L.stoneBtn = { x: L.ventureBtn.x, y: iy, w: bw, h: 50 };
      L.infoY = iy - 25 - 44;
      L.cx = W / 2;
      // Top bar: Techniques · Body · Gear.
      const tw = Math.min(130, (W - 40) / 3);
      L.techBtn = { x: W / 2 - tw - 6, y: 26, w: tw, h: 38, small: true };
      L.bodyBtn = { x: W / 2, y: 26, w: tw, h: 38, small: true };
      L.gearBtn = { x: W / 2 + tw + 6, y: 26, w: tw, h: 38, small: true };
      areaW = W;
    } else {
      const colX = W - 130;
      L.gearBtn = { x: W - 16 - 52, y: 30, w: 104, h: 40, small: true };
      L.bodyBtn = { x: W - 16 - 52 - 110, y: 30, w: 104, h: 40, small: true };
      L.techBtn = { x: W - 16 - 52 - 220, y: 30, w: 104, h: 40, small: true };
      L.coreBtn = { x: colX, y: H / 2 - 105, w: 210, h: 50 };
      L.stoneBtn = { x: colX, y: H / 2 - 45, w: 210, h: 50 };
      L.breakBtn = { x: colX, y: H / 2 + 25, w: 210, h: 58 };
      L.ventureBtn = { x: colX, y: H / 2 + 95, w: 210, h: 58 };
      L.infoY = H - 52;
      L.cx = (W - 260) / 2 + 10;
      areaW = W - 260;
    }
    const areaBottom = L.infoY - 30;
    L.ringR = Math.max(50, Math.min((areaBottom - top) / 2, areaW * 0.42, 200));
    // On tall screens sit a little above the middle, leaving room below for
    // the cliff falling away into the clouds.
    L.cy = top + Math.min((areaBottom - top) / 2, L.ringR + (areaBottom - top - 2 * L.ringR) * 0.3);
    L.seatY = L.cy + L.ringR * 0.5;
    L.titleX = L.cx;
    L.titleY = L.stacked ? 86 : 58;
    return L;
  }

  // The meditation backdrop: a cliff ledge above a sea of clouds, under a
  // pale moon, with a wind-bent pine. (Combat happens down in the valleys.)
  const getBackdrop = CA.Ink.cached(() => {
    const L = layout();
    const W = L.W, H = L.H;
    const sky = CA.Ink.makeLayer(0, 0, W, H, (ctx) => {
      CA.Ink.paper(ctx, W, H, "med-paper");
      // Dusk: the sky is a little darker high up.
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.7);
      g.addColorStop(0, CA.Ink.tone(0.55, 0.22));
      g.addColorStop(1, CA.Ink.tone(0.55, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      CA.Ink.moon(ctx, L.cx, L.cy - L.ringR * 0.05, L.ringR * 0.8);
    });
    // Far peaks poking out of the clouds, below eye level.
    const peaks = CA.Ink.buildMountains({
      seed: "med-peaks", count: 3,
      top: (L.seatY - L.ringR * 0.35) / H, bottom: Math.min(0.97, (L.seatY + L.ringR * 0.5) / H),
      peakBack: L.ringR * 0.55, peakFront: L.ringR * 0.45,
    });
    const front = CA.Ink.makeLayer(0, 0, W, H, (ctx) => {
      CA.Ink.cloudBand(ctx, -50, W + 50, L.seatY - L.ringR * 0.25, 26, "cloud1", 0.75);
      CA.Ink.cloudBand(ctx, -50, W + 50, L.seatY + L.ringR * 0.25, 34, "cloud2", 0.9);
      if (H - L.seatY > L.ringR * 1.6) CA.Ink.cloudBand(ctx, -50, W + 50, L.seatY + L.ringR * 1.1, 40, "cloud3", 0.85);
      // Birds far off in the evening sky.
      CA.Ink.birds(ctx, L.cx + L.ringR * 1.1, Math.max(175, L.cy - L.ringR * 1.1), 3, "birds");
      // The ledge: rises from the left edge to the hero's seat, drops away,
      // then the cliff face slants back down to the lower left.
      const sx = L.cx, sy = L.seatY, depth = H - sy;
      const outline = [
        { x: -10, y: sy + L.ringR * 0.25 },
        { x: sx - L.ringR * 0.9, y: sy + 14 },
        { x: sx - 60, y: sy + 2 },
        { x: sx + 40, y: sy },
        { x: sx + 70, y: sy + 10 },
        { x: sx + 90, y: sy + Math.min(60, depth * 0.3) },
        { x: sx + 70, y: sy + depth * 0.5 },
        { x: sx - 10, y: sy + depth * 0.8 },
        { x: sx - 90, y: H + 10 },
      ];
      CA.Ink.cliff(ctx, outline, H + 10, "ledge");
      // The pine grows from the cliff on the left and leans out over the void.
      const px = Math.max(30, sx - L.ringR * 1.05);
      CA.Ink.pine(ctx, px, sy + 12, Math.min(L.ringR * 1.7, H * 0.5), 0.55, "pine");
    });
    // On tall screens a second, nearer range shows far below the ledge.
    const low = H - L.seatY > L.ringR * 1.6 ? CA.Ink.buildMountains({
      seed: "med-low", count: 2,
      top: (L.seatY + L.ringR * 0.9) / H, bottom: 0.99,
      peakBack: L.ringR * 0.6, peakFront: L.ringR * 0.5,
    }) : [];
    return { sky, peaks, low, front };
  });

  function breathState() {
    const B = CA.Data.realms.breath;
    const cycle = Math.floor(time / B.period);
    const inCycle = time - cycle * B.period;
    const value = 0.5 - 0.5 * Math.cos((inCycle / B.period) * Math.PI * 2); // 0..1..0
    const fromPeak = Math.abs(inCycle - B.period / 2);
    return { cycle, value, inWindow: fromPeak <= B.window };
  }

  function say(text, color, life) {
    feedback = { text, color: color || CA.Ink.tone(0.3), t: 0, life: life || 1.4 };
  }

  function burstMotes(L, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, Math.PI * 2), r = L.ringR * rng.range(1.0, 1.5);
      motes.push({ a, r, life: rng.range(0.6, 1.0) / speed, t: 0, size: rng.range(1.5, 3.2) });
    }
  }

  function breathe(L) {
    const hero = CA.state.hero;
    const st = CA.Cultivation.status(hero, Date.now());
    if (st.full) { say(st.hasNext ? "Your Qi is full. Break through." : "Nothing more to gather here."); return; }
    const b = breathState();
    if (b.inWindow && b.cycle !== lastScoredCycle) {
      const B = CA.Data.realms.breath;
      streak = Math.min(B.maxStreak, streak + 1);
      lastScoredCycle = b.cycle;
      const secs = B.bonusSeconds * (1 + B.streakBonus * (streak - 1)) * CA.Techniques.effect("breath");
      const gained = CA.Cultivation.addSeconds(hero, secs, Date.now());
      burstMotes(L, 8 + streak * 3, 2.5);
      say((streak > 1 ? "Steady breath ×" + streak : "Steady breath") + "   +" + CA.Format.num(gained) + " Qi", CA.Ink.tone(0.15));
    } else {
      streak = 0;
      say("Too soon. Wait for the top of the breath.");
    }
  }

  function finishAttempt() {
    const hero = CA.state.hero;
    result = CA.Cultivation.attempt(hero, rng, Date.now());
    phase = "result"; phaseT = 0;
    CA.Save.request();
    const L = layout();
    if (result.ok) {
      blooms.push({ x: L.cx, y: L.cy, color: CA.Ink.accent("gold"), t: 0, life: 1.6, seed: rng.int(1, 1e9), big: result.major });
      burstMotes(L, 30, 3);
    } else {
      blooms.push({ x: L.cx, y: L.cy, color: CA.Ink.accent("red"), t: 0, life: 1.2, seed: rng.int(1, 1e9), big: false });
    }
    streak = 0;
  }

  // ------------------------------------------------------------ drawing

  function drawRing(ctx, L, st) {
    const R = L.ringR;
    // Faint full circle: the shape the Qi must fill.
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = CA.Ink.tone(0.7);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(L.cx, L.cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // The breath: a soft wash that swells and shrinks.
    const b = breathState();
    const br = R * (0.5 + 0.32 * b.value);
    const g = ctx.createRadialGradient(L.cx, L.cy, br * 0.2, L.cx, L.cy, br);
    g.addColorStop(0, CA.Ink.tone(0.5, 0.0));
    g.addColorStop(1, CA.Ink.tone(0.5, 0.06 + 0.08 * b.value));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(L.cx, L.cy, br, 0, Math.PI * 2); ctx.fill();
    if (b.inWindow && !st.full && phase === "idle") {
      // The moment to tap: a thin ring at the top of the breath.
      ctx.save();
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = CA.Ink.tone(0.15);
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(L.cx, L.cy, br, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // The ensō: an ink stroke that grows around the circle as Qi fills.
    let fill = st.fill;
    let spin = 0;
    if (phase === "attempt") spin = phaseT * phaseT * 2.5;
    if (fill > 0.01) {
      const pts = [];
      const sweep = Math.PI * 2 * 0.94 * fill;
      const n = Math.max(3, Math.round(40 * fill));
      for (let i = 0; i <= n; i++) {
        const a = -Math.PI / 2 + 0.15 + spin + (i / n) * sweep;
        pts.push({ x: L.cx + Math.cos(a) * R, y: L.cy + Math.sin(a) * R });
      }
      const gold = st.full && st.hasNext;
      CA.Ink.stroke(ctx, pts, {
        // Thinner while short, so the first sliver reads as a brush line.
        width: (phase === "attempt" ? 12 + phaseT * 6 : 11) * Math.min(1, 0.45 + fill * 2.5),
        color: gold ? CA.Ink.accent("gold") : CA.Ink.PALETTE.ink,
        seed: "enso", taperStart: 0.04, taperEnd: 0.25, pressure: 0.3, dry: 0.5, smooth: false,
      });
    }
  }

  function drawMotes(ctx, L, dt) {
    ctx.save();
    for (const m of motes) {
      const k = m.t / m.life;
      const r = m.r * (1 - k * 0.92);
      ctx.globalAlpha = Math.sin(Math.PI * k) * 0.6;
      ctx.fillStyle = CA.Ink.tone(0.3);
      ctx.beginPath();
      ctx.arc(L.cx + Math.cos(m.a + k * 0.6) * r, L.cy + Math.sin(m.a + k * 0.6) * r, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBlooms(ctx) {
    for (const bl of blooms) {
      const k = bl.t / bl.life;
      const r = CA.Rng.create(bl.seed);
      ctx.save();
      ctx.globalAlpha = 0.7 * (1 - k);
      // A spray of fine drops flung outward, like flicked ink.
      const n = bl.big ? 46 : 26;
      for (let i = 0; i < n; i++) {
        const a = r.range(0, Math.PI * 2), d = r.range(30, bl.big ? 220 : 140) * Math.min(1, k * 3);
        CA.Ink.blot(ctx, bl.x + Math.cos(a) * d, bl.y + Math.sin(a) * d, r.range(1.2, 4.5), { color: bl.color, seed: r.int(1, 1e9) });
      }
      ctx.restore();
    }
  }

  function drawInfo(ctx, L, st) {
    const tx = L.titleX;
    CA.Text.title(ctx, st.realmName, tx, L.titleY, { size: Math.min(44, L.W / 10), align: "center" });
    CA.Text.body(ctx, st.stageName + " stage  ·  realm " + st.realmNumber + " of " + CA.Data.realms.list.length,
      tx, L.titleY + 30, { size: 18, align: "center", alpha: 0.8 });

    const iy = L.infoY;
    CA.Text.body(ctx, "Qi " + CA.Format.num(Math.floor(st.qi)) + " / " + CA.Format.num(st.cap) +
      (st.full ? "" : "    +" + CA.Format.num(st.rate) + " per second"),
      L.cx, iy, { size: 20, align: "center", weight: 500, panel: true });
    if (st.injury) {
      const roman = ["I", "II", "III"][st.injury.stacks - 1] || st.injury.stacks;
      CA.Text.body(ctx, "Shattered Breath " + roman + ": healing, " + CA.Format.duration(st.injury.left) + " left",
        L.cx, iy + 24, { size: 16, align: "center", color: CA.Ink.accent("red"), panel: true });
    } else if (st.backlash > 0) {
      CA.Text.body(ctx, "Backlash: your breath is unsteady (" + Math.ceil(st.backlash) + "s)", L.cx, iy + 24,
        { size: 16, align: "center", color: CA.Ink.accent("red"), panel: true });
    } else if (!st.full) {
      const how = CA.Touch.enabled ? "Tap" : "Press Space";
      CA.Text.body(ctx, how + " at the top of each breath", L.cx, iy + 24, { size: 16, align: "center", alpha: 0.8, panel: true });
    }
    if (notice) {
      CA.Text.body(ctx, notice.text, tx, L.titleY + 56, {
        size: 16, align: "center", alpha: Math.min(1, (notice.life - notice.t) / 1.5), panel: true,
        color: notice.color,
      });
    } else if (st.meridians && st.meridians.desc) {
      // The hero's burden, always in view (CLAUDE.md §3).
      CA.Text.body(ctx, st.meridians.name + ": " + st.meridians.desc, tx, L.titleY + 54,
        { size: 16, align: "center", alpha: 0.6 });
    }
    if (feedback) {
      CA.Text.body(ctx, feedback.text, L.cx, L.cy - L.ringR - 18 - feedback.t * 10,
        { size: 18, align: "center", color: feedback.color, alpha: Math.max(0, 1 - feedback.t / feedback.life), weight: 600 });
    }
  }

  function buttons(L, st) {
    const keys = !CA.Touch.enabled;
    let sub;
    if (!st.hasNext) sub = "the peak of the known world";
    else if (st.injury) sub = "injured: " + CA.Format.duration(st.injury.left);
    else if (st.backlash > 0) sub = "wait " + Math.ceil(st.backlash) + "s";
    else if (!st.full) sub = "fill the circle first";
    else sub = Math.round(st.chance * 100) + "% chance" + (keys ? "  ·  B" : "");
    const brk = Object.assign({}, L.breakBtn, {
      label: "Break Through", sub, accent: "gold", disabled: !st.canAttempt || phase !== "idle",
    });
    const ven = Object.assign({}, L.ventureBtn, {
      label: "Venture Out", sub: "choose a region" + (keys ? "  ·  E" : ""), disabled: phase !== "idle",
    });

    // Things brought back from adventure.
    const hero = CA.state.hero, now = Date.now();
    const cores = CA.Inventory.count("beast_core");
    const coreUse = CA.Data.items.beast_core.use;
    let coreSub;
    if (!CA.Inventory.coreWouldHelp(hero)) coreSub = "chance is at its highest";
    else if (cores === 0) coreSub = "dropped by beasts";
    else if (st.prepBonus > 0) coreSub = "now +" + Math.round(st.prepBonus * 100) + "%, use for +" + Math.round(coreUse.breakthroughBonus * 100) + "%";
    else coreSub = "+" + Math.round(coreUse.breakthroughBonus * 100) + "% next breakthrough";
    const core = Object.assign({}, L.coreBtn, {
      label: "Beast Core ×" + cores, sub: coreSub + (keys ? "  ·  1" : ""),
      disabled: !CA.Inventory.canUseCore(hero) || phase !== "idle",
    });
    const stones = CA.Inventory.count("spirit_stone");
    const stone = Object.assign({}, L.stoneBtn, {
      label: "Spirit Stone ×" + stones, accent: "gold",
      sub: (stones === 0 ? "rare, from cultivators" : st.full ? "the circle is full" :
        "+" + CA.Data.items.spirit_stone.use.qiMinutes + " min of Qi") + (keys ? "  ·  2" : ""),
      disabled: !CA.Inventory.canUseStone(hero, now) || phase !== "idle",
    });
    const tech = Object.assign({}, L.techBtn, { label: "Techniques", disabled: phase !== "idle" });
    const gear = Object.assign({}, L.gearBtn, { label: "Gear", disabled: phase !== "idle" });
    const body = Object.assign({}, L.bodyBtn, { label: "Body", disabled: phase !== "idle" });
    return { brk, ven, core, stone, tech, gear, body };
  }

  function drawResult(ctx, L) {
    const k = Math.min(1, phaseT / 0.5);
    ctx.save();
    ctx.globalAlpha = k;
    const tx = L.cx, ty = L.cy - 10;
    ctx.fillStyle = CA.Ink.tone(0.95, 0.6);
    ctx.fillRect(0, ty - 56, L.W, 100);
    if (result.ok) {
      const title = result.major ? result.realmName : result.stageName + " Stage";
      CA.Text.title(ctx, title, tx, ty, { size: Math.min(46, L.W / 9), align: "center", color: CA.Ink.accent("gold") });
      CA.Text.body(ctx, result.major ? "You have entered a new realm." : result.realmName + " grows stronger.",
        tx, ty + 30, { size: 18, align: "center" });
      if (result.major) CA.Ink.seal(ctx, tx + Math.min(180, L.W * 0.36), ty - 26, 40, "破", { seed: "bt-seal" });
    } else {
      CA.Text.title(ctx, "Backlash", tx, ty, { size: Math.min(46, L.W / 9), align: "center", color: CA.Ink.accent("red") });
      CA.Text.body(ctx, "The Qi turns on you. Lost " + CA.Format.num(result.lost) + " Qi; breath unsteady for " + result.backlash + "s.",
        tx, ty + 30, { size: 16, align: "center" });
    }
    ctx.restore();
  }

  return {
    enter() {
      CA.Touch.setButtons([]);
      CA.Touch.setJoystick(false);
      rng = rng || CA.Rng.create("breakthrough:" + Date.now());
      phase = "idle"; phaseT = 0;
      // First time in after loading: say what happened while away.
      if (!welcomed) {
        welcomed = true;
        if (CA.Save.status === "none") {
          notice = { text: "Progress can't be saved here", color: CA.Ink.accent("red"), t: 0, life: 8 };
        } else if (CA.Save.away >= 60) {
          notice = { text: "While you were away (" + CA.Format.duration(CA.Save.away) + "), your Qi kept flowing", t: 0, life: 7 };
        }
      }
    },

    exit() {
      CA.Touch.setJoystick(true);
    },

    update(dt) {
      time += dt;
      phaseT += dt;
      const L = layout();
      const st = CA.Cultivation.status(CA.state.hero, Date.now());
      const { brk, ven, core, stone, tech, gear, body } = buttons(L, st);

      if (feedback) { feedback.t += dt; if (feedback.t > feedback.life) feedback = null; }
      if (notice) { notice.t += dt; if (notice.t > notice.life) notice = null; }
      // Sitting in meditation mends the body faster.
      CA.Injury.heal(CA.state.hero, dt, Date.now());
      for (const m of motes) m.t += dt;
      for (let i = motes.length - 1; i >= 0; i--) if (motes[i].t >= motes[i].life) motes.splice(i, 1);
      for (const bl of blooms) bl.t += dt;
      for (let i = blooms.length - 1; i >= 0; i--) if (blooms[i].t >= blooms[i].life) blooms.splice(i, 1);

      // Qi drifting in: more motes the faster it flows.
      moteTimer -= dt;
      if (!st.full && moteTimer <= 0) { burstMotes(L, 1, 0.45); moteTimer = 0.25; }

      if (phase === "idle") {
        const keyBreak = CA.Input.pressed("breakthrough") || CA.Input.pressed("confirm");
        if (CA.UI.pressed(brk) || (keyBreak && st.canAttempt)) {
          phase = "attempt"; phaseT = 0;
        } else if (CA.UI.pressed(ven) || CA.Input.pressed("venture")) {
          CA.Scenes.switchTo("map");
        } else if (CA.UI.pressed(tech) || CA.Input.pressed("techniques")) {
          CA.Scenes.switchTo("techniques");
        } else if (CA.UI.pressed(gear) || CA.Input.pressed("gear")) {
          CA.Scenes.switchTo("gear");
        } else if (CA.UI.pressed(body) || CA.Input.pressed("body")) {
          CA.Scenes.switchTo("body");
        } else if ((CA.UI.pressed(core) || CA.Input.pressed("item1")) && CA.Inventory.useCore(CA.state.hero)) {
          say("The core's wild Qi steadies you: +" + Math.round(CA.state.hero.prepBonus * 100) + "% next breakthrough", CA.Ink.tone(0.15), 2.4);
          burstMotes(L, 10, 2);
          CA.Save.request();
        } else if (CA.UI.pressed(stone) || CA.Input.pressed("item2")) {
          const got = CA.Inventory.useStone(CA.state.hero, Date.now());
          if (got > 0) {
            say("The stone dissolves into you: +" + CA.Format.num(got) + " Qi", CA.Ink.accent("gold"), 2.4);
            burstMotes(L, 24, 2.5);
            CA.Save.request();
          }
        } else if ((CA.Input.pressed("tap") && !CA.UI.onAny([brk, ven, core, stone, tech, gear, body])) || CA.Input.pressed("dodge")) {
          breathe(L);
        }
      } else if (phase === "attempt") {
        if (Math.random() < 0.5) burstMotes(L, 1, 2.2);
        if (phaseT >= 2.2) finishAttempt();
      } else if (phase === "result") {
        const skip = phaseT > 0.8 && (CA.Input.pressed("tap") || CA.Input.pressed("confirm") || CA.Input.pressed("dodge"));
        if (phaseT > 3.5 || skip) { phase = "idle"; phaseT = 0; }
      }
    },

    render(ctx) {
      const L = layout();
      const bd = getBackdrop();
      const hero = CA.state.hero;
      const st = CA.Cultivation.status(hero, Date.now());
      CA.Ink.drawLayer(ctx, bd.sky);
      CA.Ink.drawMountains(ctx, bd.peaks, Math.sin(time * 0.05) * 20);
      CA.Ink.drawMountains(ctx, bd.low, Math.sin(time * 0.05) * 30);
      CA.Ink.drawLayer(ctx, bd.front);

      // During an attempt the world dims, as if holding its breath.
      if (phase === "attempt") {
        ctx.fillStyle = CA.Ink.tone(0.2, Math.min(0.18, phaseT * 0.1));
        ctx.fillRect(0, 0, L.W, L.H);
      }

      drawRing(ctx, L, st);
      drawMotes(ctx, L);
      CA.Ink.seated(ctx, L.cx, L.seatY, { size: Math.max(0.8, Math.min(1.2, L.ringR / 130)), breath: breathState().value });
      drawBlooms(ctx);

      drawInfo(ctx, L, st);
      const { brk, ven, core, stone, tech, gear, body } = buttons(L, st);
      CA.UI.button(ctx, tech);
      CA.UI.button(ctx, gear);
      CA.UI.button(ctx, body);
      CA.UI.button(ctx, brk);
      CA.UI.button(ctx, ven);
      CA.UI.button(ctx, core);
      CA.UI.button(ctx, stone);
      if (phase === "result") drawResult(ctx, L);

      CA.Debug.line("realm " + hero.realm + " stage " + hero.stage + " qi " + hero.qi.toFixed(1) + " fails " + hero.fails);
    },
  };
})());
