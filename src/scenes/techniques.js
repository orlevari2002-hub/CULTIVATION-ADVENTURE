// Techniques screen (build plan step 6), opened from meditation.
//
// Two tabs:
// - Combat: the active techniques you know. Put two of them in slots I and
//   II for fights; see their mastery. Unknown ones show as scrolls still
//   to be found.
// - Methods: cultivation methods; practise one at a time.
CA.Scenes.register("techniques", (function () {
  let tab = "combat";
  let page = 0;
  let flash = null; // { text, t }

  const getPaper = CA.Ink.cached(() =>
    CA.Ink.makeLayer(0, 0, CA.Screen.W, CA.Screen.H, (ctx) => {
      CA.Ink.paper(ctx, CA.Screen.W, CA.Screen.H, "tech-paper");
      // A faint scroll-like band behind the list.
      const g = ctx.createLinearGradient(0, 0, 0, CA.Screen.H);
      g.addColorStop(0, CA.Ink.tone(0.6, 0.12));
      g.addColorStop(0.3, CA.Ink.tone(0.6, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CA.Screen.W, CA.Screen.H);
    }));

  // What the tab lists: everything known, plus unknown ones the hero could
  // find now (their realm is reached). Higher-realm secrets stay hidden.
  function allOfType(type) {
    const realm = CA.state.hero.realm;
    return Object.keys(CA.Data.techniques).filter((id) => {
      const t = CA.Data.techniques[id];
      // Unique ones (inheritances) stay secret until found.
      return t.type === type && (CA.Techniques.knows(id) || ((t.tier || 0) <= realm && !t.unique));
    });
  }

  function layout() {
    const W = CA.Screen.W, H = CA.Screen.H;
    const L = { W, H };
    L.cols = W >= 760 ? 2 : 1;
    L.listTop = 150;
    L.listW = Math.min(W - 24, L.cols === 2 ? 900 : 560);
    L.colW = (L.listW - (L.cols - 1) * 16) / L.cols;
    L.x0 = (W - L.listW) / 2;
    const tw = 150;
    L.tabCombat = { x: W / 2 - tw / 2 - 6, y: 112, w: tw, h: 40 };
    L.tabMethods = { x: W / 2 + tw / 2 + 6, y: 112, w: tw, h: 40 };
    L.back = { x: W / 2, y: H - 36, w: 200, h: 50 };
    // Rows share the space between the tabs and the Return button (with a
    // line left for page arrows); if they don't all fit, they go on pages.
    const n = allOfType(tab === "combat" ? "active" : "method").length;
    L.gap = 6;
    // Leave a line for page arrows only if everything doesn't fit without it.
    let avail = L.back.y - L.back.h / 2 - 12 - L.listTop;
    if (Math.ceil(n / L.cols) * (70 + L.gap) > avail) avail -= 42;
    const fitPerCol = Math.max(1, Math.floor(avail / (70 + L.gap)));
    const perCol = Math.min(fitPerCol, Math.ceil(n / L.cols));
    L.perPage = fitPerCol * L.cols;
    L.pages = Math.max(1, Math.ceil(n / L.perPage));
    L.rowH = Math.max(70, Math.min(84, avail / perCol - L.gap));
    const arrowsY = L.back.y - L.back.h / 2 - 28;
    L.prev = { x: W / 2 - 70, y: arrowsY, w: 44, h: 36, label: "‹", small: true };
    L.next = { x: W / 2 + 70, y: arrowsY, w: 44, h: 36, label: "›", small: true };
    return L;
  }

  // One row per technique: where it goes and which buttons it has.
  function rows(L) {
    if (page >= L.pages) page = L.pages - 1;
    const ids = allOfType(tab === "combat" ? "active" : "method").slice(page * L.perPage, (page + 1) * L.perPage);
    const out = [];
    ids.forEach((id, i) => {
      const col = i % L.cols, row = Math.floor(i / L.cols);
      const x = L.x0 + col * (L.colW + 16), y = L.listTop + row * (L.rowH + L.gap);
      const r = { id, x, y, w: L.colW, h: L.rowH, known: CA.Techniques.knows(id), locked: !CA.Techniques.unlocked(id), buttons: [] };
      const bx = x + L.colW - 30, by = y + L.rowH / 2;
      if (r.known && r.locked) {
        // Known, but the hero's realm is too low to use it yet: no buttons.
      } else if (r.known && tab === "combat") {
        const eq = CA.Techniques.equipped;
        r.buttons.push({ x: bx - 52, y: by, w: 46, h: 40, label: "I", small: true, slot: 0, dim: eq[0] !== id, accent: eq[0] === id ? CA.Data.techniques[id].accent : null });
        r.buttons.push({ x: bx, y: by, w: 46, h: 40, label: "II", small: true, slot: 1, dim: eq[1] !== id, accent: eq[1] === id ? CA.Data.techniques[id].accent : null });
      } else if (r.known) {
        const on = CA.state.techniques.method === id;
        r.buttons.push({ x: bx - 26, y: by, w: 98, h: 40, label: on ? "Practising" : "Practise", small: true, method: true, dim: !on, accent: on ? "gold" : null });
      }
      out.push(r);
    });
    return out;
  }

  function drawRow(ctx, r) {
    const t = CA.Data.techniques[r.id];
    ctx.fillStyle = CA.Ink.tone(0.92, r.known ? 0.7 : 0.35);
    ctx.fillRect(r.x, r.y, r.w, r.h);
    const textW = r.w - (r.buttons.length ? 130 : 24);
    const realmName = CA.Data.realms.list[Math.min(t.tier || 0, CA.Data.realms.list.length - 1)].name;
    if (!r.known) {
      CA.Text.body(ctx, tab === "combat" ? "Unknown technique" : "Unknown method", r.x + 12, r.y + 30, { size: 18, weight: 600, alpha: 0.45 });
      CA.Text.body(ctx, "A " + realmName + " scroll, still out there.", r.x + 12, r.y + 54, { size: 16, alpha: 0.45 });
      return;
    }
    if (r.locked) {
      ctx.save();
      ctx.globalAlpha = 0.55;
    }
    const nameW = CA.Text.body(ctx, t.name, r.x + 12, r.y + 24, { size: 18, weight: 600 });
    if (t.accent) {
      CA.Ink.stroke(ctx, [{ x: r.x + 12, y: r.y + 30 }, { x: r.x + 12 + Math.min(nameW, 120), y: r.y + 29 }],
        { width: 3, color: CA.Ink.accent(t.accent), seed: "u" + r.id, taperStart: 0.05, taperEnd: 0.5, smooth: false });
    }
    if (r.locked) {
      CA.Text.body(ctx, "needs " + realmName, r.x + 12 + nameW + 12, r.y + 24, { size: 16, color: CA.Ink.accent("red") });
    } else if (tab === "combat") {
      // Mastery level beside the name (it stops at the technique's limit).
      const lv = CA.Techniques.masteryLevel(r.id), max = CA.Techniques.maxMastery(r.id);
      CA.Text.body(ctx, "Mastery " + lv + "/" + max, r.x + 12 + nameW + 12, r.y + 24, { size: 16, alpha: 0.6 });
    }
    // Description: at most two lines.
    const lines = CA.Text.wrap(ctx, t.desc, textW, 16).slice(0, 2);
    lines.forEach((l, i) => CA.Text.body(ctx, l, r.x + 12, r.y + 46 + i * 19, { size: 16, alpha: 0.8 }));
    if (r.locked) ctx.restore();
    for (const b of r.buttons) CA.UI.button(ctx, b);
  }

  return {
    enter() {
      CA.Touch.setButtons([]);
      CA.Touch.setJoystick(false);
    },
    exit() {
      CA.Touch.setJoystick(true);
    },

    update(dt) {
      if (flash) { flash.t += dt; if (flash.t > 1.6) flash = null; }
      const L = layout();
      if (CA.UI.pressed(Object.assign({}, L.back, { label: "" })) || CA.Input.pressed("back") || CA.Input.pressed("techniques")) {
        CA.Save.request();
        CA.Scenes.switchTo("meditation");
        return;
      }
      if (CA.UI.pressed(L.tabCombat)) { tab = "combat"; page = 0; }
      if (CA.UI.pressed(L.tabMethods)) { tab = "methods"; page = 0; }
      if (L.pages > 1 && CA.UI.pressed(L.prev)) page = (page + L.pages - 1) % L.pages;
      if (L.pages > 1 && CA.UI.pressed(L.next)) page = (page + 1) % L.pages;
      for (const r of rows(L)) {
        for (const b of r.buttons) {
          if (!CA.UI.pressed(b)) continue;
          const name = CA.Data.techniques[r.id].name;
          if (b.method) { CA.Techniques.practise(r.id); flash = { text: "Now practising " + name, t: 0 }; }
          else { CA.Techniques.equip(r.id, b.slot); flash = { text: name + " in slot " + (b.slot ? "II" : "I"), t: 0 }; }
          CA.Save.request();
        }
      }
    },

    render(ctx) {
      const L = layout();
      CA.Ink.drawLayer(ctx, getPaper());
      CA.Text.title(ctx, "Techniques", L.W / 2, 66, { size: Math.min(44, L.W / 10), align: "center" });
      CA.UI.button(ctx, Object.assign({}, L.tabCombat, { label: "Combat", small: true, dim: tab !== "combat", accent: tab === "combat" ? "red" : null }));
      CA.UI.button(ctx, Object.assign({}, L.tabMethods, { label: "Methods", small: true, dim: tab !== "methods", accent: tab === "methods" ? "gold" : null }));

      for (const r of rows(L)) drawRow(ctx, r);

      if (L.pages > 1) {
        CA.UI.button(ctx, L.prev);
        CA.UI.button(ctx, L.next);
        CA.Text.body(ctx, (page + 1) + " / " + L.pages, L.W / 2, L.prev.y + 6, { size: 16, align: "center", alpha: 0.7 });
      } else {
        // What the tab means, under the list.
        const n = allOfType(tab === "combat" ? "active" : "method").length;
        const below = L.listTop + Math.ceil(n / L.cols) * (L.rowH + L.gap) + 22;
        const hint = tab === "combat"
          ? "Two techniques go with you into fights. Higher realms hold stronger ones."
          : "Practise one method at a time. Its effect is always on.";
        if (below < L.back.y - 40) CA.Text.bodyWrapped(ctx, hint, L.W / 2, below, L.listW - 20, { size: 16, align: "center", alpha: 0.65 });
      }

      if (flash) {
        CA.Text.body(ctx, flash.text, L.W / 2, L.back.y - 44, { size: 18, weight: 600, align: "center", alpha: Math.min(1, (1.6 - flash.t) * 2), panel: true });
      }
      CA.UI.button(ctx, Object.assign({}, L.back, { label: "Return", sub: CA.Touch.enabled ? "" : "Esc" }));
    },
  };
})());
