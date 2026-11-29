// Layered misty mountains: the signature image of the game.
//
//   const layers = CA.Ink.buildMountains({ seed, count, ... })
//   CA.Ink.drawMountains(ctx, layers, cameraX)
//
// Each layer is a cached image. Back layers are pale and move little; front
// layers are dark and move more (parallax). Each ridge is a wash that is dark
// at the top and fades into mist at the foot, plus a broken brush outline
// and a few texture strokes on the slopes.
CA.Ink = CA.Ink || {};

(function () {
  const lerp = (a, b, t) => a + (b - a) * t;

  function buildMountains(opts) {
    const o = Object.assign({
      seed: "mountains",
      count: 5,
      top: 0.40,      // foot line of the back layer (fraction of screen height)
      bottom: 0.86,   // foot line of the front layer
      // Same as the screen, so drawLayer can use its fast 1:1 path.
      resolution: CA.Screen.pixelScale,
      peakBack: null,   // tallest peak of the back / front layer, logical
      peakFront: null,  // units (default: a fraction of the screen height)
    }, opts);
    const W = CA.Screen.W, H = CA.Screen.H;
    const rng = CA.Rng.create(o.seed);
    const layers = [];

    for (let i = 0; i < o.count; i++) {
      const d = o.count === 1 ? 1 : i / (o.count - 1); // 0 = back, 1 = front
      const parallax = lerp(0.04, 0.35, d);
      const margin = Math.ceil(parallax * W * 0.5) + 40;
      const baseY = H * lerp(o.top, o.bottom, d);
      const maxH = lerp(o.peakBack || H * 0.34, o.peakFront || H * 0.20, d);
      const tone = lerp(0.74, 0.12, d); // 0 ink, 1 paper
      const layerSeed = o.seed + ":" + i;
      // Brush marks scale with the mountains, so small, far ranges don't get
      // huge strokes.
      const brush = Math.max(0.35, Math.min(1.2, maxH / 150));

      // Ridge = the highest of several pointy peaks, plus gentle noise.
      const peaks = [];
      const nPeaks = rng.int(3, 6);
      for (let p = 0; p < nPeaks; p++) {
        const w = rng.range(90, 260) * lerp(1.3, 0.9, d);
        peaks.push({
          x: rng.range(-margin, W + margin),
          h: maxH * rng.range(0.35, 1),
          // Different slope on each side: real peaks are lopsided.
          wl: w * rng.range(0.6, 1.4),
          wr: w * rng.range(0.6, 1.4),
          sharp: rng.range(1.2, 2.2),
        });
      }
      const hillNoise = CA.Ink.noise1D(rng, 12);
      // Small bumps and crags; stronger high up, so peaks look rocky and
      // the feet stay soft.
      const cragNoise = CA.Ink.noise1D(rng, 90);
      const x0 = -margin, x1 = W + margin;
      const ridge = [];
      let minY = baseY;
      for (let x = x0; x <= x1; x += 6) {
        let h = 0;
        for (const p of peaks) {
          const u = Math.abs(x - p.x) / (x < p.x ? p.wl : p.wr);
          if (u < 1) h = Math.max(h, p.h * Math.pow(1 - u, p.sharp));
        }
        const k = (x - x0) / (x1 - x0);
        h += maxH * 0.12 * hillNoise(k);
        h += maxH * 0.07 * (cragNoise(k) - 0.5) * (0.3 + h / maxH);
        const y = baseY - h;
        ridge.push({ x, y });
        if (y < minY) minY = y;
      }

      const top = Math.floor(minY - 20);
      const layer = CA.Ink.makeLayer(x0, top, x1 - x0, H - top, (ctx) => {
        const lr = CA.Rng.create(layerSeed);

        // 1. The wash: ink at the ridge, fading to nothing toward the foot.
        const g = ctx.createLinearGradient(0, minY, 0, baseY + 30);
        g.addColorStop(0, CA.Ink.tone(tone, 0.92));
        g.addColorStop(0.55, CA.Ink.tone(tone, 0.55));
        g.addColorStop(1, CA.Ink.tone(tone, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x0, H);
        for (const p of ridge) ctx.lineTo(p.x, p.y);
        ctx.lineTo(x1, H);
        ctx.closePath();
        ctx.fill();

        // 2. Texture strokes running down the slopes (front layers only).
        if (d > 0.3) {
          const nTex = Math.round(lerp(10, 40, d));
          for (let k = 0; k < nTex; k++) {
            const p = ridge[lr.int(0, ridge.length - 1)];
            if (baseY - p.y < maxH * 0.25) continue; // only on real slopes
            const len = lr.range(18, 60) * lerp(0.7, 1.2, d) * brush;
            const dir = lr.next() < 0.5 ? -1 : 1;
            CA.Ink.stroke(ctx, [
              { x: p.x, y: p.y + 4 },
              { x: p.x + dir * len * 0.3, y: p.y + len * 0.5 },
              { x: p.x + dir * len * 0.45, y: p.y + len },
            ], {
              width: lr.range(2, 5) * lerp(0.8, 1.4, d) * brush,
              color: CA.Ink.tone(Math.max(0, tone - 0.1)),
              alpha: lr.range(0.12, 0.28),
              seed: lr.int(1, 1e9),
              taperStart: 0.05, taperEnd: 0.7, dry: 0,
            });
          }
        }

        // 3. Broken brush outline along the ridge: a few strokes with gaps.
        let k = 0;
        while (k < ridge.length - 4) {
          const len = lr.int(25, 70);
          const end = Math.min(ridge.length - 1, k + len);
          const pts = [];
          for (let j = k; j <= end; j += 3) pts.push(ridge[j]);
          if (pts.length >= 2) {
            CA.Ink.stroke(ctx, pts, {
              width: lerp(2.2, 6, d) * lr.range(0.8, 1.2) * Math.max(0.6, brush),
              color: CA.Ink.tone(Math.max(0, tone - 0.18)),
              alpha: lerp(0.5, 0.95, d),
              seed: lr.int(1, 1e9),
              taperStart: 0.1, taperEnd: 0.3,
              wobble: 0.05, dry: 0.35, smooth: false,
            });
          }
          k = end + lr.int(2, 14); // the gap
        }

        // 4. Mist: soft, wide, paper-coloured clouds over the foot.
        if (i < o.count - 1) {
          const nMist = 7;
          for (let m = 0; m < nMist; m++) {
            const mx = lerp(x0, x1, (m + lr.range(0, 1)) / nMist);
            const my = baseY - lr.range(-10, maxH * 0.25);
            const rx = lr.range(160, 340), ry = lr.range(18, 40);
            ctx.save();
            ctx.translate(mx, my);
            ctx.scale(1, ry / rx);
            const mg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
            mg.addColorStop(0, "rgba(240,234,220,0.75)");
            mg.addColorStop(1, "rgba(240,234,220,0)");
            ctx.fillStyle = mg;
            ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
            ctx.restore();
          }
        }
      }, { resolution: o.resolution });

      layer.parallax = parallax;
      layers.push(layer);
    }
    return layers;
  }

  // cameraX: how far the camera is from the centre, in logical units.
  function drawMountains(ctx, layers, cameraX) {
    for (const layer of layers) {
      CA.Ink.drawLayer(ctx, layer, -(cameraX || 0) * layer.parallax, 0);
    }
  }

  CA.Ink.buildMountains = buildMountains;
  CA.Ink.drawMountains = drawMountains;
})();
