(() => {
  "use strict";

  /* ========================================================================
     1. Utilities & Canvas Helpers
     ======================================================================== */

  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => min + Math.random() * (max - min);
  const randInt = (min, max) => Math.floor(rand(min, max + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const TAU = Math.PI * 2;
  const DPR = () => Math.min(window.devicePixelRatio || 1, 2);

  function sizeCanvas(canvas, ctx) {
    const dpr = DPR();
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { width, height, dpr };
  }

  /* ========================================================================
     2. Ambient Background Particles (Warm -> Rewind Upward -> Festive)
     ======================================================================== */

  const AmbientParticles = (() => {
    const canvas = document.getElementById("ambient-canvas");
    const ctx = canvas.getContext("2d");
    let width = window.innerWidth;
    let height = window.innerHeight;
    let mode = "warm"; // "warm" | "rewind" | "celebrate"
    let rewindBlend = 0; // 0 = warm, 1 = rewind
    let lastTime = performance.now();

    const COUNT = 56;
    const particles = [];

    function createParticle(randomY = true) {
      return {
        x: rand(0, width),
        y: randomY ? rand(0, height) : height + rand(10, 80),
        r: rand(0.9, 2.5),
        alpha: rand(0.14, 0.56),
        vx: rand(-8, 8),
        vy: rand(-12, -4),
        phase: rand(0, TAU),
        twinkleSpeed: rand(0.9, 2.2),
        warmTint: Math.random() > 0.3 ? [242, 223, 192] : [216, 179, 124],
        rewindTint: Math.random() > 0.35 ? [232, 186, 122] : [188, 134, 78],
      };
    }

    function init() {
      const dims = sizeCanvas(canvas, ctx);
      width = dims.width;
      height = dims.height;
      particles.length = 0;
      for (let i = 0; i < COUNT; i++) {
        particles.push(createParticle(true));
      }
      requestAnimationFrame(loop);
    }

    function resize() {
      const dims = sizeCanvas(canvas, ctx);
      width = dims.width;
      height = dims.height;
    }

    function setMode(nextMode) {
      mode = nextMode;
    }

    function loop(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const targetBlend = mode === "rewind" ? 1 : 0;
      rewindBlend += (targetBlend - rewindBlend) * Math.min(1, dt * 2.2);

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += p.twinkleSpeed * dt;

        // In "rewind" mode, particles rise noticeably upward like drifting embers/time motes
        const speedBoost = 1 + rewindBlend * 4.8;
        const sway = Math.sin(p.phase) * (8 - rewindBlend * 4);
        p.x += (p.vx * (1 - rewindBlend * 0.65) + sway) * dt;
        p.y += p.vy * speedBoost * dt;

        if (p.y < -20) {
          p.y = height + rand(10, 40);
          p.x = rand(0, width);
        }
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;

        const twinkle = 0.62 + 0.38 * Math.sin(p.phase * 1.4);
        const r = Math.round(lerp(p.warmTint[0], p.rewindTint[0], rewindBlend));
        const g = Math.round(lerp(p.warmTint[1], p.rewindTint[1], rewindBlend));
        const b = Math.round(lerp(p.warmTint[2], p.rewindTint[2], rewindBlend));
        const alpha = p.alpha * twinkle * (mode === "celebrate" ? 1.18 : 1);

        // Subtle vertical trail in rewind mode
        if (rewindBlend > 0.12) {
          const trailLen = p.r * 9 * rewindBlend;
          const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + trailLen);
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha * 0.65})`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = p.r * 0.9;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x, p.y + trailLen);
          ctx.stroke();
        }

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fill();
      }

      requestAnimationFrame(loop);
    }

    return { init, resize, setMode };
  })();

  /* ========================================================================
     3. Foreground FX System (Sparkles + 10-Second Celebration Engine)
     ======================================================================== */

  const FxEngine = (() => {
    const canvas = document.getElementById("fx-canvas");
    const ctx = canvas.getContext("2d");
    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = null;
    let lastTime = 0;

    const sparkles = [];
    const confetti = [];
    const balloons = [];
    const rockets = [];
    const fireworkSparks = [];

    let celebrating = false;
    let celebrationEndTime = 0;
    let nextBalloonTime = 0;
    let nextPopperTime = 0;
    let nextFireworkTime = 0;
    let nextConfettiTime = 0;
    let popperSide = 0;

    const LUXURY_COLORS = [
      "#F2DFC0",
      "#D8B37C",
      "#C83249",
      "#962032",
      "#FDF7EE",
      "#E5B278",
      "#D46A7E",
    ];

    const BALLOON_PALETTES = [
      { main: "#A82438", hi: "#E06378", dark: "#63101D" },
      { main: "#D8B37C", hi: "#F7E7C8", dark: "#96703A" },
      { main: "#F2DFC0", hi: "#FFFFFF", dark: "#C7AA7C" },
      { main: "#861A2C", hi: "#C9485E", dark: "#4A0B15" },
      { main: "#C98C62", hi: "#F3CCA9", dark: "#865432" },
    ];

    function init() {
      const dims = sizeCanvas(canvas, ctx);
      width = dims.width;
      height = dims.height;
    }

    function resize() {
      const dims = sizeCanvas(canvas, ctx);
      width = dims.width;
      height = dims.height;
    }

    function ensureRunning() {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    }

    /* --- Gift / UI Sparkles --- */
    function emitSparkles(x, y, count = 24, spread = 1) {
      for (let i = 0; i < count; i++) {
        const angle = rand(0, TAU);
        const speed = rand(65, 240) * spread;
        sparkles.push({
          x: x + rand(-14, 14),
          y: y + rand(-14, 14),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - rand(20, 75),
          size: rand(2, 5.2),
          life: 0,
          maxLife: rand(0.55, 1.05),
          color: pick(["#F7E8CC", "#D8B37C", "#FDF7EE", "#D9455D"]),
          star: Math.random() > 0.45,
          rot: rand(0, TAU),
          vrot: rand(-5, 5),
        });
      }
      ensureRunning();
    }

    /* --- Celebration Spawners (10-second active window) --- */
    function spawnBalloon(fromBottom = true) {
      const pal = pick(BALLOON_PALETTES);
      const radiusX = rand(18, 28);
      const radiusY = radiusX * rand(1.18, 1.28);
      balloons.push({
        x: rand(radiusX + 16, width - radiusX - 16),
        y: fromBottom ? height + radiusY + rand(15, 75) : rand(height * 0.55, height + 30),
        rx: radiusX,
        ry: radiusY,
        vy: -rand(78, 138),
        swayAmp: rand(16, 36),
        swayFreq: rand(1.1, 2.2),
        phase: rand(0, TAU),
        palette: pal,
        alpha: 1,
        stringLen: rand(52, 76),
      });
    }

    function spawnPopperBurst(side) {
      // side: 0 = bottom-left, 1 = bottom-right
      const originX = side === 0 ? width * 0.06 : width * 0.94;
      const originY = height * 0.94;
      const baseAngle = side === 0 ? -Math.PI * 0.32 : -Math.PI * 0.68;

      const pieces = 38;
      for (let i = 0; i < pieces; i++) {
        const angle = baseAngle + rand(-0.42, 0.42);
        const speed = rand(360, 780);
        confetti.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          w: rand(6, 12),
          h: rand(3.5, 6.5),
          color: pick(LUXURY_COLORS),
          rot: rand(0, TAU),
          vrot: rand(-9, 9),
          tilt: rand(0, TAU),
          vtilt: rand(6, 13),
          drag: rand(0.972, 0.986),
          gravity: rand(260, 380),
          life: 0,
          maxLife: rand(2.6, 4.2),
          shape: Math.random() > 0.25 ? "ribbon" : "diamond",
        });
      }

      // Flash sparkles at cannon mouth
      emitSparkles(originX, originY - 12, 16, 1.15);
    }

    function spawnConfettiRain(count = 10) {
      for (let i = 0; i < count; i++) {
        confetti.push({
          x: rand(0, width),
          y: rand(-30, -6),
          vx: rand(-45, 45),
          vy: rand(65, 165),
          w: rand(6, 11),
          h: rand(3.5, 6.5),
          color: pick(LUXURY_COLORS),
          rot: rand(0, TAU),
          vrot: rand(-6, 6),
          tilt: rand(0, TAU),
          vtilt: rand(5, 10),
          drag: 0.994,
          gravity: rand(42, 85),
          life: 0,
          maxLife: rand(3.8, 5.6),
          shape: Math.random() > 0.3 ? "ribbon" : "diamond",
        });
      }
    }

    function spawnFireworkRocket() {
      const startX = rand(width * 0.14, width * 0.86);
      const targetY = rand(height * 0.12, height * 0.44);
      rockets.push({
        x: startX,
        y: height + 12,
        vx: rand(-38, 38),
        vy: -rand(520, 720),
        targetY,
        color: pick(["#F6E4C0", "#E8B974", "#DF4660", "#FDF7EE", "#F0A97A"]),
        trail: [],
      });
    }

    function detonateFirework(x, y, baseColor) {
      const count = randInt(44, 64);
      const accent = pick(["#FDF7EE", "#F2DFC0", "#D8B37C", "#E04762"]);
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * TAU + rand(-0.08, 0.08);
        const speed = rand(75, 275);
        fireworkSparks.push({
          x,
          y,
          px: x,
          py: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: i % 3 === 0 ? accent : baseColor,
          size: rand(1.6, 3.1),
          life: 0,
          maxLife: rand(0.95, 1.65),
          drag: rand(0.955, 0.972),
          gravity: 135,
          twinkle: Math.random() > 0.45,
        });
      }
    }

    function startCelebration(durationMs = 10000) {
      const now = performance.now();
      celebrating = true;
      celebrationEndTime = now + durationMs;

      // Immediate opening salvo
      spawnPopperBurst(0);
      spawnPopperBurst(1);
      spawnConfettiRain(26);
      for (let i = 0; i < 6; i++) {
        spawnBalloon(true);
      }
      spawnFireworkRocket();
      setTimeout(() => {
        if (performance.now() < celebrationEndTime) {
          spawnFireworkRocket();
        }
      }, 280);

      nextBalloonTime = now + 520;
      nextPopperTime = now + 1550;
      nextFireworkTime = now + 780;
      nextConfettiTime = now + 220;

      ensureRunning();
    }

    function drawFourPointStar(cx, cy, r) {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rad = i % 2 === 0 ? r : r * 0.34;
        const a = (i * Math.PI) / 4;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }

    function drawBalloon(b, nowSec) {
      const swayX = Math.sin(nowSec * b.swayFreq + b.phase) * b.swayAmp;
      const bx = b.x + swayX;
      const by = b.y;

      ctx.save();
      ctx.globalAlpha = b.alpha;

      // Flowing string
      ctx.strokeStyle = "rgba(242, 223, 192, 0.52)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(bx, by + b.ry + 3);
      ctx.bezierCurveTo(
        bx - swayX * 0.25 - 8,
        by + b.ry + b.stringLen * 0.35,
        bx + swayX * 0.25 + 8,
        by + b.ry + b.stringLen * 0.7,
        bx - swayX * 0.15,
        by + b.ry + b.stringLen
      );
      ctx.stroke();

      // Knot
      ctx.fillStyle = b.palette.dark;
      ctx.beginPath();
      ctx.moveTo(bx - 3.5, by + b.ry + 3.5);
      ctx.lineTo(bx + 3.5, by + b.ry + 3.5);
      ctx.lineTo(bx, by + b.ry - 1);
      ctx.closePath();
      ctx.fill();

      // Balloon body with 3D radial shading
      const grad = ctx.createRadialGradient(
        bx - b.rx * 0.34,
        by - b.ry * 0.32,
        b.rx * 0.1,
        bx,
        by,
        b.ry * 1.1
      );
      grad.addColorStop(0, b.palette.hi);
      grad.addColorStop(0.45, b.palette.main);
      grad.addColorStop(1, b.palette.dark);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(bx, by, b.rx, b.ry, 0, 0, TAU);
      ctx.fill();

      // Crisp highlight arc
      ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
      ctx.beginPath();
      ctx.ellipse(
        bx - b.rx * 0.35,
        by - b.ry * 0.32,
        b.rx * 0.17,
        b.ry * 0.3,
        -0.42,
        0,
        TAU
      );
      ctx.fill();

      ctx.restore();
    }

    function loop(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const nowSec = now / 1000;

      ctx.clearRect(0, 0, width, height);

      // Active 10-second celebration spawning
      if (celebrating) {
        if (now < celebrationEndTime) {
          if (now >= nextBalloonTime) {
            spawnBalloon(true);
            if (Math.random() > 0.55) spawnBalloon(true);
            nextBalloonTime = now + rand(480, 820);
          }
          if (now >= nextPopperTime) {
            spawnPopperBurst(popperSide);
            popperSide = 1 - popperSide;
            nextPopperTime = now + rand(1350, 1950);
          }
          if (now >= nextFireworkTime) {
            spawnFireworkRocket();
            nextFireworkTime = now + rand(620, 1080);
          }
          if (now >= nextConfettiTime) {
            spawnConfettiRain(randInt(4, 7));
            nextConfettiTime = now + rand(180, 310);
          }
        } else {
          celebrating = false;
        }
      }

      const afterCelebration = !celebrating && celebrationEndTime > 0;

      // 1. Update & Draw Balloons
      for (let i = balloons.length - 1; i >= 0; i--) {
        const b = balloons[i];
        b.y += b.vy * dt;
        if (afterCelebration) {
          b.alpha -= dt * 0.42;
        }
        if (b.y + b.ry + b.stringLen < -30 || b.alpha <= 0.01) {
          balloons.splice(i, 1);
          continue;
        }
        drawBalloon(b, nowSec);
      }

      // 2. Update & Draw Firework Rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx * dt;
        r.y += r.vy * dt;
        r.vy += 290 * dt;

        // Draw rocket tail
        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          const frac = (t + 1) / r.trail.length;
          ctx.fillStyle = `rgba(246, 228, 192, ${frac * 0.65})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, frac * 2.3, 0, TAU);
          ctx.fill();
        }

        if (r.y <= r.targetY || r.vy >= -40) {
          detonateFirework(r.x, r.y, r.color);
          rockets.splice(i, 1);
        }
      }

      // 3. Update & Draw Firework Sparks
      for (let i = fireworkSparks.length - 1; i >= 0; i--) {
        const s = fireworkSparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          fireworkSparks.splice(i, 1);
          continue;
        }

        s.px = s.x;
        s.py = s.y;
        const dragPow = Math.pow(s.drag, dt * 60);
        s.vx *= dragPow;
        s.vy = s.vy * dragPow + s.gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const progress = s.life / s.maxLife;
        let alpha = 1 - easeInOutCubic(progress);
        if (s.twinkle && Math.sin(nowSec * 36 + i) < 0) {
          alpha *= 0.45;
        }

        ctx.save();
        ctx.globalAlpha = clamp(alpha, 0, 1);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.size;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s.px, s.py);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Update & Draw Confetti
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.life += dt;
        if (c.life >= c.maxLife || c.y > height + 40) {
          confetti.splice(i, 1);
          continue;
        }

        const dragPow = Math.pow(c.drag, dt * 60);
        c.vx *= dragPow;
        c.vy = c.vy * dragPow + c.gravity * dt;
        c.x += (c.vx + Math.sin(c.tilt) * 28) * dt;
        c.y += c.vy * dt;
        c.rot += c.vrot * dt;
        c.tilt += c.vtilt * dt;

        const fadeStart = c.maxLife * 0.72;
        const alpha =
          c.life > fadeStart
            ? clamp(1 - (c.life - fadeStart) / (c.maxLife - fadeStart), 0, 1)
            : 1;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.scale(1, Math.cos(c.tilt));
        ctx.fillStyle = c.color;

        if (c.shape === "diamond") {
          ctx.beginPath();
          ctx.moveTo(0, -c.w * 0.55);
          ctx.lineTo(c.h * 0.65, 0);
          ctx.lineTo(0, c.w * 0.55);
          ctx.lineTo(-c.h * 0.65, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        }
        ctx.restore();
      }

      // 5. Update & Draw Sparkles
      for (let i = sparkles.length - 1; i >= 0; i--) {
        const sp = sparkles[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          sparkles.splice(i, 1);
          continue;
        }

        const dragPow = Math.pow(0.95, dt * 60);
        sp.vx *= dragPow;
        sp.vy = sp.vy * dragPow + 210 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.rot += sp.vrot * dt;

        const progress = sp.life / sp.maxLife;
        const alpha = 1 - progress * progress;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.rot);
        ctx.fillStyle = sp.color;
        if (sp.star) {
          drawFourPointStar(0, 0, sp.size * (1.2 - progress * 0.4));
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, sp.size * 0.6, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }

      const hasWork =
        celebrating ||
        sparkles.length > 0 ||
        confetti.length > 0 ||
        balloons.length > 0 ||
        rockets.length > 0 ||
        fireworkSparks.length > 0;

      if (hasWork) {
        rafId = requestAnimationFrame(loop);
      } else {
        rafId = null;
      }
    }

    return { init, resize, emitSparkles, startCelebration };
  })();

  /* ========================================================================
     4. Stage Navigation Controller
     ======================================================================== */

  const stages = {
    1: document.getElementById("stage-1"),
    2: document.getElementById("stage-2"),
    3: document.getElementById("stage-3"),
    4: document.getElementById("stage-4"),
    5: document.getElementById("stage-5"),
    6: document.getElementById("stage-6"),
  };

  let activeStageNum = 1;
  let isTransitioning = false;

  function goToStage(nextNum, onEnter) {
    if (isTransitioning || nextNum === activeStageNum) return;
    isTransitioning = true;

    const currentEl = stages[activeStageNum];
    const nextEl = stages[nextNum];

    currentEl.classList.add("stage--exiting");
    currentEl.classList.remove("stage--active");

    setTimeout(() => {
      currentEl.hidden = true;
      currentEl.classList.remove("stage--exiting");

      nextEl.hidden = false;
      window.scrollTo({ top: 0, behavior: "instant" });

      // Double rAF guarantees smooth CSS transition from initial state
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          nextEl.classList.add("stage--active");
          activeStageNum = nextNum;
          isTransitioning = false;
          if (typeof onEnter === "function") {
            onEnter();
          }
        });
      });
    }, 560);
  }

  /* ========================================================================
     5. Stage 1: Small Gift (3 Taps)
     ======================================================================== */

  function initStage1() {
    const btn = document.getElementById("small-gift-btn");
    const dots = Array.from(document.querySelectorAll("#stage1-dots .dot"));
    const hint = document.getElementById("stage1-hint");
    let taps = 0;
    const REQUIRED_TAPS = 3;
    let locked = false;

    btn.addEventListener("click", () => {
      if (locked) return;

      taps += 1;
      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.44;

      if (dots[taps - 1]) {
        dots[taps - 1].classList.add("is-filled");
      }

      // Retrigger elastic squash & stretch
      btn.classList.remove("is-bouncing");
      void btn.offsetWidth;
      btn.classList.add("is-bouncing");

      FxEngine.emitSparkles(cx, cy, taps === REQUIRED_TAPS ? 42 : 18, taps === REQUIRED_TAPS ? 1.3 : 0.9);

      if (taps >= REQUIRED_TAPS) {
        locked = true;
        hint.style.opacity = "0";
        setTimeout(() => {
          btn.classList.remove("is-bouncing");
          btn.classList.add("is-opening");
          FxEngine.emitSparkles(cx, cy - 10, 48, 1.45);
          setTimeout(() => {
            goToStage(2);
          }, 720);
        }, 210);
      }
    });
  }

  /* ========================================================================
     6. Stage 2: Question "Выбери дату"
     ======================================================================== */

  function initStage2() {
    const buttons = Array.from(document.querySelectorAll("#date-options .option-btn"));
    const feedback = document.getElementById("date-feedback");
    const nextWrap = document.getElementById("date-next-wrap");
    const nextBtn = document.getElementById("date-next-btn");
    let solved = false;

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (solved) return;
        const isCorrect = btn.dataset.correct === "true";

        if (isCorrect) {
          solved = true;
          btn.classList.add("is-correct");
          buttons.forEach((other) => {
            if (other !== btn) other.classList.add("is-dimmed");
          });

          feedback.textContent = "";
          feedback.classList.remove("is-visible");
          nextWrap.classList.add("is-visible");

          const rect = btn.getBoundingClientRect();
          FxEngine.emitSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, 24, 0.95);
        } else {
          btn.classList.remove("is-wrong");
          void btn.offsetWidth;
          btn.classList.add("is-wrong");

          feedback.textContent = "Попробуй ещё раз";
          feedback.classList.add("is-visible");
        }
      });
    });

    nextBtn.addEventListener("click", () => {
      goToStage(3);
    });
  }

  /* ========================================================================
     7. Stage 3: Question "У кого сегодня день рождения?"
     ======================================================================== */

  function initStage3() {
    const buttons = Array.from(document.querySelectorAll("#birthday-options .option-btn"));
    const feedback = document.getElementById("birthday-feedback");
    let solved = false;

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (solved) return;
        const type = btn.dataset.type;

        if (type === "correct") {
          solved = true;
          btn.classList.add("is-correct");
          buttons.forEach((other) => {
            if (other !== btn) other.classList.add("is-dimmed");
          });

          feedback.textContent = "";
          feedback.classList.remove("is-visible", "is-car-note");

          const rect = btn.getBoundingClientRect();
          FxEngine.emitSparkles(rect.left + rect.width / 2, rect.top + rect.height / 2, 28, 1.05);

          setTimeout(() => {
            goToStage(4);
          }, 680);
        } else if (type === "car") {
          btn.classList.remove("is-car", "is-wrong");
          void btn.offsetWidth;
          btn.classList.add("is-car");

          feedback.textContent = "Я тоже хочу, ответ то дай";
          feedback.classList.add("is-visible", "is-car-note");
        } else {
          btn.classList.remove("is-wrong", "is-car");
          void btn.offsetWidth;
          btn.classList.add("is-wrong");

          feedback.textContent = "Попробуй ещё раз";
          feedback.classList.remove("is-car-note");
          feedback.classList.add("is-visible");
        }
      });
    });
  }

  /* ========================================================================
     8. Stage 4: Large Gift (5 Taps, Lid Cracks on Taps 3 & 4)
     ======================================================================== */

  function initStage4() {
    const btn = document.getElementById("large-gift-btn");
    const dots = Array.from(document.querySelectorAll("#stage4-dots .dot"));
    const hint = document.getElementById("stage4-hint");
    let taps = 0;
    const REQUIRED_TAPS = 5;
    let locked = false;

    btn.addEventListener("click", () => {
      if (locked) return;

      taps += 1;
      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height * 0.42;

      if (dots[taps - 1]) {
        dots[taps - 1].classList.add("is-filled");
      }

      btn.classList.remove("is-bouncing");
      void btn.offsetWidth;
      btn.classList.add("is-bouncing");

      if (taps === 3) {
        btn.classList.add("is-cracked-1");
      } else if (taps === 4) {
        btn.classList.remove("is-cracked-1");
        btn.classList.add("is-cracked-2");
      }

      const intensity = 0.85 + taps * 0.14;
      FxEngine.emitSparkles(cx, cy, 16 + taps * 5, intensity);

      if (taps >= REQUIRED_TAPS) {
        locked = true;
        hint.style.opacity = "0";
        setTimeout(() => {
          btn.classList.remove("is-bouncing", "is-cracked-1", "is-cracked-2");
          btn.classList.add("is-opening");
          FxEngine.emitSparkles(cx, cy - 16, 62, 1.6);

          setTimeout(() => {
            goToStage(5, () => {
              Stage5WheelClock.start();
            });
          }, 760);
        }, 210);
      }
    });
  }

  /* ========================================================================
     9. Stage 5: Wheel of Fortune -> Reverse -> Vintage Clock -> Shatter
     ======================================================================== */

  const Stage5WheelClock = (() => {
    const canvas = document.getElementById("wheel-clock-canvas");
    const ctx = canvas.getContext("2d");
    const spinBtn = document.getElementById("spin-wheel-btn");
    const actionWrap = document.querySelector(".stage5-action");
    const captionEl = document.getElementById("stage5-caption");

    let width = window.innerWidth;
    let height = window.innerHeight;
    let cx = width / 2;
    let cy = height / 2;
    let radius = 180;

    let rafId = null;
    let running = false;
    let lastTime = 0;

    // 6 sectors of 60 deg (TAU / 6), alternating 3 items twice
    const SECTORS = [
      { id: "bouquet", label: "Букет цветов", bg1: "#421B25", bg2: "#260F15" },
      { id: "mercedes", label: "Mercedes", bg1: "#2A1F24", bg2: "#161013" },
      { id: "cake", label: "Торт", bg1: "#4C2029", bg2: "#2B1117" },
      { id: "bouquet", label: "Букет цветов", bg1: "#3D1923", bg2: "#220D13" },
      { id: "mercedes", label: "Mercedes", bg1: "#291E23", bg2: "#150F12" },
      { id: "cake", label: "Торт", bg1: "#4A1F28", bg2: "#281016" },
    ];
    const SLICE = TAU / SECTORS.length;

    // Phase state machine:
    // "idle" -> "spin_forward" -> "reverse_accel" -> "morph_to_clock" -> "clock_rewind" -> "clock_shatter" -> "done"
    let phase = "idle";
    let phaseTime = 0;

    // Wheel kinematics
    let wheelAngle = -0.35;
    let wheelStartAngle = -0.35;
    let wheelTargetAngle = 0;
    let wheelAngularVel = 0;
    let pointerDeflect = 0;
    let lastPegIndex = -1;

    // Clock kinematics
    let minuteAngle = -Math.PI * 0.25;
    let hourAngle = -Math.PI * 0.85;
    let secondAngle = 0;
    let morphProgress = 0;
    let crackProgress = 0;
    let crackFlash = 0;
    let clockShakeX = 0;
    let clockShakeY = 0;

    // Shatter state
    let clockSnapshot = null;
    let snapshotLogicalSize = 0;
    let shards = [];
    let splinters = [];
    let cracks = [];
    let shatterFlash = 0;

    function computeLayout() {
      const dims = sizeCanvas(canvas, ctx);
      width = dims.width;
      height = dims.height;
      cx = width / 2;
      cy = height * 0.485;
      radius = clamp(Math.min(width * 0.41, height * 0.305), 118, 214);
    }

    function resize() {
      if (!running) return;
      computeLayout();
    }

    /* --- Vector Sector Illustrations (Zero Emojis) --- */

    function drawBouquetIcon(c, scale) {
      c.save();
      c.scale(scale, scale);

      // Wrapping paper cone (ivory/champagne luxury paper)
      const wrapGrad = c.createLinearGradient(-16, -4, 16, 26);
      wrapGrad.addColorStop(0, "#F5E7CE");
      wrapGrad.addColorStop(0.55, "#DEC397");
      wrapGrad.addColorStop(1, "#B8935B");
      c.fillStyle = wrapGrad;
      c.beginPath();
      c.moveTo(-17, -5);
      c.lineTo(17, -5);
      c.lineTo(3, 27);
      c.lineTo(-3, 27);
      c.closePath();
      c.fill();

      // Inner dark paper fold
      c.fillStyle = "#5D202C";
      c.beginPath();
      c.moveTo(-15, -5);
      c.lineTo(0, -14);
      c.lineTo(15, -5);
      c.lineTo(0, 4);
      c.closePath();
      c.fill();

      // Botanical leaves
      c.fillStyle = "#3E6B4F";
      const leafCoords = [
        [-15, -10, -0.7],
        [15, -10, 0.7],
        [-9, -18, -0.35],
        [9, -18, 0.35],
      ];
      for (const [lx, ly, lr] of leafCoords) {
        c.save();
        c.translate(lx, ly);
        c.rotate(lr);
        c.beginPath();
        c.ellipse(0, 0, 4.5, 9.5, 0, 0, TAU);
        c.fill();
        c.restore();
      }

      // Layered Roses
      const roses = [
        { x: -10, y: -9, r: 6.4, main: "#B5253C", hi: "#E87084" },
        { x: 10, y: -9, r: 6.4, main: "#A31E34", hi: "#DC6075" },
        { x: -5, y: -17, r: 6.2, main: "#DF6F7E", hi: "#FAD1D7" },
        { x: 6, y: -16, r: 6.0, main: "#F3DEC5", hi: "#FFFFFF" },
        { x: 0, y: -10, r: 7.4, main: "#C82A43", hi: "#F28B9C" },
      ];
      for (const rose of roses) {
        c.fillStyle = rose.main;
        c.beginPath();
        c.arc(rose.x, rose.y, rose.r, 0, TAU);
        c.fill();

        // Spiral petal highlight
        c.strokeStyle = rose.hi;
        c.lineWidth = 1.3;
        c.beginPath();
        c.arc(rose.x, rose.y, rose.r * 0.56, 0.3, Math.PI * 1.65);
        c.stroke();

        c.fillStyle = rose.hi;
        c.beginPath();
        c.arc(rose.x, rose.y, rose.r * 0.22, 0, TAU);
        c.fill();
      }

      // Gold ribbon tie around cone waist
      c.fillStyle = "#962032";
      c.fillRect(-7.5, 9, 15, 4.2);
      c.strokeStyle = "#F2DFC0";
      c.lineWidth = 0.9;
      c.strokeRect(-7.5, 9, 15, 4.2);

      // Tiny ribbon bow loops
      c.beginPath();
      c.ellipse(-6, 11, 3.6, 2.2, -0.3, 0, TAU);
      c.ellipse(6, 11, 3.6, 2.2, 0.3, 0, TAU);
      c.fillStyle = "#B8293E";
      c.fill();

      c.restore();
    }

    function drawMercedesIcon(c, scale) {
      c.save();
      c.scale(scale, scale);

      // 1. Luxury metallic three-pointed emblem (top half)
      c.save();
      c.translate(0, -10);
      const emR = 13.5;

      const ringGrad = c.createLinearGradient(-emR, -emR, emR, emR);
      ringGrad.addColorStop(0, "#FFF7E6");
      ringGrad.addColorStop(0.5, "#D8B37C");
      ringGrad.addColorStop(1, "#9B743D");

      // Subtle dark medallion backdrop
      c.fillStyle = "rgba(14, 9, 11, 0.72)";
      c.beginPath();
      c.arc(0, 0, emR, 0, TAU);
      c.fill();

      // Outer emblem ring
      c.strokeStyle = ringGrad;
      c.lineWidth = 2.1;
      c.beginPath();
      c.arc(0, 0, emR, 0, TAU);
      c.stroke();

      // Three-pointed star
      c.fillStyle = "#F6E7CA";
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + i * (TAU / 3);
        const tipX = Math.cos(a) * (emR - 1.6);
        const tipY = Math.sin(a) * (emR - 1.6);
        const leftX = Math.cos(a - 0.52) * 2.7;
        const leftY = Math.sin(a - 0.52) * 2.7;
        const rightX = Math.cos(a + 0.52) * 2.7;
        const rightY = Math.sin(a + 0.52) * 2.7;

        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(leftX, leftY);
        c.lineTo(tipX, tipY);
        c.lineTo(rightX, rightY);
        c.closePath();
        c.fill();
      }
      c.restore();

      // 2. Sleek luxury coupe silhouette underneath
      c.save();
      c.translate(0, 14);
      const carGrad = c.createLinearGradient(-24, -8, 24, 8);
      carGrad.addColorStop(0, "#F2DFC0");
      carGrad.addColorStop(0.5, "#D8B37C");
      carGrad.addColorStop(1, "#A87E45");

      c.fillStyle = carGrad;
      c.beginPath();
      c.moveTo(-23, 3);
      c.lineTo(-22, -1.5);
      c.quadraticCurveTo(-17, -4.5, -10, -5);
      c.quadraticCurveTo(-4, -10.5, 5, -10.5);
      c.quadraticCurveTo(13, -10.2, 18.5, -4.5);
      c.quadraticCurveTo(23.5, -3.5, 24, 0.5);
      c.lineTo(23.5, 3.5);
      c.lineTo(-23, 3.5);
      c.closePath();
      c.fill();

      // Cabin window silhouette
      c.fillStyle = "#1D1215";
      c.beginPath();
      c.moveTo(-8, -4.5);
      c.quadraticCurveTo(-3, -8.8, 4.8, -8.8);
      c.quadraticCurveTo(10.5, -8.5, 14.5, -4.5);
      c.closePath();
      c.fill();

      // Wheels
      for (const wx of [-13.5, 13.5]) {
        c.fillStyle = "#140D10";
        c.beginPath();
        c.arc(wx, 4, 4.6, 0, TAU);
        c.fill();

        c.strokeStyle = "#F2DFC0";
        c.lineWidth = 1.3;
        c.beginPath();
        c.arc(wx, 4, 2.5, 0, TAU);
        c.stroke();
      }
      c.restore();

      c.restore();
    }

    function drawCakeIcon(c, scale) {
      c.save();
      c.scale(scale, scale);

      // Gold cake stand
      c.fillStyle = "#D8B37C";
      c.fillRect(-20, 17, 40, 2.8);
      c.beginPath();
      c.moveTo(-5, 19.5);
      c.lineTo(5, 19.5);
      c.lineTo(9, 25);
      c.lineTo(-9, 25);
      c.closePath();
      c.fill();

      // Bottom tier
      const tier1Grad = c.createLinearGradient(-18, 4, 18, 17);
      tier1Grad.addColorStop(0, "#FFF9EE");
      tier1Grad.addColorStop(0.65, "#F2DFC0");
      tier1Grad.addColorStop(1, "#D9BC90");
      c.fillStyle = tier1Grad;
      c.beginPath();
      c.roundRect(-18, 3, 36, 14, [3, 3, 2, 2]);
      c.fill();

      // Burgundy glaze drip on bottom tier
      c.fillStyle = "#962032";
      c.beginPath();
      c.roundRect(-18, 3, 36, 4.5, [3, 3, 0, 0]);
      c.fill();
      for (const dx of [-13, -5, 4, 12]) {
        c.beginPath();
        c.arc(dx, 7.5, 2.3, 0, Math.PI);
        c.fill();
      }

      // Gold pearl dots along bottom tier base
      c.fillStyle = "#D8B37C";
      for (let px = -14; px <= 14; px += 5.6) {
        c.beginPath();
        c.arc(px, 15.2, 1.15, 0, TAU);
        c.fill();
      }

      // Upper tier
      const tier2Grad = c.createLinearGradient(-12, -9, 12, 3);
      tier2Grad.addColorStop(0, "#FFFBF3");
      tier2Grad.addColorStop(0.65, "#F4E4C8");
      tier2Grad.addColorStop(1, "#D8BA8E");
      c.fillStyle = tier2Grad;
      c.beginPath();
      c.roundRect(-12.5, -9, 25, 12, [3, 3, 1, 1]);
      c.fill();

      // Cream piping band on upper tier
      c.fillStyle = "#B8293E";
      c.fillRect(-12.5, -9, 25, 3.2);
      c.fillStyle = "#F7E7C8";
      for (let px = -9; px <= 9; px += 4.5) {
        c.beginPath();
        c.arc(px, -3, 1.1, 0, TAU);
        c.fill();
      }

      // 3 Slender Birthday Candles + Glowing Flames
      const candleXs = [-6.5, 0, 6.5];
      for (const kx of candleXs) {
        const ch = kx === 0 ? 11 : 9.5;
        c.fillStyle = "#F5E2BD";
        c.fillRect(kx - 1.3, -9 - ch, 2.6, ch);
        c.fillStyle = "#B8293E";
        c.fillRect(kx - 1.3, -9 - ch * 0.55, 2.6, 1.4);

        // Flame outer glow
        const fy = -9 - ch - 3.5;
        c.fillStyle = "rgba(255, 214, 122, 0.38)";
        c.beginPath();
        c.arc(kx, fy, 4.4, 0, TAU);
        c.fill();

        // Teardrop flame
        c.fillStyle = "#FFD166";
        c.beginPath();
        c.moveTo(kx, fy - 4);
        c.quadraticCurveTo(kx + 2.6, fy, kx, fy + 2.5);
        c.quadraticCurveTo(kx - 2.6, fy, kx, fy - 4);
        c.fill();

        c.fillStyle = "#FFFDF5";
        c.beginPath();
        c.arc(kx, fy + 0.4, 1, 0, TAU);
        c.fill();
      }

      c.restore();
    }

    /* --- Draw Fortune Wheel --- */
    function drawWheel(targetCtx, centerX, centerY, r, angle, alpha = 1, scale = 1) {
      if (alpha <= 0.005) return;
      targetCtx.save();
      targetCtx.globalAlpha = alpha;
      targetCtx.translate(centerX, centerY);
      targetCtx.scale(scale, scale);

      // Ambient shadow beneath wheel
      const shadowGrad = targetCtx.createRadialGradient(0, 12, r * 0.4, 0, 12, r * 1.24);
      shadowGrad.addColorStop(0, "rgba(6, 2, 4, 0.55)");
      shadowGrad.addColorStop(1, "rgba(6, 2, 4, 0)");
      targetCtx.fillStyle = shadowGrad;
      targetCtx.beginPath();
      targetCtx.arc(0, 12, r * 1.24, 0, TAU);
      targetCtx.fill();

      // Rotated Wheel Disc
      targetCtx.save();
      targetCtx.rotate(angle);

      for (let i = 0; i < SECTORS.length; i++) {
        const s = SECTORS[i];
        const a0 = i * SLICE;
        const a1 = a0 + SLICE;
        const mid = a0 + SLICE / 2;

        // Wedge gradient
        const wg = targetCtx.createRadialGradient(0, 0, r * 0.14, 0, 0, r);
        wg.addColorStop(0, s.bg1);
        wg.addColorStop(1, s.bg2);

        targetCtx.fillStyle = wg;
        targetCtx.beginPath();
        targetCtx.moveTo(0, 0);
        targetCtx.arc(0, 0, r, a0, a1);
        targetCtx.closePath();
        targetCtx.fill();

        // Gold divider spoke
        targetCtx.strokeStyle = "rgba(216, 179, 124, 0.48)";
        targetCtx.lineWidth = 1.4;
        targetCtx.beginPath();
        targetCtx.moveTo(0, 0);
        targetCtx.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
        targetCtx.stroke();

        // Sector content (upright radially toward outer edge)
        targetCtx.save();
        targetCtx.rotate(mid + Math.PI / 2);

        // Vector graphic
        const iconY = -r * 0.55;
        const iconScale = clamp(r / 190, 0.64, 1.08);
        targetCtx.save();
        targetCtx.translate(0, iconY);
        if (s.id === "bouquet") drawBouquetIcon(targetCtx, iconScale);
        else if (s.id === "mercedes") drawMercedesIcon(targetCtx, iconScale);
        else drawCakeIcon(targetCtx, iconScale);
        targetCtx.restore();

        // Crisp sector label near outer arc
        const fontSize = Math.round(clamp(r * 0.068, 10, 14));
        targetCtx.font = `500 ${fontSize}px Manrope, sans-serif`;
        targetCtx.fillStyle = "#F5E7CE";
        targetCtx.textAlign = "center";
        targetCtx.textBaseline = "middle";
        targetCtx.fillText(s.label, 0, -r * 0.835);

        targetCtx.restore();
      }

      // Outer brushed gold bezel
      const bezelGrad = targetCtx.createLinearGradient(-r, -r, r, r);
      bezelGrad.addColorStop(0, "#F8EAD0");
      bezelGrad.addColorStop(0.35, "#D8B37C");
      bezelGrad.addColorStop(0.7, "#9D733B");
      bezelGrad.addColorStop(1, "#F0D5A6");

      targetCtx.strokeStyle = bezelGrad;
      targetCtx.lineWidth = clamp(r * 0.058, 7, 12);
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r, 0, TAU);
      targetCtx.stroke();

      // Inner fine gold ring
      targetCtx.strokeStyle = "rgba(248, 234, 208, 0.42)";
      targetCtx.lineWidth = 1.1;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r * 0.935, 0, TAU);
      targetCtx.stroke();

      // 6 Gold Rim Studs at sector boundaries
      for (let i = 0; i < SECTORS.length; i++) {
        const a = i * SLICE;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        targetCtx.fillStyle = "#FFF6E5";
        targetCtx.beginPath();
        targetCtx.arc(px, py, 3.2, 0, TAU);
        targetCtx.fill();
      }

      // Center Hub Medallion
      const hubR = r * 0.16;
      const hubGrad = targetCtx.createRadialGradient(-hubR * 0.3, -hubR * 0.3, 2, 0, 0, hubR);
      hubGrad.addColorStop(0, "#FDF0D8");
      hubGrad.addColorStop(0.55, "#CFA364");
      hubGrad.addColorStop(1, "#7F5826");
      targetCtx.fillStyle = hubGrad;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, hubR, 0, TAU);
      targetCtx.fill();

      targetCtx.fillStyle = "#7D1829";
      targetCtx.beginPath();
      targetCtx.arc(0, 0, hubR * 0.56, 0, TAU);
      targetCtx.fill();

      targetCtx.strokeStyle = "#F7E7C8";
      targetCtx.lineWidth = 1.2;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, hubR * 0.56, 0, TAU);
      targetCtx.stroke();

      targetCtx.restore(); // end rotation

      // Top Fixed Pointer (12 o'clock)
      targetCtx.save();
      targetCtx.translate(0, -r - clamp(r * 0.04, 6, 10));
      targetCtx.rotate(pointerDeflect);

      const ptrGrad = targetCtx.createLinearGradient(-12, -16, 12, 22);
      ptrGrad.addColorStop(0, "#FFF6E4");
      ptrGrad.addColorStop(0.5, "#D8B37C");
      ptrGrad.addColorStop(1, "#9C7139");

      targetCtx.shadowColor = "rgba(0, 0, 0, 0.55)";
      targetCtx.shadowBlur = 12;
      targetCtx.shadowOffsetY = 4;

      targetCtx.fillStyle = ptrGrad;
      targetCtx.beginPath();
      targetCtx.moveTo(0, 22);
      targetCtx.lineTo(-13, -10);
      targetCtx.quadraticCurveTo(0, -16, 13, -10);
      targetCtx.closePath();
      targetCtx.fill();

      targetCtx.shadowColor = "transparent";
      targetCtx.fillStyle = "#962032";
      targetCtx.beginPath();
      targetCtx.arc(0, -4, 3.6, 0, TAU);
      targetCtx.fill();

      targetCtx.restore();
      targetCtx.restore();
    }

    /* --- Draw Vintage Roman-Numeral Clock (Separate Object) --- */
    function generateClockCracks(r) {
      const result = [];
      const branches = 7;
      for (let i = 0; i < branches; i++) {
        const baseAngle = (i / branches) * TAU + rand(-0.22, 0.22);
        const pts = [{ x: rand(-6, 6), y: rand(-6, 6) }];
        const steps = randInt(4, 6);
        let curAngle = baseAngle;
        let curDist = 0;
        for (let s = 1; s <= steps; s++) {
          curDist = (s / steps) * r * rand(0.92, 1.02);
          curAngle += rand(-0.18, 0.18);
          pts.push({
            x: Math.cos(curAngle) * curDist,
            y: Math.sin(curAngle) * curDist,
          });
        }
        result.push({ pts, delay: i * 0.08 });

        // Secondary fork
        if (pts.length > 3) {
          const forkStart = pts[2];
          const forkAngle = baseAngle + pick([-1, 1]) * rand(0.35, 0.62);
          const forkPts = [
            { x: forkStart.x, y: forkStart.y },
            {
              x: forkStart.x + Math.cos(forkAngle) * r * 0.26,
              y: forkStart.y + Math.sin(forkAngle) * r * 0.26,
            },
            {
              x: forkStart.x + Math.cos(forkAngle + rand(-0.2, 0.2)) * r * 0.52,
              y: forkStart.y + Math.sin(forkAngle + rand(-0.2, 0.2)) * r * 0.52,
            },
          ];
          result.push({ pts: forkPts, delay: 0.28 + i * 0.06 });
        }
      }
      return result;
    }

    function drawClock(targetCtx, centerX, centerY, r, minAng, hrAng, secAng, alpha = 1, scale = 1, crackAmount = 0) {
      if (alpha <= 0.005) return;
      targetCtx.save();
      targetCtx.globalAlpha = alpha;
      targetCtx.translate(centerX, centerY);
      targetCtx.scale(scale, scale);

      // Warm sepia halo behind clock
      const halo = targetCtx.createRadialGradient(0, 0, r * 0.65, 0, 0, r * 1.38);
      halo.addColorStop(0, "rgba(216, 169, 108, 0.22)");
      halo.addColorStop(1, "rgba(216, 169, 108, 0)");
      targetCtx.fillStyle = halo;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r * 1.38, 0, TAU);
      targetCtx.fill();

      // Outer antique bronze rim
      const outerGrad = targetCtx.createLinearGradient(-r, -r, r, r);
      outerGrad.addColorStop(0, "#F8E5BE");
      outerGrad.addColorStop(0.28, "#D4A767");
      outerGrad.addColorStop(0.65, "#875D2B");
      outerGrad.addColorStop(1, "#E8C68D");

      targetCtx.fillStyle = outerGrad;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r * 1.07, 0, TAU);
      targetCtx.fill();

      // Recessed inner bronze lip
      targetCtx.strokeStyle = "#4B3116";
      targetCtx.lineWidth = 2.5;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r * 0.985, 0, TAU);
      targetCtx.stroke();

      // Vintage parchment clock dial
      const dialGrad = targetCtx.createRadialGradient(-r * 0.16, -r * 0.18, r * 0.08, 0, 0, r * 0.98);
      dialGrad.addColorStop(0, "#FAF0DC");
      dialGrad.addColorStop(0.62, "#E8D5B3");
      dialGrad.addColorStop(1, "#C5A576");
      targetCtx.fillStyle = dialGrad;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r * 0.975, 0, TAU);
      targetCtx.fill();

      // Railway minute track
      targetCtx.strokeStyle = "rgba(58, 37, 20, 0.55)";
      targetCtx.lineWidth = 1.2;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r * 0.905, 0, TAU);
      targetCtx.stroke();
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r * 0.855, 0, TAU);
      targetCtx.stroke();

      // 60 Minute Ticks
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU - Math.PI / 2;
        const isHour = i % 5 === 0;
        const rIn = isHour ? r * 0.835 : r * 0.86;
        const rOut = r * 0.905;
        targetCtx.strokeStyle = isHour ? "#321E10" : "rgba(58, 37, 20, 0.52)";
        targetCtx.lineWidth = isHour ? 2.1 : 1;
        targetCtx.beginPath();
        targetCtx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
        targetCtx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
        targetCtx.stroke();
      }

      // Inner ornamental ring
      targetCtx.strokeStyle = "rgba(135, 93, 43, 0.38)";
      targetCtx.lineWidth = 1;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r * 0.54, 0, TAU);
      targetCtx.stroke();

      // Roman Numerals
      const romans = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
      const numFont = Math.round(clamp(r * 0.138, 15, 28));
      targetCtx.font = `600 ${numFont}px "Cormorant Garamond", Georgia, serif`;
      targetCtx.fillStyle = "#2E1C10";
      targetCtx.textAlign = "center";
      targetCtx.textBaseline = "middle";

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU - Math.PI / 2;
        const nx = Math.cos(a) * (r * 0.71);
        const ny = Math.sin(a) * (r * 0.71);
        targetCtx.save();
        targetCtx.translate(nx, ny);
        targetCtx.rotate(a + Math.PI / 2);
        targetCtx.fillText(romans[i], 0, 0);
        targetCtx.restore();
      }

      // Hour Hand (ornate antique spear)
      targetCtx.save();
      targetCtx.rotate(hrAng);
      targetCtx.fillStyle = "#24150B";
      targetCtx.beginPath();
      targetCtx.moveTo(-4.4, 16);
      targetCtx.lineTo(-3.2, -r * 0.43);
      targetCtx.lineTo(0, -r * 0.54);
      targetCtx.lineTo(3.2, -r * 0.43);
      targetCtx.lineTo(4.4, 16);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.restore();

      // Minute Hand (long slender antique lance)
      targetCtx.save();
      targetCtx.rotate(minAng);
      targetCtx.fillStyle = "#24150B";
      targetCtx.beginPath();
      targetCtx.moveTo(-3.1, 22);
      targetCtx.lineTo(-2.1, -r * 0.67);
      targetCtx.lineTo(0, -r * 0.79);
      targetCtx.lineTo(2.1, -r * 0.67);
      targetCtx.lineTo(3.1, 22);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.restore();

      // Delicate Golden Second Hand
      targetCtx.save();
      targetCtx.rotate(secAng);
      targetCtx.strokeStyle = "#962032";
      targetCtx.lineWidth = 1.4;
      targetCtx.beginPath();
      targetCtx.moveTo(0, 24);
      targetCtx.lineTo(0, -r * 0.82);
      targetCtx.stroke();
      targetCtx.restore();

      // Center Pin
      targetCtx.fillStyle = "#D8B37C";
      targetCtx.beginPath();
      targetCtx.arc(0, 0, 7.2, 0, TAU);
      targetCtx.fill();
      targetCtx.fillStyle = "#2B180C";
      targetCtx.beginPath();
      targetCtx.arc(0, 0, 3.2, 0, TAU);
      targetCtx.fill();

      // Glass Specular Glaze
      const glassGrad = targetCtx.createLinearGradient(-r * 0.7, -r * 0.8, r * 0.3, r * 0.5);
      glassGrad.addColorStop(0, "rgba(255, 250, 238, 0.28)");
      glassGrad.addColorStop(0.45, "rgba(255, 250, 238, 0.04)");
      glassGrad.addColorStop(1, "rgba(255, 250, 238, 0)");
      targetCtx.fillStyle = glassGrad;
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r * 0.96, 0, TAU);
      targetCtx.fill();

      // Fracture Cracks (progressively drawn before shatter)
      if (crackAmount > 0 && cracks.length > 0) {
        targetCtx.save();
        targetCtx.beginPath();
        targetCtx.arc(0, 0, r * 1.05, 0, TAU);
        targetCtx.clip();

        for (const cr of cracks) {
          const localP = clamp((crackAmount - cr.delay) / 0.55, 0, 1);
          if (localP <= 0) continue;

          const totalSegs = cr.pts.length - 1;
          const exactSeg = localP * totalSegs;
          const fullSegs = Math.floor(exactSeg);
          const frac = exactSeg - fullSegs;

          const buildPath = () => {
            targetCtx.beginPath();
            targetCtx.moveTo(cr.pts[0].x, cr.pts[0].y);
            for (let s = 1; s <= fullSegs; s++) {
              targetCtx.lineTo(cr.pts[s].x, cr.pts[s].y);
            }
            if (fullSegs < totalSegs) {
              const a = cr.pts[fullSegs];
              const b = cr.pts[fullSegs + 1];
              targetCtx.lineTo(lerp(a.x, b.x, frac), lerp(a.y, b.y, frac));
            }
          };

          // Subtle luminous fracture glint
          buildPath();
          targetCtx.strokeStyle = "rgba(255, 244, 218, 0.62)";
          targetCtx.lineWidth = 2.6;
          targetCtx.stroke();

          // Sharp dark fissure core
          buildPath();
          targetCtx.strokeStyle = "rgba(24, 13, 8, 0.88)";
          targetCtx.lineWidth = 1.25;
          targetCtx.stroke();
        }
        targetCtx.restore();
      }

      targetCtx.restore();
    }

    /* --- Build Real Clipped Clock Shards from Snapshot --- */
    function triggerClockShatter() {
      const dpr = DPR();
      snapshotLogicalSize = Math.ceil(radius * 2.45);
      const half = snapshotLogicalSize / 2;

      clockSnapshot = document.createElement("canvas");
      clockSnapshot.width = Math.round(snapshotLogicalSize * dpr);
      clockSnapshot.height = Math.round(snapshotLogicalSize * dpr);
      const offCtx = clockSnapshot.getContext("2d");
      offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Render exact final clock frame into offscreen snapshot
      drawClock(offCtx, half, half, radius, minuteAngle, hourAngle, secondAngle, 1, 1, 1);

      shards = [];
      splinters = [];

      // Partition circular dial into organic radial rings + angular wedges
      const rings = [0, radius * 0.36, radius * 0.72, radius * 1.12];
      const counts = [6, 10, 14];

      for (let rIdx = 0; rIdx < rings.length - 1; rIdx++) {
        const rInner = rings[rIdx];
        const rOuter = rings[rIdx + 1];
        const segs = counts[rIdx];
        const jitterOffsets = [];
        for (let i = 0; i < segs; i++) {
          jitterOffsets.push((i / segs) * TAU + rand(-0.08, 0.08));
        }

        for (let i = 0; i < segs; i++) {
          const a0 = jitterOffsets[i];
          const a1 = i === segs - 1 ? jitterOffsets[0] + TAU : jitterOffsets[i + 1];
          const aMid = (a0 + a1) / 2;

          let poly;
          if (rInner === 0) {
            poly = [
              { x: 0, y: 0 },
              { x: Math.cos(a0) * rOuter, y: Math.sin(a0) * rOuter },
              { x: Math.cos(aMid) * (rOuter * rand(0.96, 1.05)), y: Math.sin(aMid) * (rOuter * rand(0.96, 1.05)) },
              { x: Math.cos(a1) * rOuter, y: Math.sin(a1) * rOuter },
            ];
          } else {
            poly = [
              { x: Math.cos(a0) * rInner, y: Math.sin(a0) * rInner },
              { x: Math.cos(a0) * rOuter, y: Math.sin(a0) * rOuter },
              { x: Math.cos(aMid) * (rOuter * rand(0.97, 1.04)), y: Math.sin(aMid) * (rOuter * rand(0.97, 1.04)) },
              { x: Math.cos(a1) * rOuter, y: Math.sin(a1) * rOuter },
              { x: Math.cos(a1) * rInner, y: Math.sin(a1) * rInner },
            ];
          }

          // Centroid of polygon
          let scx = 0;
          let scy = 0;
          for (const pt of poly) {
            scx += pt.x;
            scy += pt.y;
          }
          scx /= poly.length;
          scy /= poly.length;

          const localPoly = poly.map((pt) => ({ x: pt.x - scx, y: pt.y - scy }));
          const dirAngle = Math.atan2(scy, scx) + rand(-0.24, 0.24);
          const radialPower = rand(180, 440) * (0.7 + rIdx * 0.35);

          shards.push({
            cx: scx,
            cy: scy,
            x: scx,
            y: scy,
            vx: Math.cos(dirAngle) * radialPower,
            vy: Math.sin(dirAngle) * radialPower - rand(80, 210),
            rot: 0,
            vrot: rand(-7.5, 7.5),
            gravity: rand(720, 980),
            poly: localPoly,
            alpha: 1,
          });
        }
      }

      // Fine golden/glass splinters
      for (let i = 0; i < 46; i++) {
        const a = rand(0, TAU);
        const dist = rand(10, radius * 0.95);
        const speed = rand(140, 520);
        splinters.push({
          x: Math.cos(a) * dist,
          y: Math.sin(a) * dist,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - rand(60, 180),
          size: rand(2, 5.5),
          rot: rand(0, TAU),
          vrot: rand(-12, 12),
          color: pick(["#FFF5DE", "#E6C288", "#C89B5B", "#F3E4CA"]),
          alpha: 1,
        });
      }

      shatterFlash = 1;
      phase = "clock_shatter";
      phaseTime = 0;
    }

    function drawShatterFrame(dt) {
      const half = snapshotLogicalSize / 2;

      // Update & draw shards
      for (let i = 0; i < shards.length; i++) {
        const sh = shards[i];
        sh.vy += sh.gravity * dt;
        sh.vx *= Math.pow(0.992, dt * 60);
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.rot += sh.vrot * dt;

        if (phaseTime > 0.72) {
          sh.alpha = clamp(1 - (phaseTime - 0.72) / 0.85, 0, 1);
        }
        if (sh.alpha <= 0.01) continue;

        ctx.save();
        ctx.globalAlpha = sh.alpha;
        ctx.translate(cx + sh.x, cy + sh.y);
        ctx.rotate(sh.rot);

        ctx.beginPath();
        ctx.moveTo(sh.poly[0].x, sh.poly[0].y);
        for (let p = 1; p < sh.poly.length; p++) {
          ctx.lineTo(sh.poly[p].x, sh.poly[p].y);
        }
        ctx.closePath();

        ctx.save();
        ctx.clip();
        ctx.drawImage(
          clockSnapshot,
          0,
          0,
          clockSnapshot.width,
          clockSnapshot.height,
          -half - sh.cx,
          -half - sh.cy,
          snapshotLogicalSize,
          snapshotLogicalSize
        );
        ctx.restore();

        // Crisp fractured edge highlight
        ctx.strokeStyle = "rgba(255, 245, 220, 0.55)";
        ctx.lineWidth = 1.1;
        ctx.stroke();

        ctx.restore();
      }

      // Fine splinters
      for (let i = 0; i < splinters.length; i++) {
        const sp = splinters[i];
        sp.vy += 680 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.rot += sp.vrot * dt;
        sp.alpha = clamp(1 - phaseTime / 1.35, 0, 1);
        if (sp.alpha <= 0.01) continue;

        ctx.save();
        ctx.globalAlpha = sp.alpha;
        ctx.translate(cx + sp.x, cy + sp.y);
        ctx.rotate(sp.rot);
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.moveTo(0, -sp.size);
        ctx.lineTo(sp.size * 0.65, sp.size * 0.7);
        ctx.lineTo(-sp.size * 0.55, sp.size * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Brief warm bronze impact flash
      if (shatterFlash > 0.01) {
        shatterFlash = Math.max(0, shatterFlash - dt * 3.4);
        const flashGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius * 1.45);
        flashGrad.addColorStop(0, `rgba(255, 244, 214, ${shatterFlash * 0.72})`);
        flashGrad.addColorStop(0.45, `rgba(216, 173, 110, ${shatterFlash * 0.34})`);
        flashGrad.addColorStop(1, "rgba(216, 173, 110, 0)");
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 1.45, 0, TAU);
        ctx.fill();
      }
    }

    /* --- Subtle Speed Arcs during fast CCW spin --- */
    function drawSpeedVortex(intensity) {
      if (intensity <= 0.02) return;
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = 0; i < 6; i++) {
        const arcR = radius * (1.1 + i * 0.055);
        const startA = wheelAngle * (1.2 + i * 0.15) + i * 1.05;
        ctx.strokeStyle = `rgba(236, 196, 134, ${intensity * (0.28 - i * 0.03)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, arcR, startA, startA + 0.85);
        ctx.stroke();
      }
      ctx.restore();
    }

    /* --- Main Stage 5 Animation Loop --- */
    function loop(now) {
      if (!running) return;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      phaseTime += dt;

      ctx.clearRect(0, 0, width, height);

      // Spring-return top pointer deflection
      pointerDeflect *= Math.pow(0.84, dt * 60);

      if (phase === "idle") {
        // Gentle living shimmer while awaiting spin click
        drawWheel(ctx, cx, cy, radius, wheelAngle, 1, 1);
      } else if (phase === "spin_forward") {
        const DURATION = 4.4;
        const t = clamp(phaseTime / DURATION, 0, 1);
        const eased = easeOutQuart(t);
        const prevAngle = wheelAngle;
        wheelAngle = lerp(wheelStartAngle, wheelTargetAngle, eased);
        wheelAngularVel = dt > 0 ? (wheelAngle - prevAngle) / dt : 0;

        // Tick pointer as pegs pass 12 o'clock
        const pegIndex = Math.floor(((wheelAngle + Math.PI / 2) % TAU + TAU) / SLICE);
        if (pegIndex !== lastPegIndex && Math.abs(wheelAngularVel) > 0.35) {
          pointerDeflect = -clamp(Math.abs(wheelAngularVel) * 0.06, 0.07, 0.36);
          lastPegIndex = pegIndex;
        }

        drawWheel(ctx, cx, cy, radius, wheelAngle, 1, 1);

        // Just BEFORE a full stop (deep inside Mercedes sector), reverse smoothly CCW!
        if (t >= 0.915) {
          phase = "reverse_accel";
          phaseTime = 0;
          captionEl.classList.add("is-hidden");
        }
      } else if (phase === "reverse_accel") {
        const DURATION = 1.95;
        const p = clamp(phaseTime / DURATION, 0, 1);

        // Smooth transition from tiny positive velocity into fast negative (CCW) spin
        const accel = lerp(5.5, 22, p * p);
        wheelAngularVel = Math.max(wheelAngularVel - accel * dt, -22);
        wheelAngle += wheelAngularVel * dt;

        // Trigger "Время вспять" atmospheric shift halfway through reverse acceleration
        if (p > 0.25 && !document.body.classList.contains("state-rewind")) {
          document.body.classList.remove("state-warm");
          document.body.classList.add("state-rewind");
          AmbientParticles.setMode("rewind");
        }

        // Pointer flicks opposite way during CCW spin
        const pegIndex = Math.floor(((wheelAngle + Math.PI / 2) % TAU + TAU) / SLICE);
        if (pegIndex !== lastPegIndex) {
          pointerDeflect = clamp(Math.abs(wheelAngularVel) * 0.05, 0.08, 0.42);
          lastPegIndex = pegIndex;
        }

        drawSpeedVortex(p);
        drawWheel(ctx, cx, cy, radius, wheelAngle, 1, 1);

        if (phaseTime >= DURATION) {
          phase = "morph_to_clock";
          phaseTime = 0;
          cracks = generateClockCracks(radius);
        }
      } else if (phase === "morph_to_clock") {
        const DURATION = 0.78;
        morphProgress = clamp(phaseTime / DURATION, 0, 1);
        const smooth = easeInOutCubic(morphProgress);

        // Wheel continues spinning rapidly CCW while fading out
        wheelAngle += wheelAngularVel * dt;

        // Clock hands spin rapidly CCW
        minuteAngle -= 14.5 * dt;
        hourAngle -= 2.4 * dt;
        secondAngle -= 26 * dt;

        drawSpeedVortex(1 - smooth * 0.45);
        drawWheel(ctx, cx, cy, radius, wheelAngle, 1 - smooth, 1 + smooth * 0.07);
        drawClock(ctx, cx, cy, radius, minuteAngle, hourAngle, secondAngle, smooth, 0.92 + smooth * 0.08, 0);

        // Subtle golden ring pulse at crossover
        const ringAlpha = Math.sin(morphProgress * Math.PI) * 0.52;
        if (ringAlpha > 0.01) {
          ctx.strokeStyle = `rgba(248, 228, 188, ${ringAlpha})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, radius * (0.98 + morphProgress * 0.14), 0, TAU);
          ctx.stroke();
        }

        if (phaseTime >= DURATION) {
          phase = "clock_rewind";
          phaseTime = 0;
        }
      } else if (phase === "clock_rewind") {
        const DURATION = 2.45;
        // Clock hands continue counter-clockwise ("Время вспять")
        const speedFactor = phaseTime < 1.8 ? 1 : lerp(1, 1.38, (phaseTime - 1.8) / 0.65);
        minuteAngle -= 11.2 * speedFactor * dt;
        hourAngle -= 2.0 * speedFactor * dt;
        secondAngle -= 21.0 * speedFactor * dt;

        // Cracks appear after ~1.35s with a subtle jolt
        if (phaseTime > 1.35) {
          crackProgress = clamp((phaseTime - 1.35) / 0.95, 0, 1);
          const shakeAmp = crackProgress > 0.72 ? 6.5 : 2.6;
          clockShakeX = rand(-shakeAmp, shakeAmp);
          clockShakeY = rand(-shakeAmp, shakeAmp);
          if (phaseTime > 2.15) {
            crackFlash = clamp((phaseTime - 2.15) / 0.3, 0, 1);
          }
        } else {
          crackProgress = 0;
          clockShakeX = 0;
          clockShakeY = 0;
        }

        drawSpeedVortex(0.45);
        drawClock(
          ctx,
          cx + clockShakeX,
          cy + clockShakeY,
          radius,
          minuteAngle,
          hourAngle,
          secondAngle,
          1,
          1 + crackFlash * 0.03,
          crackProgress
        );

        if (phaseTime >= DURATION) {
          triggerClockShatter();
        }
      } else if (phase === "clock_shatter") {
        drawShatterFrame(dt);

        if (phaseTime >= 1.55) {
          phase = "done";
          stop();
          goToStage(6);
          return;
        }
      }

      rafId = requestAnimationFrame(loop);
    }

    function startSpin() {
      if (phase !== "idle") return;
      spinBtn.disabled = true;
      actionWrap.classList.add("is-hidden");

      // Sector 1 is "Mercedes" (spans [angle + 60°, angle + 120°]).
      // Top pointer is at 270° (-90°). When wheelAngle ≡ 180° (PI), Sector 1 spans [240°, 300°],
      // placing 270° right at the center of Mercedes!
      wheelStartAngle = wheelAngle;
      const fullSpins = 5;
      // Land right inside Mercedes sector (slight natural offset of -0.06 rad)
      wheelTargetAngle = fullSpins * TAU + Math.PI - 0.06;

      phase = "spin_forward";
      phaseTime = 0;
      lastPegIndex = -1;
    }

    function start() {
      computeLayout();
      phase = "idle";
      phaseTime = 0;
      wheelAngle = -0.35;
      wheelAngularVel = 0;
      pointerDeflect = 0;
      spinBtn.disabled = false;
      actionWrap.classList.remove("is-hidden");
      captionEl.classList.remove("is-hidden");

      running = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      ctx.clearRect(0, 0, width, height);
    }

    spinBtn.addEventListener("click", startSpin);

    return { start, stop, resize };
  })();

  /* ========================================================================
     10. Stage 6: Envelope -> 5 Polaroids + Lightbox -> Letter -> 10s Celebration
     ======================================================================== */

  function initStage6() {
    const envelopeView = document.getElementById("envelope-view");
    const envelopeBtn = document.getElementById("envelope-btn");
    const envelopeHint = document.getElementById("envelope-hint");
    const letterScene = document.getElementById("letter-scene");

    // Lightbox elements
    const lightbox = document.getElementById("photo-lightbox");
    const lightboxImg = document.getElementById("lightbox-img");
    const lightboxClose = document.getElementById("lightbox-close");
    const polaroidBtns = Array.from(document.querySelectorAll(".polaroid-card"));

    let envelopeOpened = false;
    let lastFocusedPolaroid = null;

    envelopeBtn.addEventListener("click", () => {
      if (envelopeOpened) return;
      envelopeOpened = true;

      // Return background from sepia rewind to warm festive luxury palette
      document.body.classList.remove("state-rewind");
      document.body.classList.add("state-warm", "state-celebrate");
      AmbientParticles.setMode("celebrate");

      envelopeHint.style.opacity = "0";
      envelopeView.classList.add("is-opening");

      const rect = envelopeBtn.getBoundingClientRect();
      FxEngine.emitSparkles(rect.left + rect.width / 2, rect.top + rect.height * 0.45, 36, 1.25);

      setTimeout(() => {
        envelopeView.classList.add("is-gone");
      }, 760);

      setTimeout(() => {
        envelopeView.hidden = true;
        letterScene.hidden = false;

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            letterScene.classList.add("is-revealed");
            // Launch exact 10-second festive celebration upon letter reveal
            FxEngine.startCelebration(10000);
          });
        });
      }, 1140);
    });

    /* --- Polaroid Lightbox --- */
    function openLightbox(src, alt, triggerEl) {
      lastFocusedPolaroid = triggerEl || null;
      lightboxImg.src = src;
      lightboxImg.alt = alt || "Фотография";
      lightbox.hidden = false;
      document.body.classList.add("lightbox-open");

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          lightbox.classList.add("is-open");
          lightboxClose.focus({ preventScroll: true });
        });
      });
    }

    function closeLightbox() {
      if (lightbox.hidden) return;
      lightbox.classList.remove("is-open");
      document.body.classList.remove("lightbox-open");

      setTimeout(() => {
        lightbox.hidden = true;
        lightboxImg.src = "";
        if (lastFocusedPolaroid) {
          lastFocusedPolaroid.focus({ preventScroll: true });
        }
      }, 300);
    }

    polaroidBtns.forEach((card) => {
      card.addEventListener("click", () => {
        const photoSrc = card.dataset.photo;
        const imgEl = card.querySelector("img");
        openLightbox(photoSrc, imgEl ? imgEl.alt : "Фотография", card);
      });
    });

    lightboxClose.addEventListener("click", closeLightbox);

    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox || e.target.classList.contains("lightbox-stage")) {
        closeLightbox();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !lightbox.hidden) {
        closeLightbox();
      }
    });
  }

  /* ========================================================================
     11. Bootstrap & Resize Handling
     ======================================================================== */

  function bootstrap() {
    AmbientParticles.init();
    FxEngine.init();

    initStage1();
    initStage2();
    initStage3();
    initStage4();
    initStage6();

    let resizeTimer = null;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        AmbientParticles.resize();
        FxEngine.resize();
        Stage5WheelClock.resize();
      }, 80);
    };

    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("orientationchange", handleResize, { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
  } else {
    bootstrap();
  }
})();
