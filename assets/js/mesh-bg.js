(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let canvas = null;
  let ctx = null;
  let width = 0;
  let height = 0;
  let mapParticles = [];
  const PULSAR_ROWS = 36;
  const PULSAR_COLS = 88;
  let pulsarWaves = Array.from({ length: PULSAR_ROWS }, () => new Float32Array(PULSAR_COLS));
  let pulsarSmooth = new Float32Array(PULSAR_COLS);
  let vizFade = 0;
  let smoothBass = 0;
  let smoothMid = 0;
  const RING_PTS = 96;
  const smoothRing = new Float32Array(RING_PTS);
  const ringDraw = new Float32Array(RING_PTS);
  let rafId = 0;
  let meshRgb = '224, 108, 108';
  let meshBrightRgb = '240, 144, 144';

  // Mouse interaction state
  let mouseX = -9999;
  let mouseY = -9999;
  let mouseActive = false;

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

  // Exact coordinates of places lived (WA: Seattle/Bellevue | IE: Athlone | ID: Jakarta/Indonesia)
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

    // Infall stars for visualizer (26 stars spiraling into the black hole)
    warpStars = Array.from({ length: 26 }, () => ({
      angle: Math.random() * Math.PI * 2,
      dist: 0.22 + Math.random() * 0.86,
      speed: 0.0005 + Math.random() * 0.0008,
      swirl: 0.0007 + Math.random() * 0.0011,
      char: ['*', '+', ':', '.'][Math.floor(Math.random() * 4)],
    }));

    // Accretion disk particles (64 orbiting ASCII characters across 3 radii bands)
    const DISK_GLYPHS = ['#', '%', '=', '*', '+', '~', '-', ':'];
    diskParticles = Array.from({ length: 64 }, (_, idx) => ({
      angle: (idx / 64) * Math.PI * 2 + Math.random() * 0.2,
      radiusMult: 1.08 + Math.random() * 1.05,
      speed: (0.0024 + Math.random() * 0.0028) * (Math.random() > 0.08 ? 1 : 1),
      char: DISK_GLYPHS[idx % DISK_GLYPHS.length],
      alpha: 0.35 + Math.random() * 0.55,
    }));

    // Build interactive map character particle grid
    const cols = 118;
    const rows = 28;
    const targetW = Math.min(width - 24, 1340);
    const approxCharW = targetW / cols;
    const fontSize = Math.max(8, Math.min(16, Math.floor(approxCharW / 0.60)));
    const actualCharW = fontSize * 0.60;
    const cellW = actualCharW;
    const cellH = Math.round(fontSize * 1.32);
    const mapW = cols * cellW;
    const mapH = rows * cellH;
    const startX = Math.round((width - mapW) * 0.5);
    const startY = Math.round(Math.max(16, (height - mapH) * 0.44));

    mapParticles = [];
    const isPin = (c, r) => LIVED_PINS.some((p) => p.col === c && p.row === r);

    for (let r = 0; r < rows; r++) {
      const line = WORLD_ASCII[r] || '';
      for (let c = 0; c < cols; c++) {
        const ch = line[c];
        if (!ch || ch === ' ') continue;
        const pin = isPin(c, r);
        const ox = startX + c * cellW;
        const oy = startY + r * cellH;
        mapParticles.push({
          ch: pin ? '@' : ch,
          isPin: pin,
          ox,
          oy,
          x: ox,
          y: oy,
          vx: 0,
          vy: 0,
        });
      }
    }

    if (prefersReducedMotion) {
      draw(0, true);
    }
  }

  function updateAndDrawMap(now) {
    if (!ctx || mapParticles.length === 0) return;

    const mapFade = Math.max(0.16, 1 - vizFade * 0.82);
    const cols = 118;
    const targetW = Math.min(width - 24, 1340);
    const approxCharW = targetW / cols;
    const fontSize = Math.max(8, Math.min(16, Math.floor(approxCharW / 0.60)));
    const cellW = fontSize * 0.60;
    const cellH = Math.round(fontSize * 1.32);

    ctx.save();
    ctx.textBaseline = 'top';
    ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;

    const cx = width * 0.5;
    const cy = height * 0.5;
    const bhR = Math.min(width, height) * 0.20 + smoothBass * 18;
    const mouseRadius = 46;
    const mouseRadiusSq = mouseRadius * mouseRadius;

    // Physics step & render each ASCII particle
    for (let i = 0; i < mapParticles.length; i++) {
      const p = mapParticles[i];

      if (!prefersReducedMotion) {
        // 1. Snappy spring force pulling back to origin
        const dxOrig = p.ox - p.x;
        const dyOrig = p.oy - p.y;
        p.vx += dxOrig * 0.18;
        p.vy += dyOrig * 0.18;

        // 2. Subtle, quiet mouse repulsion (gentle displacement within ~1-3 character widths)
        if (mouseActive) {
          const dxM = p.x - mouseX;
          const dyM = p.y - mouseY;
          const distSq = dxM * dxM + dyM * dyM;
          if (distSq < mouseRadiusSq && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const force = (1 - dist / mouseRadius) * 1.1;
            p.vx += (dxM / dist) * force;
            p.vy += (dyM / dist) * force;
          }
        }

        // 3. Gravitational lensing pull toward black hole when music plays
        if (vizFade > 0.05) {
          const dxBH = cx - p.x;
          const dyBH = cy - p.y;
          const distBHSq = dxBH * dxBH + dyBH * dyBH;
          if (distBHSq < (bhR * 2.2) * (bhR * 2.2) && distBHSq > 100) {
            const distBH = Math.sqrt(distBHSq);
            const grav = (1 - distBH / (bhR * 2.2)) * 0.9 * vizFade;
            p.vx += (dxBH / distBH) * grav;
            p.vy += (dyBH / distBH) * grav;
          }
        }

        // High damping for crisp, controlled return
        p.vx *= 0.68;
        p.vy *= 0.68;
        p.x += p.vx;
        p.y += p.vy;
      } else {
        p.x = p.ox;
        p.y = p.oy;
      }

      // Render character
      if (p.isPin) {
        // Background clearing block
        ctx.fillStyle = 'rgba(17, 17, 17, 0.85)';
        ctx.fillRect(p.x - 1, p.y - 1, cellW + 2, cellH + 2);

        // Highlighted accent glyph
        ctx.fillStyle = `rgba(${meshBrightRgb}, ${(0.98 * mapFade).toFixed(3)})`;
        ctx.fillText('@', p.x, p.y);
      } else {
        // Base land characters
        ctx.fillStyle = `rgba(${meshRgb}, ${(0.30 * mapFade).toFixed(3)})`;
        ctx.fillText(p.ch, p.x, p.y);
      }
    }

    ctx.restore();
  }

  let lastFrameTime = 0;

  function draw(now, staticPass = false) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    const timeStamp = now || performance.now();
    const dt = lastFrameTime > 0 ? Math.min(0.1, (timeStamp - lastFrameTime) / 1000) : 0.016;
    lastFrameTime = timeStamp;

    // 1. Interactive ASCII world map layer
    updateAndDrawMap(timeStamp);

    const energy = window.retroAudio?.getEnergy?.() || { active: false, bass: 0, mid: 0, bins: null };
    const targetFade = energy.active && !staticPass ? 1 : 0;
    // Delta-time based smooth fade: completes in ~350ms regardless of frame rate
    const fadeRate = energy.active ? 4.5 : 3.2;
    vizFade += (targetFade - vizFade) * Math.min(1, fadeRate * dt);
    if (vizFade < 0.004) vizFade = 0;
    smoothBass += (energy.bass * vizFade - smoothBass) * Math.min(1, 10 * dt);
    smoothMid += (energy.mid * vizFade - smoothMid) * Math.min(1, 10 * dt);

    // 2. Joy Division Pulsar Waveform Visualizer (CP 1919 Radio Pulsar Topography in ASCII)
    if (vizFade > 0.01 && !staticPass) {
      try {
        const bins = energy.bins;
        const usable = bins ? Math.min(bins.length, 48) : 0;

        // Multi-band frequency mapping across all ridges (full 3D mountain landscape)
        const halfCols = Math.floor(PULSAR_COLS / 2);
        const gaussian = (x, s) => Math.exp(-(x * x) / (2 * s * s));

        // Visualizer dimensions: responsive to mobile and desktop
        const isMobileScreen = width < 640;
        const activeCols = isMobileScreen ? 44 : 88;
        const activeRows = isMobileScreen ? 22 : 36;
        const waveWidth = isMobileScreen ? Math.max(260, width - 24) : Math.max(300, width - 96);
        const colW = waveWidth / activeCols;

        // Keep ridges comfortably framed between the header/mobile-bar and bottom taskbar/deck
        const topBound = isMobileScreen ? 56 : 92;
        const bottomOffset = isMobileScreen ? 180 : 160;
        const availableHeight = Math.max(220, height - bottomOffset);
        const rowSpacing = Math.min(15, Math.max(7, availableHeight / activeRows));
        const startX = Math.round((width - waveWidth) * 0.5);
        const startY = Math.round(topBound + (availableHeight - (activeRows * rowSpacing)) * 0.5);

        const fontSize = Math.max(8, Math.min(13, Math.round(colW * 1.15)));
        ctx.save();
        ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Draw ridges back-to-front (r = activeRows - 1 down to 0) for 3D occlusion
        for (let r = activeRows - 1; r >= 0; r--) {
          const baseY = startY + r * rowSpacing;
          const rowNorm = 1 - r / activeRows;
          const rowAlpha = (0.35 + rowNorm * 0.62) * vizFade;

          // Band assignment: front rows = bass, middle rows = mids/melody, top rows = highs
          const bandFrac = r / (activeRows - 1);
          const binStart = Math.floor(Math.pow(bandFrac, 1.4) * Math.max(0, usable - 6));
          const binEnd = Math.min(usable - 1, binStart + 5);

          let bandEnergy = 0;
          if (usable > 0) {
            let bSum = 0;
            for (let b = binStart; b <= binEnd; b++) bSum += bins[b];
            bandEnergy = (bSum / (binEnd - binStart + 1)) / 255;
          }

          // Path coordinates for this ridge
          const ridgePts = [];
          for (let j = 0; j < activeCols; j++) {
            const normX = (j / (activeCols - 1)) * 2 - 1;
            const envelope = gaussian(normX, 0.32);

            // Organic telemetry harmonics across each column
            const harmonic = Math.sin(j * 0.32 + (now || 0) * 0.0025 + r * 0.38) * 0.28
                           + Math.cos(j * 0.64 - (now || 0) * 0.0018 + r * 0.55) * 0.18;
            const peakActivity = Math.max(0, bandEnergy * 1.4 + harmonic * bandEnergy);
            // Calibrate peak amplitude so peaks never get cut off at the top
            const maxAmp = isMobileScreen ? 44 : 68;
            const amp = peakActivity * maxAmp * (0.85 + smoothBass * 0.8) * envelope * vizFade;

            const px = startX + j * colW;
            const py = baseY - amp;
            ridgePts.push({ px, py, amp, normX });
          }

          // Render ASCII characters along the ridge contour directly on the canvas without artificial occlusion boxes
          for (let j = 0; j < ridgePts.length; j++) {
            const pt = ridgePts[j];
            // Fade the flat outer wings so the ridge edges dissolve organically into the canvas
            const wingFade = Math.min(1, Math.max(0, (1 - Math.abs(pt.normX)) / 0.18));
            const charAlpha = rowAlpha * (pt.amp > 3 ? 1 : wingFade * 0.45);
            if (charAlpha < 0.04) continue;

            let ch = '-';
            if (pt.amp > 42) ch = '#';
            else if (pt.amp > 26) ch = '^';
            else if (pt.amp > 15) ch = '+';
            else if (pt.amp > 7) ch = ':';
            else if (pt.amp > 2) ch = '~';

            ctx.fillStyle = `rgba(${meshBrightRgb}, ${charAlpha.toFixed(3)})`;
            ctx.fillText(ch, pt.px, pt.py);
          }
        }

        ctx.restore();
      } catch (err) {
        window.__vizErr = err.message + ' ' + err.stack;
      }
    }

    if (!staticPass) {
      window.__drawFrameCount = (window.__drawFrameCount || 0) + 1;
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

    // Mouse tracking over wallpaper
    window.addEventListener('pointermove', (e) => {
      const isOverWindow = !!e.target.closest('.os-window, #taskbar, .mobile-bar, #tape-deck, .desktop-icons');
      if (isOverWindow) {
        mouseActive = false;
      } else {
        mouseActive = true;
        mouseX = e.clientX;
        mouseY = e.clientY;
      }
    });

    window.addEventListener('pointerleave', () => {
      mouseActive = false;
    });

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
    getVizFade: () => vizFade,
  };
})();
