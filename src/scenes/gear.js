// Gear screen (build plan step 7), opened from meditation.
// Tabs: Weapons / Charms. Equip one of each, and upgrade them with Beast
// Cores and Spirit Stones up to each item's limit.
CA.Scenes.register("gear", (function () {
  let tab = "weapon";
  let page = 0;
  let flash = null;

  const getPaper = CA.Ink.cached(() =>
    CA.Ink.makeLayer(0, 0, CA.Screen.W, CA.Screen.H, (ctx) => {
      CA.Ink.paper(ctx, CA.Screen.W, CA.Screen.H, "gear-paper");
      const g = ctx.createLinearGradient(0, 0, 0, CA.Screen.H);
      g.addColorStop(0, CA.Ink.tone(0.6, 0.12));
      g.addColorStop(0.3, CA.Ink.tone(0.6, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CA.Screen.W, CA.Screen.H);
    }));

  // Owned pieces, plus unknown ones the hero could find in their realm.
  function listed() {
    const realm = CA.state.hero.realm;
    return Object.keys(CA.Data.gear.items).filter((id) => {
      const d = CA.Data.gear.items[id];
      return d.type === tab && (CA.Gear.owns(id) || (d.tier || 0) <= realm);
    });
  }

  function costText(cost) {
    return Object.keys(cost).map((k) => cost[k] + " " + CA.Inventory.name(k, cost[k])).join(", ");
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
    L.tabA = { x: W / 2 - tw / 2 - 6, y: 112, w: tw, h: 40 };
    L.tabB = { x: W / 2 + tw / 2 + 6, y: 112, w: tw, h: 40 };
    L.back = { x: W / 2, y: H - 36, w: 200, h: 50 };
    const n = listed().length;
    L.gap = 6;
    // Leave a line for page arrows only if everything doesn't fit without it.
    let avail = L.back.y - L.back.h / 2 - 12 - L.listTop;
    if (Math.ceil(n / L.cols) * (84 + L.gap) > avail) avail -= 42;
    const fitPerCol = Math.max(1, Math.floor(avail / (84 + L.gap)));
    const perCol = Math.min(fitPerCol, Math.ceil(n / L.cols));
    L.perPage = fitPerCol * L.cols;
    L.pages = Math.max(1, Math.ceil(n / L.perPage));
    L.rowH = Math.max(84, Math.min(100, avail / perCol - L.gap));
    const ay = L.back.y - L.back.h / 2 - 28;
    L.prev = { x: W / 2 - 70, y: ay, w: 44, h: 36, label: "‹", small: true };
    L.next = { x: W / 2 + 70, y: ay, w: 44, h: 36, label: "›", small: true };
    return L;
  }

  function rows(L) {
    if (page >= L.pages) page = L.pages - 1;
    return listed().slice(page * L.perPage, (page + 1) * L.perPage).map((id, i) => {
      const col = i % L.cols, row = Math.floor(i / L.cols);
      const x = L.x0 + col * (L.colW + 16), y = L.listTop + row * (L.rowH + L.gap);
      const r = { id, x, y, w: L.colW, h: L.rowH, owned: CA.Gear.owns(id), locked: !CA.Gear.unlocked(id), buttons: [] };
      if (r.owned && !r.locked) {
        const on = CA.Gear.equipped(tab) === id;
        const bx = x + L.colW - 56;
        r.buttons.push({ x: bx, y: y + L.rowH / 2 - 21, w: 100, h: 36, small: true, kind: "equip",
          label: on ? "Equipped" : "Equip", dim: !on, accent: on ? "gold" : null });
        const cost = CA.Gear.upgradeCost(id);
        r.buttons.push({ x: bx, y: y + L.rowH / 2 + 21, w: 100, h: 36, small: true, kind: "upgrade",
          label: cost ? "Upgrade" : "Max", disabled: !CA.Gear.canUpgrade(id) });
      }
      return r;
    });
  }

  function drawRow(ctx, r) {
    const d = CA.Data.gear.items[r.id];
    ctx.fillStyle = CA.Ink.tone(0.92, r.owned ? 0.7 : 0.35);
    ctx.fillRect(r.x, r.y, r.w, r.h);
    const textW = r.w - (r.buttons.length ? 132 : 24);
    const realmName = CA.Data.realms.list[Math.min(d.tier || 0, CA.Data.realms.list.length - 1)].name;
    if (!r.owned) {
      CA.Text.body(ctx, tab === "weapon" ? "Unknown weapon" : "Unknown charm", r.x + 12, r.y + 30, { size: 18, weight: 600, alpha: 0.45 });
      CA.Text.body(ctx, "Somewhere in the " + realmName + " lands.", r.x + 12, r.y + 54, { size: 16, alpha: 0.45 });
      return;
    }
    const nameW = CA.Text.body(ctx, d.name, r.x + 12, r.y + 24, { size: 18, weight: 600, alpha: r.locked ? 0.55 : 1 });
    const lv = CA.Gear.level(r.id);
    CA.Text.body(ctx, r.locked ? "needs " + realmName : "+" + lv + "/" + d.maxLevel, r.x + 12 + nameW + 10, r.y + 24,
      { size: 16, alpha: r.locked ? 1 : 0.6, color: r.locked ? CA.Ink.accent("red") : null });
    // What it does now (two lines at most), then what the next upgrade costs.
    const lines = CA.Text.wrap(ctx, CA.Gear.describe(r.id) || d.desc, textW, 16).slice(0, 2);
    lines.forEach((l, i) => CA.Text.body(ctx, l, r.x + 12, r.y + 46 + i * 19, { size: 16, alpha: 0.85 }));
    const cost = CA.Gear.upgradeCost(r.id);
    const cy = r.y + 46 + lines.length * 19 + 2;
    if (cy < r.y + r.h - 4) {
      CA.Text.body(ctx, cost ? "Next: " + costText(cost) : "Fully upgraded", r.x + 12, cy, { size: 16, alpha: 0.55 });
    }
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
      if (CA.UI.pressed(Object.assign({}, L.back, { label: "" })) || CA.Input.pressed("back") || CA.Input.pressed("gear")) {
        CA.Save.request();
        CA.Scenes.switchTo("meditation");
        return;
      }
      if (CA.UI.pressed(L.tabA)) { tab = "weapon"; page = 0; }
      if (CA.UI.pressed(L.tabB)) { tab = "charm"; page = 0; }
      if (L.pages > 1 && CA.UI.pressed(L.prev)) page = (page + L.pages - 1) % L.pages;
      if (L.pages > 1 && CA.UI.pressed(L.next)) page = (page + 1) % L.pages;
      for (const r of rows(L)) {
        for (const b of r.buttons) {
          if (!CA.UI.pressed(b)) continue;
          const name = CA.Data.gear.items[r.id].name;
          if (b.kind === "equip") {
            if (CA.Gear.equipped(tab) === r.id && tab === "charm") { CA.Gear.unequip("charm"); flash = { text: "Took off " + name, t: 0 }; }
            else { CA.Gear.equip(r.id); flash = { text: "Equipped " + name, t: 0 }; }
          } else if (CA.Gear.upgrade(r.id)) {
            flash = { text: name + " is now +" + CA.Gear.level(r.id), t: 0 };
          }
          CA.Save.request();
        }
      }
    },

    render(ctx) {
      const L = layout();
      CA.Ink.drawLayer(ctx, getPaper());
      CA.Text.title(ctx, "Gear", L.W / 2, 66, { size: Math.min(44, L.W / 10), align: "center" });
      CA.UI.button(ctx, Object.assign({}, L.tabA, { label: "Weapons", small: true, dim: tab !== "weapon", accent: tab === "weapon" ? "red" : null }));
      CA.UI.button(ctx, Object.assign({}, L.tabB, { label: "Charms", small: true, dim: tab !== "charm", accent: tab === "charm" ? "gold" : null }));
      for (const r of rows(L)) drawRow(ctx, r);

      if (L.pages > 1) {
        CA.UI.button(ctx, L.prev);
        CA.UI.button(ctx, L.next);
        CA.Text.body(ctx, (page + 1) + " / " + L.pages, L.W / 2, L.prev.y + 6, { size: 16, align: "center", alpha: 0.7 });
 } else if (L.listTop + Math.ceil(listed().length / L.cols) * (L.rowH + L.gap) < L.prev.y - 10) {
        const have = "You have " + CA.Inventory.count("beast_core") + " Beast Cores and " + CA.Inventory.count("spirit_stone") + " Spirit Stones";
        CA.Text.body(ctx, have, L.W / 2, L.prev.y + 6, { size: 16, align: "center", alpha: 0.7 });
      }
      if (flash) {
        CA.Text.body(ctx, flash.text, L.W / 2, L.back.y - 60, { size: 18, weight: 600, align: "center", alpha: Math.min(1, (1.6 - flash.t) * 2), panel: true });
      }
      CA.UI.button(ctx, Object.assign({}, L.back, { label: "Return", sub: CA.Touch.enabled ? "" : "Esc" }));
    },
  };
})());
