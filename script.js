(() => {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ============================================================
     CANVAS SETUP  (sparkles + confetti | falling hearts)
  ============================================================ */
  const sparkCanvas = $("#sparkles");
  const petalCanvas = $("#petals");
  const sctx = sparkCanvas.getContext("2d");
  const pctx = petalCanvas.getContext("2d");

  let W = 0, H = 0, DPR = 1;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    for (const c of [sparkCanvas, petalCanvas]) {
      c.width = W * DPR;
      c.height = H * DPR;
      c.getContext("2d").setTransform(DPR, 0, 0, DPR, 0, 0);
    }
  }
  resize();
  addEventListener("resize", resize);

  const rand = (min, max) => min + Math.random() * (max - min);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  /* ---------- classic heart path ---------- */
  function heartPath(ctx, cx, cy, w, h) {
    const t = h * 0.3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + t);
    ctx.bezierCurveTo(cx, cy, cx - w / 2, cy, cx - w / 2, cy + t);
    ctx.bezierCurveTo(cx - w / 2, cy + (h + t) / 2, cx, cy + (h + t) / 1.4, cx, cy + h);
    ctx.bezierCurveTo(cx, cy + (h + t) / 1.4, cx + w / 2, cy + (h + t) / 2, cx + w / 2, cy + t);
    ctx.bezierCurveTo(cx + w / 2, cy, cx, cy, cx, cy + t);
    ctx.closePath();
  }

  /* ============================================================
     FALLING HEART PETALS
  ============================================================ */
  const HEART_COLORS = ["#ff6b9d", "#ff8fb3", "#ffb3c9", "#fe2c55", "#ffd166", "#f9e7a0"];
  const PETAL_COUNT = reduceMotion ? 0 : (W < 500 ? 20 : 32);

  const petals = [];
  for (let i = 0; i < PETAL_COUNT; i++) petals.push(newPetal(true));

  function newPetal(anyY) {
    return {
      x: rand(0, W),
      y: anyY ? rand(-H, H) : rand(-80, -30),
      size: rand(7, 18),
      vy: rand(0.35, 1.1),
      swayAmp: rand(18, 55),
      phase: rand(0, Math.PI * 2),
      swaySpd: rand(0.006, 0.02),
      rot: rand(-0.5, 0.5),
      rotSpd: rand(-0.012, 0.012),
      alpha: rand(0.35, 0.85),
      color: pick(HEART_COLORS),
    };
  }

  function drawPetals() {
    pctx.clearRect(0, 0, W, H);
    for (const p of petals) {
      p.y += p.vy;
      p.phase += p.swaySpd;
      p.rot += p.rotSpd;
      if (p.y > H + 60) Object.assign(p, newPetal(false));

      const x = p.x + Math.sin(p.phase) * p.swayAmp;
      pctx.save();
      pctx.translate(x, p.y);
      pctx.rotate(p.rot + Math.sin(p.phase) * 0.35);
      pctx.globalAlpha = p.alpha;
      pctx.fillStyle = p.color;
      pctx.shadowColor = p.color;
      pctx.shadowBlur = 10;
      heartPath(pctx, 0, 0, p.size, p.size * 1.15);
      pctx.fill();
      pctx.restore();
    }
    requestAnimationFrame(drawPetals);
  }
  requestAnimationFrame(drawPetals);

  /* ============================================================
     SPARKLES + CONFETTI BURST
  ============================================================ */
  const SPARK_COLORS = ["#ffe9a3", "#fffbe6", "#ffd166", "#ff8fb3", "#25f4ee"];
  const SPARKLE_COUNT = reduceMotion ? 0 : (W < 500 ? 45 : 80);

  const sparkles = [];
  for (let i = 0; i < SPARKLE_COUNT; i++) {
    sparkles.push({
      x: rand(0, W),
      y: rand(0, H),
      r: rand(0.6, 2.2),
      base: rand(0.15, 0.6),
      amp: rand(0.2, 0.55),
      ph: rand(0, Math.PI * 2),
      spd: rand(0.01, 0.045),
      color: pick(SPARK_COLORS),
    });
  }

  const confetti = [];

  function burstConfetti() {
    if (reduceMotion) return;
    const cx = W / 2;
    const cy = H * 0.38;
    for (let i = 0; i < 140; i++) {
      const ang = rand(0, Math.PI * 2);
      const spd = rand(3, 13);
      confetti.push({
        x: cx + rand(-40, 40),
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 4,
        g: rand(0.12, 0.26),
        size: rand(4, 9),
        rot: rand(0, Math.PI * 2),
        rotSpd: rand(-0.2, 0.2),
        life: 1,
        decay: rand(0.006, 0.014),
        color: pick([...HEART_COLORS, ...SPARK_COLORS, "#ffffff"]),
        shape: Math.random() < 0.35 ? "heart" : "rect",
      });
    }
  }

  function drawSparkles() {
    sctx.clearRect(0, 0, W, H);

    // twinkling stars
    for (const s of sparkles) {
      s.ph += s.spd;
      const a = s.base + Math.max(0, Math.sin(s.ph)) * s.amp;
      sctx.globalAlpha = a;
      sctx.fillStyle = s.color;
      sctx.shadowColor = s.color;
      sctx.shadowBlur = 8;
      sctx.beginPath();
      sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sctx.fill();
    }

    // confetti pieces
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.vy += c.g;
      c.vx *= 0.99;
      c.x += c.vx;
      c.y += c.vy;
      c.rot += c.rotSpd;
      c.life -= c.decay;

      if (c.life <= 0 || c.y > H + 30) {
        confetti.splice(i, 1);
        continue;
      }

      sctx.save();
      sctx.globalAlpha = Math.min(1, c.life * 1.4);
      sctx.translate(c.x, c.y);
      sctx.rotate(c.rot);
      sctx.fillStyle = c.color;
      sctx.shadowColor = c.color;
      sctx.shadowBlur = 6;
      if (c.shape === "heart") {
        heartPath(sctx, 0, 0, c.size, c.size * 1.15);
        sctx.fill();
      } else {
        sctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
      }
      sctx.restore();
    }

    requestAnimationFrame(drawSparkles);
  }
  requestAnimationFrame(drawSparkles);

  /* ============================================================
     ENVELOPE OPEN SEQUENCE
  ============================================================ */
  const screen = $("#envelopeScreen");
  const envelope = $("#envelope");
  const invite = $("#invite");
  let opened = false;

  envelope.addEventListener("click", () => {
    if (opened) return;
    opened = true;

    envelope.classList.add("envelope-open");

    setTimeout(burstConfetti, 1250); // hearts fly as the letter rises 💥

    setTimeout(() => screen.classList.add("fade-out"), 1750);

    setTimeout(() => {
      screen.remove();
      invite.classList.add("shown");
      burstConfetti(); // welcome celebration
    }, 2400);
  });
})();
