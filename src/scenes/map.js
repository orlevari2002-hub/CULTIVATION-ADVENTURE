// The world map (build plan step 10): choose where to venture.
// One card per region; regions above the hero's realm are shown locked.
CA.Scenes.register("map", (function () {
  const getPaper = CA.Ink.cached(() => {
    const W = CA.Screen.W, H = CA.Screen.H;
    const paper = CA.Ink.makeLayer(0, 0, W, H, (ctx) => CA.Ink.paper(ctx, W, H, "map-paper"));
    const hills = CA.Ink.buildMountains({ seed: "map-hills", count: 3, top: 0.62, bottom: 0.95, peakBack: H * 0.16, peakFront: H * 0.1 });
    return { paper, hills };
  });

  function regionIds() { return Object.keys(CA.Data.regions); }

  function progress(id) {
    const r = CA.Data.regions[id];
    const rooms = Object.keys(r.rooms);
    const chests = rooms.filter((k) => r.rooms[k].chest);
    const opened = chests.filter((k) => CA.state.world.opened[id + ":" + k]).length;
    const seen = (CA.state.world.visited[id] || []).length;
    return { rooms: rooms.length, seen, chests: chests.length, opened };
  }

  function layout() {
    const W = CA.Screen.W, H = CA.Screen.H;
    const L = { W, H };
    L.back = { x: W / 2, y: H - 36, w: 200, h: 50 };
    const ids = regionIds();
    const cw = Math.min(W - 32, 520);
    const top = 110;
    const avail = L.back.y - 35 - top;
    const ch = Math.min(118, (avail - (ids.length - 1) * 10) / ids.length);
    L.cards = ids.map((id, i) => ({ id, x: W / 2, y: top + i * (ch + 10) + ch / 2, w: cw, h: ch }));
    return L;
  }

  function unlocked(id) { return CA.state.hero.realm >= (CA.Data.regions[id].tier || 0); }

  return {
    enter() {
      CA.Touch.setButtons([]);
      CA.Touch.setJoystick(false);
    },
    exit() {
      CA.Touch.setJoystick(true);
    },

    update() {
      const L = layout();
      if (CA.UI.pressed(Object.assign({}, L.back, { label: "" })) || CA.Input.pressed("back")) {
        CA.Scenes.switchTo("meditation");
        return;
      }
      L.cards.forEach((c, i) => {
        const key = CA.Input.pressed("item" + (i + 1)) || (i === 0 && CA.Input.pressed("confirm"));
        if (unlocked(c.id) && (CA.UI.pressed(c) || key)) CA.Scenes.switchTo("explore", { region: c.id });
      });
    },

    render(ctx) {
      const L = layout();
      const bd = getPaper();
      CA.Ink.drawLayer(ctx, bd.paper);
      CA.Ink.drawMountains(ctx, bd.hills, 0);
      CA.Text.title(ctx, "Venture Out", L.W / 2, 66, { size: Math.min(44, L.W / 10), align: "center" });

      L.cards.forEach((c, i) => {
        const r = CA.Data.regions[c.id];
        const open = unlocked(c.id);
        const p = progress(c.id);
        ctx.save();
        ctx.globalAlpha = open ? 1 : 0.5;
        ctx.fillStyle = CA.Ink.tone(0.93, 0.82);
        ctx.fillRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
        const x = c.x - c.w / 2 + 14, y = c.y - c.h / 2;
        const nameW = CA.Text.title(ctx, r.name, x, y + 34, { size: 28 });
        const realmName = CA.Data.realms.list[Math.min(r.tier, CA.Data.realms.list.length - 1)].name;
        CA.Text.body(ctx, open ? "danger ×" + r.difficulty + (CA.Touch.enabled ? "" : "  ·  " + (i + 1)) : "needs " + realmName,
          x + nameW + 12, y + 32, { size: 16, alpha: 0.7, color: open ? null : CA.Ink.accent("red") });
        const lines = CA.Text.wrap(ctx, r.desc, c.w - 28, 16).slice(0, 2);
        lines.forEach((l, k) => CA.Text.body(ctx, l, x, y + 56 + k * 19, { size: 16, alpha: 0.85 }));
        if (c.h > 90) {
          CA.Text.body(ctx, "Explored " + p.seen + "/" + p.rooms + "  ·  chests " + p.opened + "/" + p.chests,
            x, y + c.h - 12, { size: 16, alpha: 0.6 });
        }
        ctx.restore();
      });

      CA.UI.button(ctx, Object.assign({}, L.back, { label: "Return", sub: CA.Touch.enabled ? "" : "Esc" }));
    },
  };
})());
