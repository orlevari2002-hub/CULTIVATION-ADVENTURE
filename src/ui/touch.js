// On-screen touch controls for phones (CLAUDE.md §9 "Platforms").
//
// - Left side of the screen: a floating joystick. Put a thumb down anywhere
//   on the left half and drag.
// - Right side: action buttons. Each scene chooses which ones it needs:
//     CA.Touch.setButtons(["attack", "dodge", { action: "tech1", label: "Palm", accent: "red" }])
//   show a cooldown on one:  CA.Touch.setCooldown("tech1", 0.4)
//   or grey one out:         CA.Touch.setDisabled("tech1", true)
//
// Everything goes into CA.Input, so game code never checks for touch.
CA.Touch = (function () {
  const STICK_RADIUS = 52;   // logical units the thumb can travel
  const DEAD_ZONE = 0.12;
  const EDGE = 26;           // keep clear of rounded corners / notches

  // Button looks and sizes. Position is computed from the screen each frame.
  const BUTTON_DEFS = {
    attack: { label: "Strike", r: 44, accent: null },
    dodge:  { label: "Dodge",  r: 32, accent: null },
    tech1:  { label: "I",      r: 28, accent: "red" },
    tech2:  { label: "II",     r: 28, accent: "red" },
  };

  // Is this a touch device? Then show the controls from the start.
  let enabled = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0);
  let buttons = [];          // { action, label?, accent? }, set by the scene
  const cooldowns = {};      // action -> 0..1 (1 = just used)
  const disabled = {};       // action -> true when it can't be used now
  let joy = null;            // { id, ox, oy, x, y }
  let stickOn = true;        // scenes without walking turn the joystick off
  const pressedBy = {};      // pointerId -> action

  function layout() {
    const W = CA.Screen.W, H = CA.Screen.H;
    const ax = W - EDGE - 48, ay = H - EDGE - 48;
    const pos = {
      attack: { x: ax, y: ay },
      dodge:  { x: ax - 92, y: ay + 14 },
      tech1:  { x: ax - 66, y: ay - 70 },
      tech2:  { x: ax + 4, y: ay - 98 },
    };
    return buttons.map((btn) => Object.assign({}, BUTTON_DEFS[btn.action], btn, pos[btn.action]));
  }

  function hitButton(p) {
    for (const b of layout()) {
      if (Math.hypot(p.x - b.x, p.y - b.y) <= b.r + 10) return b.action;
    }
    return null;
  }

  function onDown(e) {
    const p = CA.Screen.toLogical(e.clientX, e.clientY);
    // Any tap or click is reported with its position (menus, on-screen
    // buttons). Only touches drive the joystick and action buttons.
    CA.Input.tapAt(p.x, p.y);
    if (e.pointerType === "mouse") return;
    enabled = true;
    e.preventDefault();
    if (!stickOn && !buttons.length) return;
    const action = hitButton(p);
    if (action) {
      pressedBy[e.pointerId] = action;
      CA.Input.virtualDown(action);
    } else if (stickOn && !joy && p.x < CA.Screen.W * 0.5) {
      joy = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y };
    } else {
      return;
    }
    try { CA.Screen.canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  }

  function onMove(e) {
    if (!joy || e.pointerId !== joy.id) return;
    e.preventDefault();
    const p = CA.Screen.toLogical(e.clientX, e.clientY);
    let dx = p.x - joy.ox, dy = p.y - joy.oy;
    const len = Math.hypot(dx, dy);
    // If the thumb goes past the edge of the stick, drag the base along.
    if (len > STICK_RADIUS) {
      joy.ox = p.x - (dx / len) * STICK_RADIUS;
      joy.oy = p.y - (dy / len) * STICK_RADIUS;
      dx = p.x - joy.ox; dy = p.y - joy.oy;
    }
    joy.x = p.x; joy.y = p.y;
    let vx = dx / STICK_RADIUS, vy = dy / STICK_RADIUS;
    if (Math.hypot(vx, vy) < DEAD_ZONE) vx = vy = 0;
    CA.Input.setStick(vx, vy);
  }

  function onUp(e) {
    if (joy && e.pointerId === joy.id) {
      joy = null;
      CA.Input.setStick(0, 0);
    }
    const action = pressedBy[e.pointerId];
    if (action) {
      delete pressedBy[e.pointerId];
      CA.Input.virtualUp(action);
    }
  }

  function init() {
    const c = CA.Screen.canvas;
    c.addEventListener("pointerdown", onDown, { passive: false });
    c.addEventListener("pointermove", onMove, { passive: false });
    c.addEventListener("pointerup", onUp);
    c.addEventListener("pointercancel", onUp);
    c.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  function setButtons(list) {
    buttons = list.map((b) => (typeof b === "string" ? { action: b } : b));
  }

  function setJoystick(on) {
    stickOn = on;
    if (!on && joy) { joy = null; CA.Input.setStick(0, 0); }
  }

  function setDisabled(action, value) {
    disabled[action] = !!value;
  }

  function setCooldown(action, frac) {
    cooldowns[action] = frac;
  }

  // Ink-style controls: pale wash discs with a brush ring.
  function render(ctx) {
    if (!enabled) return;
    ctx.save();
    if (stickOn) {

    // Joystick (or a faint hint where it usually goes).
    const jx = joy ? joy.ox : EDGE + 70, jy = joy ? joy.oy : CA.Screen.H - EDGE - 70;
    ctx.globalAlpha = joy ? 0.55 : 0.22;
    ctx.fillStyle = CA.Ink.tone(0.6, 0.35);
    ctx.beginPath(); ctx.arc(jx, jy, STICK_RADIUS, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = CA.Ink.tone(0.1);
    ctx.lineWidth = 2;
    ctx.stroke();
    const kx = joy ? jx + Math.max(-1, Math.min(1, (joy.x - jx) / STICK_RADIUS)) * STICK_RADIUS : jx;
    const ky = joy ? jy + Math.max(-1, Math.min(1, (joy.y - jy) / STICK_RADIUS)) * STICK_RADIUS : jy;
    ctx.globalAlpha = joy ? 0.8 : 0.3;
    CA.Ink.blot(ctx, kx, ky, 20, { color: CA.Ink.tone(0.15), seed: "knob" });
    }

    // Buttons.
    for (const b of layout()) {
      const down = CA.Input.down(b.action);
      ctx.globalAlpha = disabled[b.action] ? 0.45 : 1;
      ctx.fillStyle = CA.Ink.tone(down ? 0.35 : 0.85, down ? 0.75 : 0.55);
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();

      // Cooldown: an ink wash that drains clockwise.
      const cd = cooldowns[b.action] || 0;
      if (cd > 0) {
        ctx.fillStyle = CA.Ink.tone(0.2, 0.55);
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.arc(b.x, b.y, b.r, -Math.PI / 2, -Math.PI / 2 + cd * Math.PI * 2);
        ctx.closePath();
        ctx.fill();
      }

      // Brush ring: an almost-closed circle, like an ensō.
      const ring = [];
      for (let i = 0; i <= 14; i++) {
        const a = -1.9 + (i / 14) * Math.PI * 1.85;
        ring.push({ x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r });
      }
      CA.Ink.stroke(ctx, ring, {
        width: 4, seed: "btn" + b.action, alpha: disabled[b.action] ? 0.4 : 0.85,
        color: b.accent ? CA.Ink.accent(b.accent) : CA.Ink.PALETTE.ink,
        taperStart: 0.05, taperEnd: 0.5, dry: 0.4,
      });
      CA.Text.body(ctx, b.label, b.x, b.y + 6, { size: 16, align: "center", alpha: 0.85 });
    }
    ctx.restore();
  }

  return {
    init, setButtons, setCooldown, setDisabled, setJoystick, render,
    get enabled() { return enabled; },
  };
})();
