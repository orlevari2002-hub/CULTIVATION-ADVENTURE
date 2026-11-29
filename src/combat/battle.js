// Real-time combat logic (CLAUDE.md §6, Plan A). No drawing here.
//
//   const b = CA.Combat.create("ash_valley", bounds, seed)
//   CA.Combat.update(b, input, dt)   // input = { move:{x,y}, attack, dodge }
//   b.result  -> null | "victory" | "defeat"
//   b.events  -> things that happened (hit, hurt, swing, ...); the view reads
//                and clears them to spawn effects.
CA.Combat = (function () {
  const len = (x, y) => Math.hypot(x, y);
  const norm = (x, y) => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };

  function create(encounterId, bounds, seed) {
    const enc = CA.Data.encounters[encounterId];
    const hd = CA.Data.combat.hero;
    return {
      enc, bounds,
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
      hero: {
        x: (bounds.x0 + bounds.x1) / 2,
        y: bounds.y0 + (bounds.y1 - bounds.y0) * 0.7,
        r: hd.radius, hp: hd.hp, maxHp: hd.hp,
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
      if (d > a.range + e.r) continue;
      const ang = Math.acos(Math.max(-1, Math.min(1, (dx * h.facing.x + dy * h.facing.y) / (d || 1))));
      if (d > e.r + h.r && ang > a.arc / 2) continue; // point blank always hits
      h.hitIds.add(e.id);
      const dmg = Math.round(a.damage * b.rng.range(0.9, 1.1));
      hitEnemy(b, e, dmg, norm(dx, dy), a.knockback);
      b.hitStop = Math.max(b.hitStop, a.hitStop);
    }
  }

  function updateHero(b, input, dt) {
    const h = b.hero, hd = CA.Data.combat.hero;
    h.attackCd -= dt; h.dodgeCd -= dt; h.invuln -= dt; h.flash -= dt;
    h.stateTime += dt;
    const mv = input.move;
    const moving = len(mv.x, mv.y) > 0.05;
    let vx = 0, vy = 0;

    if (h.state === "free") {
      if (moving) h.facing = norm(mv.x, mv.y);
      vx = mv.x * hd.speed; vy = mv.y * hd.speed;
      if (input.dodge && h.dodgeCd <= 0) startDodge(b, mv);
      else if (input.attack && h.attackCd <= 0) startAttack(b);
    } else if (h.state === "attack") {
      const a = hd.attack, t = h.stateTime;
      vx = mv.x * hd.speed * a.moveFactor; vy = mv.y * hd.speed * a.moveFactor;
      if (t >= a.windup && t <= a.windup + a.active) slashHits(b);
      if (input.attack) h.queuedAttack = true;
      const afterActive = t >= a.windup + a.active;
      if (afterActive && input.dodge && h.dodgeCd <= 0) startDodge(b, mv);       // dodge cancels recovery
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

  function damageHero(b, amount, dir) {
    const h = b.hero, hd = CA.Data.combat.hero;
    if (h.invuln > 0 || h.state === "dead") {
      if (h.state === "dodge") b.events.push({ type: "evade", x: h.x, y: h.y });
      return false;
    }
    h.hp = Math.max(0, h.hp - amount);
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
        hp: def.hp, maxHp: def.hp,
        kx: 0, ky: 0, state: "spawn", stateTime: 0,
        attackCd: b.rng.range(def.attack.cooldown[0], def.attack.cooldown[1]),
        dir: norm(h.x - x, h.y - y), strafe: b.rng.next() < 0.5 ? 1 : -1,
        flash: 0, dead: false, deathTime: 0, lungeHit: false,
      };
      b.enemies.push(e);
      b.events.push({ type: "spawn", x, y });
    });
  }

  function hitEnemy(b, e, dmg, dir, knockback) {
    e.hp -= dmg;
    e.flash = 0.09;
    // Hyper armour: a crouching or leaping beast is not stopped by a hit.
    const committed = e.state === "windup" || e.state === "lunge";
    const kb = committed ? 0.25 : 1;
    e.kx += dir.x * knockback * kb; e.ky += dir.y * knockback * kb;
    if (!committed) { e.state = "stagger"; e.stateTime = 0; }
    b.events.push({ type: "hit", x: e.x, y: e.y, dmg, dir });
    if (e.hp <= 0) {
      e.dead = true;
      b.events.push({ type: "kill", x: e.x, y: e.y, dir });
    }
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
          damageHero(b, at.damage, e.dir);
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

  const AI = { lunger: updateLunger };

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
      if (h.state !== "dodge" && h.state !== "dead" && e.state !== "lunge") {
        const dx = e.x - h.x, dy = e.y - h.y, d = len(dx, dy) || 0.01, min = e.r + h.r;
        if (d < min) { e.x += dx / d * (min - d); e.y += dy / d * (min - d); }
      }
    }
  }

  function clamp(b, o) {
    const bd = b.bounds;
    o.x = Math.max(bd.x0 + o.r, Math.min(bd.x1 - o.r, o.x));
    o.y = Math.max(bd.y0 + o.r * 0.5, Math.min(bd.y1 - 2, o.y));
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
      } else if (b.waveIndex >= 0) {
        b.result = "victory";
        b.events.push({ type: "victory" });
      }
    }

    updateHero(b, input, dt);
    updateEnemies(b, dt);
    separate(b);
    clamp(b, b.hero);
    for (const e of b.enemies) clamp(b, e);
  }

  return { create, update };
})();
