(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let canvas = null;
  let ctx = null;
  let width = 0;
  let height = 0;
  let mapParticles = [];
  let vizFade = 0;
  let smoothBass = 0;
  let smoothMid = 0;
  let rafId = 0;
  let meshRgb = '224, 108, 108';
  let meshBrightRgb = '240, 144, 144';
  let baseR = 224, baseG = 108, baseB = 108;
  let brightR = 240, brightG = 144, brightB = 144;
  const SMOOTH_BINS = new Float32Array(48);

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
    const b = meshRgb.split(',').map((n) => parseInt(n.trim(), 10) || 0);
    const br = meshBrightRgb.split(',').map((n) => parseInt(n.trim(), 10) || 0);
    baseR = b[0] || 224; baseG = b[1] || 108; baseB = b[2] || 108;
    brightR = br[0] || 240; brightG = br[1] || 144; brightB = br[2] || 144;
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
          c,
          r,
          ch: pin ? '@' : ch,
          isPin: pin,
          ox,
          oy,
        });
      }
    }

    if (prefersReducedMotion) {
      draw(0, true);
    }
  }

  function updateAndDrawMap(now, energy) {
    if (!ctx || mapParticles.length === 0) return;

    const cols = 118;
    const targetW = Math.min(width - 24, 1340);
    const approxCharW = targetW / cols;
    const fontSize = Math.max(8, Math.min(16, Math.floor(approxCharW / 0.60)));
    const cellW = fontSize * 0.60;
    const cellH = Math.round(fontSize * 1.32);

    ctx.save();
    ctx.textBaseline = 'top';
    ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`;

    const mouseRadius = 34;
    const mouseRadiusSq = mouseRadius * mouseRadius;
    const GLITCH_GLYPHS = ['#', '+', ':', '*', '?', '/', '%', '0', '1', '~', '='];
    const glitchAllowed = !prefersReducedMotion && mouseActive;
    const glitchStep = Math.floor(now / 110);

    const isMobile = width < 640;
    // Dynamic headroom: calm base for verses, explosive surge when the track drops hard
    const baseAmp = isMobile ? 8 : 12;
    const bassPunch = Math.pow(Math.max(0, smoothBass), 1.8) * (isMobile ? 12 : 20);
    const dynamicMaxAmp = baseAmp + bassPunch;

    for (let i = 0; i < mapParticles.length; i++) {
      const p = mapParticles[i];

      let ch = p.ch;
      let py = p.oy;
      let px = p.ox;
      let isExcited = false;
      let amp = 0;

      // 1. Audio-reactive Joy Division topography modulation (explosive dynamic response)
      if (!prefersReducedMotion && vizFade > 0.001) {
        // Musical frequency mapping across longitudes
        const normC = p.c / 117;
        const binIdx = Math.min(24, Math.floor(Math.sin(normC * Math.PI) * 14 + normC * 10));
        const bandEnergy = SMOOTH_BINS[Math.max(0, binIdx)];

        // Traveling wave across continents
        const wave = Math.sin(p.c * 0.22 + now * 0.0016 + p.r * 0.35);
        const crestFactor = Math.pow(Math.max(0, (wave + 1) * 0.5), 2.0);

        // Dynamic activity: punchy response to bass drops & guitar swells
        const activity = bandEnergy * 0.25 + (bandEnergy * crestFactor * 0.85) + (smoothBass * crestFactor * 0.65);
        amp = Math.max(0, activity * dynamicMaxAmp * vizFade);

        // Concentric sonar pulse from the 3 lived station pins (Seattle, Athlone, Jakarta)
        let minPinDist = 999;
        for (let k = 0; k < LIVED_PINS.length; k++) {
          const pin = LIVED_PINS[k];
          const dc = p.c - pin.col;
          const dr = (p.r - pin.row) * 1.8;
          const d = Math.hypot(dc, dr);
          if (d < minPinDist) minPinDist = d;
        }
        const pulse = Math.sin(minPinDist * 0.50 - now * 0.0035);
        const pulseGlow = Math.max(0, pulse) * Math.pow(smoothBass, 1.5) * 0.38 * vizFade;

        py = p.oy - amp;

        // Joy Division peak crests: erupt into '^' when the track surges
        if (!p.isPin && amp > 3.0) {
          if (amp > dynamicMaxAmp * 0.70) {
            ch = '^';
          } else if (amp > dynamicMaxAmp * 0.42 && p.ch !== '#') {
            ch = '+';
          }
        }
      }

      // Base opacity + dynamic elevation boost
      const elevationBoost = (amp / dynamicMaxAmp) * 0.28;
      let alpha = 0.24 + elevationBoost;

      // 2. Retro CRT mouse interaction: gentle phosphor beam excitation & stepped glyph decode
      if (glitchAllowed) {
        const dxM = px - mouseX;
        const dyM = py - mouseY;
        const distSq = dxM * dxM + dyM * dyM;
        if (distSq < mouseRadiusSq) {
          const dist = Math.sqrt(distSq);
          const intensity = 1 - dist / mouseRadius;
          isExcited = true;
          alpha = Math.min(0.72, alpha + intensity * 0.30);

          if (!p.isPin && intensity > 0.45) {
            const seed = Math.abs((glitchStep + i * 7) % GLITCH_GLYPHS.length);
            ch = GLITCH_GLYPHS[seed];
          }
        }
      }

      // 3. Smooth continuous color cross-fade (0 = base phosphor, 1 = bright phosphor)
      const colorFactor = Math.min(1, Math.max(0, (amp / dynamicMaxAmp) * 0.55 + (isExcited ? 0.70 : 0) + vizFade * 0.45));
      const r = Math.round(baseR + (brightR - baseR) * colorFactor);
      const g = Math.round(baseG + (brightG - baseG) * colorFactor);
      const b = Math.round(baseB + (brightB - baseB) * colorFactor);

      // 4. Render character
      if (p.isPin) {
        ctx.fillStyle = 'rgba(17, 17, 17, 0.85)';
        ctx.fillRect(px - 1, py - 1, cellW + 2, cellH + 2);
        const pinAlpha = Math.min(1.0, isExcited ? 1.0 : (0.86 + smoothBass * 0.14 * vizFade));
        ctx.fillStyle = `rgba(${brightR}, ${brightG}, ${brightB}, ${pinAlpha.toFixed(3)})`;
        ctx.fillText('@', px, py);
      } else {
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
        ctx.fillText(ch, px, py);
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

    const energy = window.retroAudio?.getEnergy?.() || { active: false, bass: 0, mid: 0, bins: null };
    const targetFade = energy.active && !staticPass ? 1 : 0;
    // Gentle analog fade rate (smooth ~400ms decay when paused)
    const fadeRate = energy.active ? 4.5 : 2.4;
    vizFade += (targetFade - vizFade) * Math.min(1, fadeRate * dt);
    if (vizFade < 0.002) vizFade = 0;

    // Punchy bass attack, smooth musical decay
    const bassSpeed = (energy.bass * vizFade > smoothBass) ? 22 : 6;
    smoothBass += (energy.bass * vizFade - smoothBass) * Math.min(1, bassSpeed * dt);
    smoothMid += (energy.mid * vizFade - smoothMid) * Math.min(1, 10 * dt);

    // Smooth FFT bin tracking with fast punchy attack (24) and analog decay (4.8)
    const bins = energy.bins;
    const usable = bins ? Math.min(bins.length, 48) : 0;
    for (let b = 0; b < 48; b++) {
      const target = (energy.active && b < usable) ? (bins[b] / 255) : 0;
      const speed = target > SMOOTH_BINS[b] ? 24 : 4.8;
      SMOOTH_BINS[b] += (target - SMOOTH_BINS[b]) * Math.min(1, speed * dt);
    }

    // Audio-reactive ASCII world map (Joy Division topography directly modulates the map)
    updateAndDrawMap(timeStamp, energy);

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
