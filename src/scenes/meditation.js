// Meditation (build plan step 3): the idle heart of the game.
//
// The hero sits before the mountains. Qi flows in on its own (also during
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

  const getBackdrop = CA.Ink.cached(() => {
    const W = CA.Screen.W, H = CA.Screen.H, portrait = CA.Screen.portrait;
    const paper = CA.Ink.makeLayer(0, 0, W, H, (ctx) => CA.Ink.paper(ctx, W, H, "med-paper"));
    const mountains = CA.Ink.buildMountains({
      seed: "med-mountains", count: 5,
      top: portrait ? 0.16 : 0.22, bottom: portrait ? 0.62 : 0.78,
      peakBack: H * (portrait ? 0.2 : 0.3), peakFront: H * (portrait ? 0.14 : 0.2),
    });
    return { paper, mountains };
  });

  function layout() {
    const W = CA.Screen.W, H = CA.Screen.H, portrait = CA.Screen.portrait;
    const L = { W, H, portrait };
    if (portrait) {
      L.cx = W / 2; L.cy = H * 0.56; L.ringR = Math.min(W * 0.36, 160);
      const bw = Math.min(210, (W - 48) / 2);
      L.breakBtn = { x: W / 2 - bw / 2 - 8, y: H - 46, w: bw, h: 58 };
      L.ventureBtn = { x: W / 2 + bw / 2 + 8, y: H - 46, w: bw, h: 58 };
      L.titleY = 64;
    } else {
      L.cx = W * 0.4; L.cy = H * 0.55; L.ringR = Math.min(H * 0.24, 130);
      L.breakBtn = { x: W - 120, y: H * 0.5, w: 200, h: 58 };
      L.ventureBtn = { x: W - 120, y: H * 0.5 + 74, w: 200, h: 58 };
      L.titleY = 52;
    }
    return L;
  }

  function breathState() {
    const B = CA.Data.realms.breath;
    const cycle = Math.floor(time / B.period);
    const inCycle = time - cycle * B.period;
    const value = 0.5 - 0.5 * Math.cos((inCycle / B.period) * Math.PI * 2); // 0..1..0
    const fromPeak = Math.abs(inCycle - B.period / 2);
    return { cycle, value, inWindow: fromPeak <= B.window };
  }

  function say(text, color) {
    feedback = { text, color: color || CA.Ink.tone(0.3), t: 0 };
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
      const secs = B.bonusSeconds * (1 + B.streakBonus * (streak - 1));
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
        width: phase === "attempt" ? 12 + phaseT * 6 : 11,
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
    const tx = L.portrait ? L.W / 2 : L.cx;
    CA.Text.title(ctx, st.realmName, tx, L.titleY, { size: Math.min(44, L.W / 10), align: "center" });
    CA.Text.body(ctx, st.stageName + " stage  ·  realm " + st.realmNumber + " of " + CA.Data.realms.list.length,
      tx, L.titleY + 30, { size: 18, align: "center", alpha: 0.8 });

    const iy = L.cy + L.ringR + 36;
    CA.Text.body(ctx, "Qi " + CA.Format.num(Math.floor(st.qi)) + " / " + CA.Format.num(st.cap) +
      (st.full ? "" : "    +" + CA.Format.num(st.rate) + " per second"),
      L.cx, iy, { size: 20, align: "center", weight: 500, panel: true });
    if (st.backlash > 0) {
      CA.Text.body(ctx, "Backlash: your breath is unsteady (" + Math.ceil(st.backlash) + "s)", L.cx, iy + 26,
        { size: 16, align: "center", color: CA.Ink.accent("red") });
    } else if (!st.full) {
      const how = CA.Touch.enabled ? "Tap" : "Press Space";
      CA.Text.body(ctx, how + " at the top of each breath to gather more", L.cx, iy + 26, { size: 16, align: "center", alpha: 0.6 });
    }
    if (feedback) {
      CA.Text.body(ctx, feedback.text, L.cx, L.cy - L.ringR - 18 - feedback.t * 10,
        { size: 18, align: "center", color: feedback.color, alpha: Math.max(0, 1 - feedback.t / 1.4), weight: 600 });
    }
  }

  function buttons(L, st) {
    const keys = !CA.Touch.enabled;
    let sub;
    if (!st.hasNext) sub = "the peak of the known world";
    else if (st.backlash > 0) sub = "wait " + Math.ceil(st.backlash) + "s";
    else if (!st.full) sub = "fill the circle first";
    else sub = Math.round(st.chance * 100) + "% chance" + (keys ? "  ·  B" : "");
    const brk = Object.assign({}, L.breakBtn, {
      label: "Break Through", sub, accent: "gold", disabled: !st.canAttempt || phase !== "idle",
    });
    const ven = Object.assign({}, L.ventureBtn, {
      label: "Venture Out", sub: "Ash Valley" + (keys ? "  ·  E" : ""), disabled: phase !== "idle",
    });
    return { brk, ven };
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
    },

    exit() {
      CA.Touch.setJoystick(true);
    },

    update(dt) {
      time += dt;
      phaseT += dt;
      const L = layout();
      const st = CA.Cultivation.status(CA.state.hero, Date.now());
      const { brk, ven } = buttons(L, st);

      if (feedback) { feedback.t += dt; if (feedback.t > 1.4) feedback = null; }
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
          CA.Scenes.switchTo("combat");
        } else if ((CA.Input.pressed("tap") && !CA.UI.onAny([brk, ven])) || CA.Input.pressed("dodge")) {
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
      CA.Ink.drawLayer(ctx, bd.paper);
      CA.Ink.drawMountains(ctx, bd.mountains, Math.sin(time * 0.05) * 30);

      // During an attempt the world dims, as if holding its breath.
      if (phase === "attempt") {
        ctx.fillStyle = CA.Ink.tone(0.2, Math.min(0.18, phaseT * 0.1));
        ctx.fillRect(0, 0, L.W, L.H);
      }

      drawRing(ctx, L, st);
      drawMotes(ctx, L);
      // A flat stone to sit on.
      CA.Ink.blot(ctx, L.cx, L.cy + L.ringR * 0.5, 34, { color: CA.Ink.tone(0.55), alpha: 0.5, seed: "stone", rough: 0.2 });
      CA.Ink.seated(ctx, L.cx, L.cy + L.ringR * 0.5, { size: L.portrait ? 1.15 : 1, breath: breathState().value });
      drawBlooms(ctx);

      drawInfo(ctx, L, st);
      const { brk, ven } = buttons(L, st);
      CA.UI.button(ctx, brk);
      CA.UI.button(ctx, ven);
      if (phase === "result") drawResult(ctx, L);

      CA.Debug.line("realm " + hero.realm + " stage " + hero.stage + " qi " + hero.qi.toFixed(1) + " fails " + hero.fails);
    },
  };
})());
