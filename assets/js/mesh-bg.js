(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let canvas = null;
  let ctx = null;
  let width = 0;
  let height = 0;
  let warpStars = [];
  let diskParticles = [];
  let vizFade = 0;
  let smoothBass = 0;
  let smoothMid = 0;
  const RING_PTS = 96;
  const smoothRing = new Float32Array(RING_PTS);
  const ringDraw = new Float32Array(RING_PTS);
  const ptsX = new Float32Array(RING_PTS);
  const ptsY = new Float32Array(RING_PTS);
  let rafId = 0;
  let meshRgb = '224, 108, 108';
  let meshBrightRgb = '240, 144, 144';

  function refreshColor() {
    const rootStyle = getComputedStyle(document.documentElement);
    meshRgb = rootStyle.getPropertyValue('--mesh-rgb').trim() || '224, 108, 108';
    meshBrightRgb = rootStyle.getPropertyValue('--mesh-bright-rgb').trim() || '240, 144, 144';
    if (prefersReducedMotion) draw(0, true);
  }

  function resize() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    warpStars = Array.from({ length: 14 }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: 0.24 + Math.random() * 0.84,
      speed: 0.00045 + Math.random() * 0.00075,
      swirl: 0.0006 + Math.random() * 0.0009,
      size: 0.8 + Math.random() * 1.4,
    }));

    diskParticles = Array.from({ length: 28 }, () => ({
      angle: Math.random() * Math.PI * 2,
      radiusMult: 1.18 + Math.random() * 0.92,
      speed: 0.002 + Math.random() * 0.0032,
      size: 0.8 + Math.random() * 1.3,
      alpha: 0.35 + Math.random() * 0.45,
    }));

    if (prefersReducedMotion) {
      draw(0, true);
    }
  }

  function draw(now, staticPass = false) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    const energy = window.retroAudio?.getEnergy?.() || { active: false, bass: 0, mid: 0, bins: null };
    const targetFade = energy.active && !staticPass ? 1 : 0;
    vizFade += (targetFade - vizFade) * (energy.active ? 0.045 : 0.032);
    if (vizFade < 0.004) vizFade = 0;
    smoothBass += (energy.bass * vizFade - smoothBass) * 0.15;
    smoothMid += (energy.mid * vizFade - smoothMid) * 0.15;

    // Slow gravitational infall: distant stars gently spiral inward toward the event horizon
    if (vizFade > 0.01 && !staticPass) {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const bhR = Math.min(width, height) * 0.22 + smoothBass * 16;
      const maxR = Math.hypot(width, height) * 0.52;
      const horizonNorm = bhR / maxR;
      const speedBoost = 1 + smoothBass * 1.1;
      for (const s of warpStars) {
        const pull = 0.55 + 0.55 / Math.max(0.22, s.dist);
        const prevX = cx + Math.cos(s.angle) * s.dist * maxR;
        const prevY = cy + Math.sin(s.angle) * s.dist * maxR;
        const dr = s.speed * speedBoost * pull;
        const da = s.swirl * speedBoost * (0.35 / Math.max(0.24, s.dist));

        s.dist -= dr;
        s.angle += da;
        if (s.dist <= horizonNorm * 0.96) {
          s.dist = 1.0 + Math.random() * 0.14;
          s.angle = Math.random() * Math.PI * 2;
          continue;
        }

        const sx = cx + Math.cos(s.angle) * s.dist * maxR;
        const sy = cy + Math.sin(s.angle) * s.dist * maxR;
        const tailScale = 4.5 + smoothBass * 3.5;
        const tx = sx + (prevX - sx) * tailScale;
        const ty = sy + (prevY - sy) * tailScale;
        const edgeFade = Math.min(1, (1.12 - s.dist) / 0.18);
        const rimFade = Math.min(1, Math.max(0, (s.dist - horizonNorm * 0.96) / 0.1));
        const proximity = Math.min(1, horizonNorm / Math.max(0.18, s.dist));
        const alpha = (0.16 + proximity * 0.28 + smoothBass * 0.18) * edgeFade * rimFade * vizFade;

        ctx.strokeStyle = `rgba(${meshBrightRgb}, ${alpha.toFixed(3)})`;
        ctx.lineWidth = s.size * 0.65;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        ctx.fillStyle = `rgba(${meshBrightRgb}, ${Math.min(0.85, alpha * 1.25).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Black hole audio visualizer (drawn above the static dot-matrix background)
    if (vizFade > 0.01 && !staticPass) {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const bhR = Math.min(width, height) * 0.22 + smoothBass * 16;
      const bins = energy.bins;
      const usable = bins ? Math.min(bins.length, 32) : 0;
      const half = RING_PTS / 2;
      for (let i = 0; i < RING_PTS; i++) {
        // Mirror around 0 and PI so the closed loop has zero discontinuity
        const mirrorIdx = i < half ? i : RING_PTS - 1 - i;
        let target = 0;
        if (energy.active && usable > 0) {
          const pos = (mirrorIdx / Math.max(1, half - 1)) * (usable - 1);
          const lo = Math.floor(pos);
          const hi = Math.min(usable - 1, lo + 1);
          const frac = pos - lo;
          target = ((bins[lo] * (1 - frac) + bins[hi] * frac) / 255) * vizFade;
        }
        const rate = target > smoothRing[i] ? 0.22 : 0.1;
        smoothRing[i] += (target - smoothRing[i]) * rate;
      }

      // Single circular blur pass keeps contours responsive while staying smooth
      for (let i = 0; i < RING_PTS; i++) {
        const prev = smoothRing[(i - 1 + RING_PTS) % RING_PTS];
        const curr = smoothRing[i];
        const next = smoothRing[(i + 1) % RING_PTS];
        ringDraw[i] = prev * 0.25 + curr * 0.5 + next * 0.25;
      }

      const tilt = -0.22; // ~ -12.6 deg
      const diskSquash = 0.21;
      const diskSpeed = 1 + smoothBass * 1.9;

      // Advance orbiting accretion particles
      for (const dp of diskParticles) {
        dp.angle = (dp.angle + dp.speed * diskSpeed) % (Math.PI * 2);
      }

      const drawAccretionHalf = (isFront) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(tilt);

        const startA = isFront ? 0 : Math.PI;
        const endA = isFront ? Math.PI : Math.PI * 2;
        const rings = [
          { mult: 1.28, alpha: isFront ? 0.34 : 0.22, lw: isFront ? 1.5 : 1.0, dash: [14, 10], drift: -now * 0.025 },
          { mult: 1.56, alpha: isFront ? 0.24 : 0.15, lw: isFront ? 1.1 : 0.85, dash: [24, 16], drift: -now * 0.018 },
          { mult: 1.9, alpha: isFront ? 0.15 : 0.09, lw: 0.8, dash: [8, 14], drift: -now * 0.012 },
        ];

        for (const ring of rings) {
          const rx = bhR * ring.mult + smoothMid * 16;
          const ry = rx * diskSquash;
          ctx.strokeStyle = `rgba(${meshBrightRgb}, ${(ring.alpha * (0.78 + smoothMid * 0.85) * vizFade).toFixed(3)})`;
          ctx.lineWidth = ring.lw;
          ctx.setLineDash(ring.dash);
          ctx.lineDashOffset = ring.drift;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, startA, endA);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        // Orbiting dust specks along the tilted disk plane
        for (const dp of diskParticles) {
          const frontSide = Math.sin(dp.angle) >= 0;
          if (frontSide !== isFront) continue;
          const rx = bhR * dp.radiusMult + smoothMid * 6;
          const ry = rx * diskSquash;
          const px = Math.cos(dp.angle) * rx;
          const py = Math.sin(dp.angle) * ry;
          const pAlpha = dp.alpha * (isFront ? 0.85 : 0.42) * vizFade;
          ctx.fillStyle = `rgba(${meshBrightRgb}, ${pAlpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, dp.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      };

      const drawPhotonLoop = (radiusOffset, amp, alpha, lineW, phase) => {
        ctx.strokeStyle = `rgba(${meshBrightRgb}, ${(alpha * vizFade).toFixed(3)})`;
        ctx.lineWidth = lineW;
        for (let i = 0; i < RING_PTS; i++) {
          const ang = (i / RING_PTS) * Math.PI * 2 + phase;
          const r = bhR + radiusOffset + ringDraw[i] * amp * vizFade;
          ptsX[i] = cx + Math.cos(ang) * r;
          ptsY[i] = cy + Math.sin(ang) * r;
        }
        ctx.beginPath();
        const startX = (ptsX[RING_PTS - 1] + ptsX[0]) * 0.5;
        const startY = (ptsY[RING_PTS - 1] + ptsY[0]) * 0.5;
        ctx.moveTo(startX, startY);
        for (let i = 0; i < RING_PTS; i++) {
          const next = (i + 1) % RING_PTS;
          const midX = (ptsX[i] + ptsX[next]) * 0.5;
          const midY = (ptsY[i] + ptsY[next]) * 0.5;
          ctx.quadraticCurveTo(ptsX[i], ptsY[i], midX, midY);
        }
        ctx.closePath();
        ctx.stroke();
      };

      // Back accretion disk + subtle gravitational lensing outer halo
      drawAccretionHalf(false);
      drawPhotonLoop(16, 42, 0.16 + smoothBass * 0.18, 1.05, -now * 0.0001);

      // Soft outer lensing haze around the event horizon
      const hazeR = bhR * 1.5;
      const haze = ctx.createRadialGradient(cx, cy, bhR * 0.88, cx, cy, hazeR);
      haze.addColorStop(0, `rgba(${meshBrightRgb}, ${(0.16 * vizFade * (0.8 + smoothBass * 0.85)).toFixed(3)})`);
      haze.addColorStop(0.28, `rgba(${meshRgb}, ${(0.07 * vizFade).toFixed(3)})`);
      haze.addColorStop(1, `rgba(${meshRgb}, 0)`);
      ctx.fillStyle = haze;
      ctx.beginPath();
      ctx.arc(cx, cy, hazeR, 0, Math.PI * 2);
      ctx.fill();

      // Event horizon shadow (eclipses warp stars & back accretion disk)
      const shadow = ctx.createRadialGradient(cx, cy, bhR * 0.72, cx, cy, bhR * 1.02);
      shadow.addColorStop(0, `rgba(7, 7, 7, ${(0.95 * vizFade).toFixed(3)})`);
      shadow.addColorStop(0.9, `rgba(9, 9, 9, ${(0.92 * vizFade).toFixed(3)})`);
      shadow.addColorStop(1, 'rgba(17, 17, 17, 0)');
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.arc(cx, cy, bhR * 1.02, 0, Math.PI * 2);
      ctx.fill();

      // Crisp audio-reactive photon ring hugging the event horizon rim
      drawPhotonLoop(0, 30, 0.36 + smoothMid * 0.32, 1.45, now * 0.00012);

      // Front accretion disk crossing in front of the shadow
      drawAccretionHalf(true);
    }

    if (!staticPass) {
      rafId = requestAnimationFrame(draw);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    canvas = document.getElementById('mesh-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    if (!ctx) return;

    resize();
    refreshColor();
    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(draw);
    }

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', () => {
      if (prefersReducedMotion) return;
      if (document.hidden) {
        cancelAnimationFrame(rafId);
      } else {
        rafId = requestAnimationFrame(draw);
      }
    });
  });

  window.meshBg = {
    refreshColor,
  };
})();
