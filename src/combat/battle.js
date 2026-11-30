// Real-time combat logic (CLAUDE.md §6, Plan A). No drawing here.
//
//   const b = CA.Combat.create("ash_valley", bounds, seed)
//   CA.Combat.update(b, input, dt)   // input = { move:{x,y}, attack, dodge, tech1, tech2 }
//   b.result  -> null | "victory" | "defeat"
//   b.events  -> things that happened (hit, hurt, swing, ...); the view reads
//                and clears them to spawn effects.
CA.Combat = (function () {
  const len = (x, y) => Math.hypot(x, y);
  const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };

  // mods: { hp, dmg } multipliers from outside the fight (e.g. an injury).
  function create(encounterId, bounds, seed, mods) {
    // An encounter id, or an encounter object (e.g. one room of a region:
    // { name, waves, room: true, scrollPool }).
    const enc = typeof encounterId === "string" ? CA.Data.encounters[encounterId] : encounterId;
    const hd = CA.Data.combat.hero;
    // techniques: the two equipped ids; techMult: mastery damage per slot;
    // known: technique ids already learned (so scrolls drop new ones).
    // strike / reach: basic strike damage and range; combatQi / qiRegen:
    // the Qi pool in fights; owned: gear ids already owned (for drops).
    const m = Object.assign({ hp: 1, dmg: 1, techniques: hd.techniques, techMult: [1, 1], known: [], realm: 0,
      strike: 1, reach: 1, combatQi: 0, qiRegen: 1, owned: [], guard: 1,
      // From the region: enemy HP and damage, and how much loot drops.
      enemyHp: 1, enemyDmg: 1, lootMult: 1 }, mods);
    return {
      enc, bounds, mods: m,
      rng: CA.Rng.create(seed || encounterId),
      time: 0,
      hitStop: 0,
      waveIndex: -1,
      wavePause: 0.6,
      result: null,
      resultTime: 0,
      events: [],
      nextId: 1,
      enemies: [],
      projectiles: [],
      loot: {},
      newLoot: [],
      temper: 0,        // body tempering earned in this fight
      newTemper: 0,     // not yet handed to the body (the scene drains it)
      gear: [],         // gear ids found in this fight
      newGear: [],      // not yet handed to the hero (the scene drains it)
      scrolls: [],      // technique ids found in this fight
      newScrolls: [],   // not yet learned (the scene drains it)
      hero: {
        x: (bounds.x0 + bounds.x1) / 2,
        y: bounds.y0 + (bounds.y1 - bounds.y0) * 0.7,
        r: hd.radius, hp: Math.round(hd.hp * m.hp), maxHp: Math.round(hd.hp * m.hp),
        qi: hd.qiStart, maxQi: hd.qi + m.combatQi,
        techniques: m.techniques.slice(),   // slot 0 = tech1, slot 1 = tech2
        wardUntil: 0,
        techCd: [0, 0],
        cast: null,                         // { tech, done } while casting
        kx: 0, ky: 0,                 // knockback velocity
        facing: { x: 1, y: 0 },
        state: "free", stateTime: 0,
        attackCd: 0, dodgeCd: 0, invuln: 0, flash: 0,
        dodgeDir: { x: 1, y: 0 },
        hitIds: null, queuedAttack: false,
        moving: false,
      },
    };
  }

  // ---------------------------------------------------------------- hero

  function nearestEnemy(b, maxDist) {
    let best = null, bestD = maxDist;
    for (const e of b.enemies) {
      if (e.dead) continue;
      const d = len(e.x - b.hero.x, e.y - b.hero.y);
      if (d < bestD) { best = e; bestD = d; }
    }
    return best;
  }

  function aimAt(b, range) {
    const h = b.hero;
    const target = nearestEnemy(b, range);
    if (target) h.facing = norm(target.x - h.x, target.y - h.y);
  }

  function tryCast(b, slot) {
    const h = b.hero;
    const id = h.techniques[slot];
    const tech = id && CA.Data.techniques[id];
    if (!tech) return false;
    if (h.techCd[slot] > 0) return false;
    if (h.qi < tech.qiCost) { b.events.push({ type: "noqi", x: h.x, y: h.y }); return false; }
    // Most techniques cost a fixed amount; some pour out everything held.
    const spent = tech.spendAll ? h.qi : tech.qiCost;
    h.qi -= spent;
    h.techCd[slot] = tech.cooldown;
    aimAt(b, tech.assistRange);
    h.state = "cast"; h.stateTime = 0;
    h.cast = { tech, slot, done: false, spent };
    b.events.push({ type: "cast", x: h.x, y: h.y, name: tech.name, accent: tech.accent, id });
    return true;
  }

  function releaseTechnique(b, tech, slot) {
    const h = b.hero;
    const dmg = tech.damage ? tech.damage * (b.mods.techMult[slot] || 1) : 0;
    if (tech.kind === "burst") {
      b.events.push({ type: "burst", x: h.x, y: h.y, dir: h.facing, accent: tech.accent, range: tech.range });
      for (const e of b.enemies) {
        if (e.dead) continue;
        const dx = e.x - h.x, dy = e.y - h.y, d = len(dx, dy);
        if (d > tech.range + e.r) continue;
        const ang = Math.acos(Math.max(-1, Math.min(1, (dx * h.facing.x + dy * h.facing.y) / (d || 1))));
        if (d > e.r + h.r && ang > tech.arc / 2) continue;
        hitEnemy(b, e, dmg, norm(dx, dy), tech.knockback, { breaksGuard: tech.breaksGuard, accent: tech.accent });
        b.hitStop = Math.max(b.hitStop, tech.hitStop);
      }
    } else if (tech.kind === "projectile") {
      // One shot, or a fan of `count` shots spread over `spread` radians.
      const n = tech.count || 1;
      const a0 = Math.atan2(h.facing.y, h.facing.x);
      for (let i = 0; i < n; i++) {
        const a = n === 1 ? a0 : a0 - tech.spread / 2 + (tech.spread * i) / (n - 1);
        const dx = Math.cos(a), dy = Math.sin(a);
        b.projectiles.push({
          owner: "hero", x: h.x + dx * 18, y: h.y + dy * 18 - 18,
          vx: dx * tech.speed, vy: dy * tech.speed,
          r: tech.radius, damage: dmg, knockback: tech.knockback,
          pierce: tech.pierce, travelled: 0, range: tech.range,
          hitIds: new Set(), accent: tech.accent, hitStop: tech.hitStop, groundOffset: 18,
        });
      }
    } else if (tech.kind === "nova") {
      // A ring of force all around the hero, fed by the Qi poured into it.
      const spent = h.cast ? h.cast.spent : 0;
      const power = dmg + (tech.perQi || 0) * spent * (b.mods.techMult[slot] || 1);
      b.events.push({ type: "nova", x: h.x, y: h.y, accent: tech.accent, range: tech.range });
      for (const e of b.enemies) {
        if (e.dead) continue;
        const dx = e.x - h.x, dy = e.y - h.y, d = len(dx, dy);
        if (d > tech.range + e.r) continue;
        hitEnemy(b, e, power, norm(dx, dy), tech.knockback, { breaksGuard: tech.breaksGuard, accent: tech.accent });
      }
      b.hitStop = Math.max(b.hitStop, tech.hitStop);
    } else if (tech.kind === "ward") {
      // A shell of Qi: no damage gets through; what strikes it recoils.
      h.wardUntil = b.time + tech.duration;
      h.ward = tech;
      b.events.push({ type: "ward", x: h.x, y: h.y, accent: tech.accent });
    } else if (tech.kind === "dash") {
      // A flash of movement that cuts through everything on the way.
      h.state = "dash"; h.stateTime = 0;
      h.dodgeDir = { x: h.facing.x, y: h.facing.y };
      h.invuln = Math.max(h.invuln, tech.duration + 0.05);
      h.hitIds = new Set();
      h.dash = { tech, dmg };
      b.events.push({ type: "dash", x: h.x, y: h.y, accent: tech.accent });
    }
  }

  function startAttack(b) {
    const h = b.hero, a = CA.Data.combat.hero.attack;
    const target = nearestEnemy(b, a.assistRange);
    if (target) h.facing = norm(target.x - h.x, target.y - h.y);
    h.state = "attack"; h.stateTime = 0;
    h.hitIds = new Set();
    h.queuedAttack = false;
    h.attackCd = a.windup + a.active + a.recovery * 0.5;
    b.events.push({ type: "swing", x: h.x, y: h.y, dir: h.facing });
  }

  function startDodge(b, move) {
    const h = b.hero, d = CA.Data.combat.hero.dodge;
    h.dodgeDir = (move.x || move.y) ? norm(move.x, move.y) : { x: h.facing.x, y: h.facing.y };
    h.state = "dodge"; h.stateTime = 0;
    h.invuln = Math.max(h.invuln, d.invuln);
    h.dodgeCd = d.duration + d.cooldown;
    b.events.push({ type: "dodge", x: h.x, y: h.y });
  }

  function slashHits(b) {
    const h = b.hero, a = CA.Data.combat.hero.attack;
    for (const e of b.enemies) {
      if (e.dead || h.hitIds.has(e.id)) continue;
      const dx = e.x - h.x, dy = e.y - h.y;
      const d = len(dx, dy);
      if (d > a.range * b.mods.reach + e.r) continue;
      const ang = Math.acos(Math.max(-1, Math.min(1, (dx * h.facing.x + dy * h.facing.y) / (d || 1))));
      if (d > e.r + h.r && ang > a.arc / 2) continue; // point blank always hits
      h.hitIds.add(e.id);
      const dmg = Math.round(a.damage * b.mods.strike * b.rng.range(0.9, 1.1));
      hitEnemy(b, e, dmg, norm(dx, dy), a.knockback);
      addTemper(b, CA.Data.body.sources.strike);
      // Striking with the body draws Qi out of the fight.
      h.qi = Math.min(h.maxQi, h.qi + (e.def.qiOnHit || 0));
      b.hitStop = Math.max(b.hitStop, a.hitStop);
    }
  }

  function updateHero(b, input, dt) {
    const h = b.hero, hd = CA.Data.combat.hero;
    h.attackCd -= dt; h.dodgeCd -= dt; h.invuln -= dt; h.flash -= dt;
    h.techCd[0] -= dt; h.techCd[1] -= dt;
    if (h.state !== "dead") h.qi = Math.min(h.maxQi, h.qi + hd.qiRegen * b.mods.qiRegen * dt);
    h.stateTime += dt;
    const mv = input.move;
    const moving = len(mv.x, mv.y) > 0.05;
    let vx = 0, vy = 0;

    if (h.state === "free") {
      if (moving) h.facing = norm(mv.x, mv.y);
      vx = mv.x * hd.speed; vy = mv.y * hd.speed;
      if (input.dodge && h.dodgeCd <= 0) startDodge(b, mv);
      else if (input.tech1 && tryCast(b, 0)) { /* casting */ }
      else if (input.tech2 && tryCast(b, 1)) { /* casting */ }
      else if (input.attack && h.attackCd <= 0) startAttack(b);
    } else if (h.state === "cast") {
      const tech = h.cast.tech;
      if (!h.cast.done && h.stateTime >= tech.windup) { h.cast.done = true; releaseTechnique(b, tech, h.cast.slot); }
      if (h.state === "cast") {
        if (h.cast.done && input.dodge && h.dodgeCd <= 0) startDodge(b, mv);
        else if (h.stateTime >= tech.windup + tech.recovery) { h.state = "free"; h.cast = null; }
      }
    } else if (h.state === "dash") {
      const t = h.dash.tech;
      vx = h.dodgeDir.x * t.speed; vy = h.dodgeDir.y * t.speed;
      for (const e of b.enemies) {
        if (e.dead || h.hitIds.has(e.id)) continue;
        if (len(e.x - h.x, e.y - h.y) < e.r + h.r + 14) {
          h.hitIds.add(e.id);
          hitEnemy(b, e, h.dash.dmg, h.dodgeDir, t.knockback, { accent: t.accent });
          b.hitStop = Math.max(b.hitStop, t.hitStop);
        }
      }
      if (h.stateTime >= t.duration) { h.state = "free"; h.cast = null; }
    } else if (h.state === "attack") {
      const a = hd.attack, t = h.stateTime;
      vx = mv.x * hd.speed * a.moveFactor; vy = mv.y * hd.speed * a.moveFactor;
      if (t >= a.windup && t <= a.windup + a.active) slashHits(b);
      if (input.attack) h.queuedAttack = true;
      const afterActive = t >= a.windup + a.active;
      if (afterActive && input.dodge && h.dodgeCd <= 0) startDodge(b, mv);       // dodge cancels recovery
      else if (afterActive && input.tech1 && tryCast(b, 0)) { /* cancel into a technique */ }
      else if (afterActive && input.tech2 && tryCast(b, 1)) { /* cancel into a technique */ }
      else if (afterActive && h.queuedAttack && h.attackCd <= 0) startAttack(b); // chain the next swing
      else if (t >= a.windup + a.active + a.recovery) h.state = "free";
    } else if (h.state === "dodge") {
      vx = h.dodgeDir.x * hd.dodge.speed; vy = h.dodgeDir.y * hd.dodge.speed;
      if (h.stateTime >= hd.dodge.duration) { h.state = "free"; }
    } else if (h.state === "hurt") {
      if (h.stateTime >= hd.hurtTime) h.state = "free";
    }

    h.moving = h.state !== "hurt" && h.state !== "dead" && moving;
    h.x += (vx + h.kx) * dt;
    h.y += (vy + h.ky) * dt;
    const fr = Math.exp(-10 * dt);
    h.kx *= fr; h.ky *= fr;
  }

  // src: the enemy that struck (if any), so a ward can throw it back.
  function damageHero(b, amount, dir, src) {
    const h = b.hero, hd = CA.Data.combat.hero;
    if (h.wardUntil > b.time && h.state !== "dead") {
      b.events.push({ type: "warded", x: h.x, y: h.y, accent: h.ward.accent });
      if (src && !src.dead) {
        src.kx -= dir.x * h.ward.knockback; src.ky -= dir.y * h.ward.knockback;
        src.state = "stagger"; src.stateTime = -h.ward.stagger; // dazed longer than a normal stagger
      }
      return true; // blocked: the attack is spent
    }
    if (h.invuln > 0 || h.state === "dead") {
      if (h.state === "dodge") b.events.push({ type: "evade", x: h.x, y: h.y });
      return false;
    }
    amount = Math.max(1, Math.round(amount * b.mods.guard));
    h.hp = Math.max(0, h.hp - amount);
    addTemper(b, CA.Data.body.sources.hurt); // pain tempers the body
    h.invuln = hd.hurtInvuln;
    h.flash = 0.12;
    h.kx = dir.x * 260; h.ky = dir.y * 260;
    h.state = "hurt"; h.stateTime = 0;
    b.hitStop = Math.max(b.hitStop, 0.09);
    b.events.push({ type: "hurt", x: h.x, y: h.y, dmg: amount, dir });
    if (h.hp <= 0) {
      h.state = "dead";
      b.result = "defeat";
      b.events.push({ type: "fall", x: h.x, y: h.y });
    }
    return true;
  }

  // ------------------------------------------------------------- enemies

  function spawnWave(b) {
    b.waveIndex++;
    const list = b.enc.waves[b.waveIndex];
    const bd = b.bounds, h = b.hero;
    list.forEach((type) => {
      const def = CA.Data.enemies[type];
      let x, y, tries = 0;
      do {
        x = b.rng.range(bd.x0 + 30, bd.x1 - 30);
        y = b.rng.range(bd.y0 + 20, bd.y1 - 30);
        tries++;
      } while (len(x - h.x, y - h.y) < 170 && tries < 40);
      const e = {
        id: b.nextId++, type, def, x, y, r: def.radius,
        hp: def.hp * b.mods.enemyHp, maxHp: def.hp * b.mods.enemyHp,
        kx: 0, ky: 0, state: "spawn", stateTime: 0,
        attackCd: b.rng.range(def.attack.cooldown[0], def.attack.cooldown[1]),
        dir: norm(h.x - x, h.y - y), strafe: b.rng.next() < 0.5 ? 1 : -1,
        flash: 0, dead: false, deathTime: 0, lungeHit: false, fired: false,
      };
      b.enemies.push(e);
      b.events.push({ type: "spawn", x, y });
    });
  }

  function hitEnemy(b, e, dmg, dir, knockback, opts) {
    const o = opts || {};
    dmg = Math.max(1, Math.round(dmg * b.mods.dmg));
    e.hp -= dmg;
    e.flash = 0.09;
    // Hyper armour: a crouching or leaping beast is not stopped by a hit,
    // unless the technique breaks guard.
    const committed = (e.state === "windup" || e.state === "lunge") && !o.breaksGuard;
    const kb = committed ? 0.25 : 1;
    e.kx += dir.x * knockback * kb; e.ky += dir.y * knockback * kb;
    if (!committed) { e.state = "stagger"; e.stateTime = 0; }
    b.events.push({ type: "hit", x: e.x, y: e.y, dmg, dir, accent: o.accent });
    if (e.hp <= 0) {
      e.dead = true;
      b.events.push({ type: "kill", x: e.x, y: e.y, dir });
      addTemper(b, e.def.tempering || 0);
      dropLoot(b, e);
    }
  }

  // Loot goes into b.loot (what this fight gave) and b.newLoot (not yet
  // handed to the inventory: the scene drains it, so nothing is lost even
  // if the hero falls later).
  function gainLoot(b, item, n, x, y) {
    n = Math.max(1, Math.round(n * b.mods.lootMult));
    b.loot[item] = (b.loot[item] || 0) + n;
    b.newLoot.push({ item, n });
    b.events.push({ type: "loot", item, n, x, y });
  }

  function addTemper(b, n) {
    b.temper += n;
    b.newTemper += n;
  }

  // A technique scroll: one this hero doesn't know yet, from the area's
  // pool. If every one is known, it is a Spirit Stone instead.
  function dropScroll(b, x, y) {
    const pool = (b.enc.scrollPool || []).filter((id) => b.mods.known.indexOf(id) < 0 && b.scrolls.indexOf(id) < 0 &&
      (CA.Data.techniques[id].tier || 0) <= b.mods.realm);
    if (!pool.length) { gainLoot(b, "spirit_stone", 1, x, y); return; }
    const id = b.rng.pick(pool);
    b.scrolls.push(id);
    b.newScrolls.push(id);
    b.events.push({ type: "scroll", id, x, y });
  }

  // A piece of gear from `pool` that the hero doesn't own yet (and whose
  // realm is reached). If there is none, the duplicate reward instead.
  function dropGear(b, pool, x, y) {
    const options = (pool || []).filter((id) => b.mods.owned.indexOf(id) < 0 && b.gear.indexOf(id) < 0 &&
      (CA.Data.gear.items[id].tier || 0) <= b.mods.realm);
    if (!options.length) {
      const dup = CA.Data.gear.duplicate;
      for (const k in dup) gainLoot(b, k, dup[k], x, y);
      return;
    }
    const id = b.rng.pick(options);
    b.gear.push(id);
    b.newGear.push(id);
    b.events.push({ type: "gear", id, x, y });
  }

  function dropLoot(b, e) {
    for (const d of e.def.drops || []) {
      if (b.rng.next() >= d.chance) continue;
      if (d.item === "scroll") dropScroll(b, e.x, e.y);
      else if (d.item === "gear") dropGear(b, d.pool, e.x, e.y);
      else gainLoot(b, d.item, b.rng.int(d.min, d.max), e.x, e.y);
    }
  }

  // A loot table that isn't an enemy's (a chest, a reward):
  // { items: [{ item, chance, min, max }], scroll: chance, gear: { chance, pool } }
  function grant(b, table, x, y) {
    for (const d of table.items || []) {
      if (b.rng.next() < (d.chance === undefined ? 1 : d.chance)) gainLoot(b, d.item, b.rng.int(d.min || 1, d.max || 1), x, y);
    }
    if (table.scroll && b.rng.next() < table.scroll) dropScroll(b, x, y);
    if (table.gear && b.rng.next() < table.gear.chance) dropGear(b, table.gear.pool, x, y);
  }

  // "lunger": approach, crouch (telegraph), leap in a line, recover.
  function updateLunger(b, e, dt) {
    const h = b.hero, at = e.def.attack;
    const dx = h.x - e.x, dy = h.y - e.y, d = len(dx, dy);
    const toHero = norm(dx, dy);
    let vx = 0, vy = 0;
    e.attackCd -= dt;

    switch (e.state) {
      case "spawn":
        if (e.stateTime > 0.5) { e.state = "approach"; e.stateTime = 0; }
        break;
      case "approach":
        e.dir = toHero;
        if (d > at.range) {
          vx = toHero.x * e.def.speed; vy = toHero.y * e.def.speed;
        } else if (e.attackCd <= 0 && h.state !== "dead") {
          e.state = "windup"; e.stateTime = 0;
        } else {
          // Circle around the hero while waiting, keeping some distance.
          const away = d < at.range * 0.7 ? -0.6 : 0;
          vx = (-toHero.y * e.strafe + toHero.x * away) * e.def.speed * 0.55;
          vy = (toHero.x * e.strafe + toHero.y * away) * e.def.speed * 0.55;
        }
        break;
      case "windup":
        if (e.stateTime < at.windup * at.trackFor) e.dir = toHero; // then the aim is locked
        if (e.stateTime >= at.windup) { e.state = "lunge"; e.stateTime = 0; e.lungeHit = false; }
        break;
      case "lunge":
        vx = e.dir.x * at.lungeSpeed; vy = e.dir.y * at.lungeSpeed;
        if (!e.lungeHit && d < e.r + h.r + 6) {
          e.lungeHit = true;
          damageHero(b, at.damage * b.mods.enemyDmg, e.dir, e);
        }
        if (e.stateTime >= at.lungeTime) { e.state = "recover"; e.stateTime = 0; }
        break;
      case "recover":
        if (e.stateTime >= at.recovery) {
          e.state = "approach"; e.stateTime = 0;
          e.attackCd = b.rng.range(at.cooldown[0], at.cooldown[1]);
          if (b.rng.next() < 0.3) e.strafe *= -1;
        }
        break;
      case "stagger":
        if (e.stateTime >= e.def.staggerTime) { e.state = "approach"; e.stateTime = 0; }
        break;
    }
    return { vx, vy };
  }

  // "caster": keep a distance, raise a hand (telegraph), throw a Qi dart.
  function updateCaster(b, e, dt) {
    const h = b.hero, at = e.def.attack;
    const dx = h.x - e.x, dy = h.y - e.y, d = len(dx, dy);
    const toHero = norm(dx, dy);
    let vx = 0, vy = 0;
    e.attackCd -= dt;
    switch (e.state) {
      case "spawn":
        if (e.stateTime > 0.5) { e.state = "approach"; e.stateTime = 0; }
        break;
      case "approach": {
        e.dir = toHero;
        const [near, far] = at.keepAway;
        let ax = 0, ay = 0;
        if (d < near) { ax = -toHero.x; ay = -toHero.y; }          // back off
        else if (d > far) { ax = toHero.x; ay = toHero.y; }        // close in
        ax += -toHero.y * e.strafe * 0.6; ay += toHero.x * e.strafe * 0.6;
        const n = norm(ax, ay);
        vx = n.x * e.def.speed; vy = n.y * e.def.speed;
        if (e.attackCd <= 0 && d < at.range && h.state !== "dead") { e.state = "windup"; e.stateTime = 0; e.fired = false; }
        break;
      }
      case "windup":
        if (e.stateTime < at.windup * at.trackFor) e.dir = toHero;
        if (e.stateTime >= at.windup) {
          const p = at.projectile;
          b.projectiles.push({
            owner: "enemy", x: e.x + e.dir.x * 14, y: e.y + e.dir.y * 14 - 30,
            vx: e.dir.x * p.speed, vy: e.dir.y * p.speed, r: p.radius, damage: p.damage * b.mods.enemyDmg,
            travelled: 0, range: p.range, pierce: false, groundOffset: 30,
          });
          b.events.push({ type: "throw", x: e.x, y: e.y });
          e.state = "recover"; e.stateTime = 0;
        }
        break;
      case "recover":
        if (e.stateTime >= at.recovery) {
          e.state = "approach"; e.stateTime = 0;
          e.attackCd = b.rng.range(at.cooldown[0], at.cooldown[1]);
          if (b.rng.next() < 0.4) e.strafe *= -1;
        }
        break;
      case "stagger":
        if (e.stateTime >= e.def.staggerTime) { e.state = "approach"; e.stateTime = 0; }
        break;
    }
    return { vx, vy };
  }

  const AI = { lunger: updateLunger, caster: updateCaster };

  // Projectiles fly straight. Their (x, y) is in the air; the ground point
  // under them (y + groundOffset) is used for hits, like everything else.
  function updateProjectiles(b, dt) {
    const h = b.hero, bd = b.bounds;
    for (const p of b.projectiles) {
      const step = len(p.vx, p.vy) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.travelled += step;
      const gy = p.y + p.groundOffset;
      if (p.owner === "hero") {
        for (const e of b.enemies) {
          if (e.dead || p.hitIds.has(e.id)) continue;
          if (len(e.x - p.x, e.y - gy) < e.r + p.r) {
            p.hitIds.add(e.id);
            hitEnemy(b, e, p.damage, norm(p.vx, p.vy), p.knockback, { accent: p.accent });
            b.hitStop = Math.max(b.hitStop, p.hitStop);
            if (!p.pierce) p.dead = true;
          }
        }
      } else if (h.state !== "dead" && len(h.x - p.x, h.y - gy) < h.r + p.r) {
        if (damageHero(b, p.damage, norm(p.vx, p.vy))) p.dead = true;
      }
      if (p.travelled > p.range || p.x < bd.x0 - 40 || p.x > bd.x1 + 40 || gy < bd.y0 - 40 || gy > bd.y1 + 40) p.dead = true;
      if (p.dead) b.events.push({ type: "fizzle", x: p.x, y: p.y, owner: p.owner, accent: p.accent });
    }
    b.projectiles = b.projectiles.filter((p) => !p.dead);
  }

  function updateEnemies(b, dt) {
    for (const e of b.enemies) {
      e.flash -= dt;
      if (e.dead) { e.deathTime += dt; continue; }
      e.stateTime += dt;
      const v = AI[e.def.ai](b, e, dt);
      e.x += (v.vx + e.kx) * dt;
      e.y += (v.vy + e.ky) * dt;
      const fr = Math.exp(-9 * dt);
      e.kx *= fr; e.ky *= fr;
    }
    b.enemies = b.enemies.filter((e) => !e.dead || e.deathTime < 1.2);
  }

  // Bodies push each other apart (the hero is solid too, except mid-dodge).
  function separate(b) {
    const alive = b.enemies.filter((e) => !e.dead);
    const h = b.hero;
    for (let i = 0; i < alive.length; i++) {
      const e = alive[i];
      for (let j = i + 1; j < alive.length; j++) {
        const o = alive[j];
        const dx = o.x - e.x, dy = o.y - e.y, d = len(dx, dy) || 0.01, min = e.r + o.r;
        if (d < min) {
          const p = (min - d) / 2;
          e.x -= dx / d * p; e.y -= dy / d * p;
          o.x += dx / d * p; o.y += dy / d * p;
        }
      }
      if (h.state !== "dodge" && h.state !== "dash" && h.state !== "dead" && e.state !== "lunge") {
        const dx = e.x - h.x, dy = e.y - h.y, d = len(dx, dy) || 0.01, min = e.r + h.r;
        if (d < min) { e.x += dx / d * (min - d); e.y += dy / d * (min - d); }
      }
    }
  }

  // Keep inside the arena. Returns true if it hit an edge.
  function clamp(b, o) {
    const bd = b.bounds;
    const x = Math.max(bd.x0 + o.r, Math.min(bd.x1 - o.r, o.x));
    const y = Math.max(bd.y0 + o.r * 0.5, Math.min(bd.y1 - 2, o.y));
    const hit = x !== o.x || y !== o.y;
    o.x = x; o.y = y;
    return hit;
  }

  // -------------------------------------------------------------- update

  function update(b, input, dt) {
    if (b.result) {
      b.resultTime += dt;
      // Let the last enemies finish fading out.
      for (const e of b.enemies) if (e.dead) e.deathTime += dt;
      return;
    }
    if (b.hitStop > 0) { b.hitStop -= dt; return; } // freeze: makes hits feel heavy
    b.time += dt;

    if (b.enemies.every((e) => e.dead)) {
      if (b.waveIndex + 1 < b.enc.waves.length) {
        b.wavePause -= dt;
        if (b.wavePause <= 0) { spawnWave(b); b.wavePause = 1.4; }
      } else if (b.enc.room) {
        // A room of a region: no victory screen, the path just opens.
        if (!b.cleared) {
          b.cleared = true;
          if (b.enc.waves.length) b.events.push({ type: "cleared" }); // not for empty rooms
        }
      } else if (b.waveIndex >= 0) {
        b.result = "victory";
        b.events.push({ type: "victory" });
        for (const item in b.enc.reward || {}) gainLoot(b, item, b.enc.reward[item], b.hero.x, b.hero.y);
        if (b.rng.next() < (b.enc.scrollChance || 0)) dropScroll(b, b.hero.x, b.hero.y);
      }
    }

    updateHero(b, input, dt);
    updateEnemies(b, dt);
    updateProjectiles(b, dt);
    separate(b);
    clamp(b, b.hero);
    for (const e of b.enemies) {
      const bx = e.x, by = e.y;
      if (!clamp(b, e) || e.state !== "lunge") continue;
      // A charge ends when the beast slams INTO the edge of the arena: most
      // of this frame's movement was blocked. Charging along an edge, or
      // starting next to one at an angle, must not cancel it.
      const pushedBack = -((e.x - bx) * e.dir.x + (e.y - by) * e.dir.y);
      const step = e.def.attack.lungeSpeed * dt;
      if (e.stateTime > 0.08 && pushedBack > step * 0.6) { e.state = "recover"; e.stateTime = 0; }
    }
  }

  return { create, update, grant };
})();
