// Body screen (build plan step 8): the body cultivation path.
// Shows the body realm and stage, the tempering bar and what the body gives,
// and lets the player refine Beast Blood or break the body into a new realm.
CA.Scenes.register("body", (function () {
  let time = 0;
  let flash = null;   // { text, color, t }
  let glow = 0;       // a pulse after refining or breaking through

  const getPaper = CA.Ink.cached(() =>
    CA.Ink.makeLayer(0, 0, CA.Screen.W, CA.Screen.H, (ctx) => {
      CA.Ink.paper(ctx, CA.Screen.W, CA.Screen.H, "body-paper");
      // A dark wash at the bottom: the training ground.
      const g = ctx.createLinearGradient(0, CA.Screen.H * 0.45, 0, CA.Screen.H);
      g.addColorStop(0, CA.Ink.tone(0.5, 0));
      g.addColorStop(1, CA.Ink.tone(0.5, 0.22));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CA.Screen.W, CA.Screen.H);
    }));

  function layout() {
    const W = CA.Screen.W, H = CA.Screen.H;
    const L = { W, H };
    L.back = { x: W / 2, y: H - 36, w: 200, h: 50 };
    const btnY = L.back.y - 25 - 10 - 26;
    const bw = Math.min(220, (W - 40) / 2);
    L.refine = { x: W / 2 - bw / 2 - 6, y: btnY, w: bw, h: 52 };
    L.ascend = { x: W / 2 + bw / 2 + 6, y: btnY, w: bw, h: 52 };
    L.sourcesY = btnY - 26 - 16;
    L.effectsY = L.sourcesY - 22;
    L.textY = L.effectsY - 24;
    L.barY = L.textY - 24;
    L.barW = Math.min(380, W - 60);
    L.figBase = L.barY - 22;
    L.figSize = Math.max(0.8, Math.min(1.8, (L.figBase - 110) / 80));
    return L;
  }

  function pct(mult) { return Math.round((mult - 1) * 100); }

  return {
    enter() {
      CA.Touch.setButtons([]);
      CA.Touch.setJoystick(false);
    },
    exit() {
      CA.Touch.setJoystick(true);
    },

    update(dt) {
      time += dt;
      glow = Math.max(0, glow - dt);
      if (flash) { flash.t += dt; if (flash.t > 2) flash = null; }
      const L = layout();
      const bs = CA.Body.status();
      if (CA.UI.pressed(Object.assign({}, L.back, { label: "" })) || CA.Input.pressed("back") || CA.Input.pressed("body")) {
        CA.Save.request();
        CA.Scenes.switchTo("meditation");
        return;
      }
      if (CA.UI.pressed(Object.assign({}, L.refine, { disabled: !bs.canRefine })) || (CA.Input.pressed("item1") && bs.canRefine)) {
        const stages = CA.Body.refine();
        const after = CA.Body.status();
        flash = stages > 0
          ? { text: "Your body reaches " + after.realmName + " · " + after.stageName, color: CA.Ink.tone(0.05), t: 0 }
          : { text: "The blood burns through you: +" + CA.Data.body.bloodPoints + " tempering", color: CA.Ink.tone(0.15), t: 0 };
        glow = 0.6;
        CA.Save.request();
      }
      if (CA.UI.pressed(Object.assign({}, L.ascend, { disabled: !bs.canAscend })) || (CA.Input.pressed("item2") && bs.canAscend)) {
        if (CA.Body.ascend()) {
          flash = { text: "The body breaks and reforms: " + CA.Body.status().realmName, color: CA.Ink.accent("gold"), t: 0 };
          glow = 1.5;
          CA.Save.request();
        }
      }
    },

    render(ctx) {
      const L = layout();
      const bs = CA.Body.status();
      CA.Ink.drawLayer(ctx, getPaper());

      CA.Text.title(ctx, bs.realmName, L.W / 2, 62, { size: Math.min(44, L.W / 10), align: "center" });
      CA.Text.body(ctx, bs.stageName + " stage  ·  body realm " + bs.realmNumber + " of " + CA.Data.body.list.length,
        L.W / 2, 92, { size: 18, align: "center", alpha: 0.8 });

      // The hero standing firm; ink strokes around him thicken as he tempers.
      const cx = L.W / 2, fy = L.figBase;
      const rings = 3 + Math.round(bs.fill * 5);
      for (let i = 0; i < rings; i++) {
        const a = (i / rings) * Math.PI * 2 + time * 0.3;
        const r = 50 * L.figSize + Math.sin(time * 2 + i) * 4;
        CA.Ink.stroke(ctx, [
          { x: cx + Math.cos(a) * r, y: fy - 40 * L.figSize + Math.sin(a) * r * 0.9 },
          { x: cx + Math.cos(a + 0.35) * (r + 6), y: fy - 40 * L.figSize + Math.sin(a + 0.35) * (r + 6) * 0.9 },
        ], { width: 3 + glow * 4, color: CA.Ink.tone(0.35), alpha: 0.35 + glow * 0.4, seed: "aura" + i, taperStart: 0.2, taperEnd: 0.6, dry: 0.5 });
      }
      CA.Ink.figure(ctx, cx, fy, { size: L.figSize, time, facing: 1 });

      // Tempering bar.
      const x0 = cx - L.barW / 2;
      CA.Ink.stroke(ctx, [{ x: x0, y: L.barY }, { x: x0 + L.barW, y: L.barY }],
        { width: 10, color: CA.Ink.tone(0.75), seed: "bbg", taperStart: 0.02, taperEnd: 0.08, smooth: false });
      if (bs.fill > 0.01) {
        CA.Ink.stroke(ctx, [{ x: x0, y: L.barY }, { x: x0 + L.barW * bs.fill, y: L.barY }],
          { width: 9, color: bs.full && bs.peak ? CA.Ink.accent("gold") : CA.Ink.PALETTE.ink,
            seed: "bfill", taperStart: 0.02, taperEnd: 0.12, dry: 0.4, smooth: false });
      }
      CA.Text.body(ctx, "Tempering " + CA.Format.num(Math.floor(bs.temper)) + " / " + CA.Format.num(bs.cap),
        cx, L.textY, { size: 18, align: "center", weight: 600 });
      const hp = pct(CA.Body.effect("hp")), st = pct(CA.Body.effect("strike")), gd = -pct(CA.Body.effect("guard"));
      CA.Text.body(ctx, "+" + hp + "% HP  ·  +" + st + "% strike  ·  " + gd + "% less damage taken",
        cx, L.effectsY, { size: 16, align: "center", alpha: 0.8 });
      CA.Text.bodyWrapped(ctx, "Tempered in fights: every strike, every wound, every kill.", cx, L.sourcesY, L.W - 40,
        { size: 16, align: "center", alpha: 0.6 });

      const blood = CA.Inventory.count("beast_blood");
      const keys = !CA.Touch.enabled;
      CA.UI.button(ctx, Object.assign({}, L.refine, {
        label: "Refine Blood ×" + blood,
        sub: (blood === 0 ? "dropped by beasts" : bs.peak && bs.full ? "the body is full" : "+" + CA.Data.body.bloodPoints + " tempering") + (keys ? "  ·  1" : ""),
        disabled: !bs.canRefine,
      }));
      let sub;
      if (!bs.hasNext) sub = "the body's known limit";
      else if (!bs.peak) sub = "reach Peak first";
      else if (!bs.full) sub = "fill the tempering first";
      else sub = "needs " + bs.bloodNeeded + " Beast Blood" + (keys ? "  ·  2" : "");
      CA.UI.button(ctx, Object.assign({}, L.ascend, { label: "Break the Body", sub, accent: "gold", disabled: !bs.canAscend }));

      if (flash) {
        CA.Text.body(ctx, flash.text, cx, 124, { size: 18, weight: 600, align: "center", color: flash.color,
          alpha: Math.min(1, (2 - flash.t) * 2), panel: true });
      }
      CA.UI.button(ctx, Object.assign({}, L.back, { label: "Return", sub: CA.Touch.enabled ? "" : "Esc" }));
    },
  };
})());
