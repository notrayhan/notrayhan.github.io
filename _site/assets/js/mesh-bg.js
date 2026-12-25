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

  // Accurately proportioned 118-column Miller projection ASCII dot-matrix world map
  const WORLD_ASCII = [
    "                  :++..:. ::#:+++:.     :##########+.                       :+.      .:+#######::: :.   :: .          ",
    ".     .:+::..   ..:::####:.:+.+####+:    +#########+             .:::      .+.  .#++#################+++####:::      .",
    "++.  :###############+++++:+##+#: ++#+.  .######+:.            .+######+.:.++++#+#++#################################+",
    ".:+:.++#######################++..:+#+.  .###+.    :++.      .+##+:###++#############################################.",
    "     +#####++###############:  . :#+..    .++               :###+ ++#########################################+:++++:. ",
    "       ::.    .:#############:.  .#####                  #.  ::#. +#####################################:    .++      ",
    "     .         ..###############:+######+              .++#.:+++#######################################++:   :+.      ",
    "                 .+##################+::++               :+#############################################++            ",
    "                  :#################++:.                ::+##+#:####:..+##+.###########################:.+.           ",
    "                  .###############+:.                   ###: . ::++++##++## +####################+:++   +             ",
    "                   :+############+.                     :#+++#+.  ..::+####+######################. +.++:             ",
    "                     ++#####+++++                      .########++#+++#####+######################+  .                ",
    "                      ::###:    :                    .+###############:+###+++:+:################+.                   ",
    "        .               .##+:::  +::..               :#################.#####+.  .+###+: +###++.  .                   ",
    "                           ::+++                     :##################:#+:       +#.   .:###:   :.                  ",
    "                               :.:+##++:              :##################+#:       .+:     :.:.  ..:                  ",
    "                                 :########:             ::: .:############:               .++  :+:  .                 ",
    "                                .##########+::.               ##########:                  :+.:++.: . +::.  .         ",
    "                                .##############+               +#######+                     .:.   .    +++:. .       ",
    "                                 .############+                +########. ..                       ..++. +            ",
    "                                   .##########.               .#######+: +#.                     .:#####+#+          .",
    "                                    #######+:.                 :######:  +:                     ############.    .    ",
    "                                   .#######.                    +####:                          +###########+         ",
    "                                   :####++                       ++:.                           :++:. .+####:      .  ",
    "                                   ####+.                                                               .::.       .: ",
    "                                  .###                                                                    +.     .+.  ",
    "                                  :##.                                           .                               ..   ",
    "                                  .#+  .                                                                              "
  ];

  // Exact coordinates of places lived (steady illuminated dots, no lines, no text, no beeping)
  // WA: Seattle / Bellevue | IE: Athlone | ID: Jakarta / Indonesia
  const LIVED_PINS = [
    { col: 19, row: 7 },   // Washington
    { col: 56, row: 6 },   // Ireland
    { col: 93, row: 18 },  // Indonesia (Jakarta / Java)
  ];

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

  function drawWorldMap() {
    if (!ctx || width < 260) return;

    // Recede map brightness smoothly when black hole audio visualizer plays
    const mapFade = Math.max(0.18, 1 - vizFade * 0.82);

    const cols = 118;
    const rows = 28;

    // Determine font size so each character fits precisely into the grid
    const targetW = Math.min(width - 24, 1340);
    const approxCharW = targetW / cols;
    const fontSize = Math.max(8, Math.min(16, Math.floor(approxCharW / 0.60)));
    const fontStr = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;

    ctx.save();
    ctx.textBaseline = 'top';
    ctx.font = fontStr;

    const sampleMetrics = ctx.measureText('M');
    const actualCharW = sampleMetrics.width || (fontSize * 0.6);
    const cellW = actualCharW;
    const cellH = Math.round(fontSize * 1.32);

    const mapW = cols * cellW;
    const mapH = rows * cellH;

    const startX = Math.round((width - mapW) * 0.5);
    const startY = Math.round(Math.max(16, (height - mapH) * 0.44));

    // 1. Draw base ASCII world map (solid characters: #, +, :, .)
    ctx.fillStyle = `rgba(${meshRgb}, ${(0.30 * mapFade).toFixed(3)})`;
    for (let r = 0; r < rows; r++) {
      const line = WORLD_ASCII[r];
      if (!line) continue;
      ctx.fillText(line, startX, startY + r * cellH);
    }

    // 2. Draw ASCII character markers for places lived (exact monospace glyphs: @)
    ctx.fillStyle = `rgba(${meshBrightRgb}, ${(0.98 * mapFade).toFixed(3)})`;
    for (const pin of LIVED_PINS) {
      const px = startX + pin.col * cellW;
      const py = startY + pin.row * cellH;

      // Draw subtle backing clearing block so the ASCII marker is crisp
      ctx.fillStyle = 'rgba(17, 17, 17, 0.85)';
      ctx.fillRect(px - 1, py - 1, cellW + 2, cellH + 2);

      // Render canonical ASCII location marker (@) in bright accent color
      ctx.fillStyle = `rgba(${meshBrightRgb}, ${(0.98 * mapFade).toFixed(3)})`;
      ctx.fillText('@', px, py);
    }

    ctx.restore();
  }

  function draw(now, staticPass = false) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    // 1. Static quiet ASCII dot-matrix world map layer
    drawWorldMap();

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
        const binIdx = i < half ? i : RING_PTS - 1 - i;
        const mapped = usable > 0 ? (binIdx / half) * (usable - 1) : 0;
        const i0 = Math.floor(mapped);
        const i1 = Math.min(usable - 1, i0 + 1);
        const f = mapped - i0;
        const val = usable > 0 ? (bins[i0] * (1 - f) + bins[i1] * f) / 255 : 0;
        smoothRing[i] += (val - smoothRing[i]) * 0.32;
        ringDraw[i] = smoothRing[i] * smoothRing[i];
      }

      // Tilted accretion disk geometry
      const diskTilt = -0.32;
      const diskSquash = 0.24;
      const diskSpeed = 1 + smoothBass * 1.9;

      // Advance orbiting accretion particles
      for (const dp of diskParticles) {
        dp.angle = (dp.angle + dp.speed * diskSpeed) % (Math.PI * 2);
      }

      const drawAccretionHalf = (isFront) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(diskTilt);
        ctx.beginPath();
        if (isFront) {
          ctx.rect(-width, 0, width * 2, height);
        } else {
          ctx.rect(-width, -height, width * 2, height);
        }
        ctx.clip();

        // 3 concentric faint accretion bands
        for (let b = 0; b < 3; b++) {
          const rx = bhR * (1.35 + b * 0.38) + smoothBass * (18 + b * 8);
          const ry = rx * diskSquash;
          const bandAlpha = (0.13 - b * 0.03 + smoothBass * 0.12) * vizFade * (isFront ? 1.0 : 0.65);
          ctx.strokeStyle = `rgba(${meshBrightRgb}, ${Math.max(0, bandAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.0 + b * 0.4;
          ctx.setLineDash([8 + b * 4, 10 + b * 6]);
          ctx.lineDashOffset = (b % 2 === 0 ? 1 : -1) * now * 0.015;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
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

  function initMeshBg() {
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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMeshBg);
  } else {
    initMeshBg();
  }

  window.meshBg = {
    refreshColor,
  };
})();
