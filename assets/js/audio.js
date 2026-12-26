(() => {
  let sfxEnabled = true;

  function ensureContext() {
    if (!window.__globalAudioCtx && typeof window.AudioContext === 'function') {
      window.__globalAudioCtx = new window.AudioContext();
    }
    const ctx = window.__globalAudioCtx;
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function blip(freq = 520, duration = 0.04, gainValue = 0.035) {
    if (!sfxEnabled) return;
    const ctx = ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  function updateSfxButton() {
    const btn = document.getElementById('sfx-toggle');
    if (!btn) return;
    btn.textContent = sfxEnabled ? 'sfx: on' : 'sfx: off';
    btn.setAttribute('aria-pressed', sfxEnabled ? 'true' : 'false');
    btn.classList.toggle('is-on', sfxEnabled);
  }

  function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    if (sfxEnabled) {
      ensureContext();
      blip(660, 0.045, 0.03);
    }
    updateSfxButton();
  }

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '--:--';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function initTapeDeck() {
    const deck = document.getElementById('tape-deck');
    const playBtn = document.getElementById('deck-play-btn');
    const seekSlider = document.getElementById('deck-seek');
    const muteBtn = document.getElementById('deck-mute-btn');
    const volSlider = document.getElementById('deck-volume');
    const volPct = document.getElementById('deck-vol-pct');
    const statusEl = document.getElementById('deck-status');
    const timeEl = document.getElementById('deck-time');
    const bars = Array.from(deck.querySelectorAll('.deck-bars span'));
    const audioEl = document.getElementById('whatnow-audio');
    if (!deck || !playBtn || !statusEl || !audioEl) return;

    const VOL_KEY = 'rayhan-volume';
    const DEFAULT_VOL = 0.25;
    const toGain = (v) => v * v;
    let lastVol = DEFAULT_VOL;
    let isMuted = false;
    let isSeeking = false;
    let mediaSource = null;
    let analyser = null;
    let freqData = null;
    let gainNode = null;
    let vizRaf = 0;
    let smoothBars = new Array(bars.length).fill(0);
    let audioEnergy = { active: false, bass: 0, mid: 0, bins: null };
    try {
      const saved = parseFloat(localStorage.getItem(VOL_KEY));
      if (Number.isFinite(saved) && saved >= 0 && saved <= 1) lastVol = saved;
    } catch (_) {}

    let currentVol = lastVol;
    audioEl.loop = true;
    audioEl.volume = toGain(currentVol);
    if (volSlider) volSlider.value = String(currentVol);

    function ensureGainNode() {
      if (gainNode) return gainNode;
      const ctx = ensureContext();
      if (!ctx) return null;
      try {
        if (!audioEl.__mediaSource) {
          audioEl.__mediaSource = ctx.createMediaElementSource(audioEl);
        }
        mediaSource = audioEl.__mediaSource;
        analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.78;
        freqData = new Uint8Array(analyser.frequencyBinCount);
        gainNode = ctx.createGain();
        gainNode.gain.setValueAtTime(isMuted ? 0 : toGain(currentVol), ctx.currentTime);
        // Tap analyser before gain so visualizers stay accurate even at low volume
        mediaSource.disconnect();
        mediaSource.connect(analyser);
        analyser.connect(gainNode);
        gainNode.connect(ctx.destination);
        audioEl.volume = 1;
        return gainNode;
      } catch (err) {
        console.warn('ensureGainNode error:', err);
        return null;
      }
    }

    function updateVisualizer() {
      const playing = !audioEl.paused && !audioEl.ended;
      if (analyser && freqData && playing && !isMuted) {
        analyser.getByteFrequencyData(freqData);
        const usable = Math.min(freqData.length, 48);

        let bassSum = 0;
        let midSum = 0;
        for (let i = 0; i < 20; i++) {
          const v = freqData[i] / 255;
          if (i < 6) bassSum += v;
          else midSum += v;
        }
        audioEnergy.active = true;
        audioEnergy.bass = bassSum / 6;
        audioEnergy.mid = midSum / 14;
        audioEnergy.bins = freqData;

        // Logarithmic-ish frequency spread across the 10 deck bars
        for (let i = 0; i < bars.length; i++) {
          const start = Math.floor(Math.pow(i / bars.length, 1.55) * usable);
          const end = Math.max(start + 1, Math.floor(Math.pow((i + 1) / bars.length, 1.55) * usable));
          let sum = 0;
          for (let j = start; j < end; j++) sum += freqData[j] / 255;
          const raw = sum / (end - start);
          smoothBars[i] = smoothBars[i] * 0.45 + raw * 0.55;
          const px = Math.max(2, Math.round(smoothBars[i] * 16));
          bars[i].style.height = `${px}px`;
        }
      } else {
        audioEnergy.active = false;
        audioEnergy.bass *= 0.85;
        audioEnergy.mid *= 0.85;
        for (let i = 0; i < bars.length; i++) {
          smoothBars[i] *= 0.82;
          const px = Math.max(2, Math.round(smoothBars[i] * 16));
          bars[i].style.height = `${px}px`;
        }
      }

      if (playing || smoothBars.some((v) => v > 0.02)) {
        vizRaf = requestAnimationFrame(updateVisualizer);
      } else {
        vizRaf = 0;
      }
    }

    function startVizLoop() {
      if (!vizRaf) vizRaf = requestAnimationFrame(updateVisualizer);
    }

    window.retroAudio.getEnergy = () => audioEnergy;

    function applyGainSmooth(target) {
      const gain = toGain(target);
      const node = gainNode;
      const ctx = ensureContext();
      if (node && ctx) {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
        // Exponential ramp eliminates zipper/scratchy clicks when dragging volume
        node.gain.cancelScheduledValues(ctx.currentTime);
        node.gain.setTargetAtTime(gain, ctx.currentTime, 0.02);
      } else {
        audioEl.volume = gain;
      }
    }

    function renderVolume() {
      const eff = isMuted ? 0 : currentVol;
      const pct = Math.round(eff * 100);
      if (volSlider) volSlider.value = String(eff);
      if (volPct) volPct.textContent = `${pct}%`;
      if (muteBtn) {
        const mutedState = isMuted || eff === 0;
        muteBtn.textContent = mutedState ? 'mute' : 'vol';
        muteBtn.classList.toggle('is-muted', mutedState);
        muteBtn.setAttribute('aria-pressed', mutedState ? 'true' : 'false');
        muteBtn.setAttribute('aria-label', mutedState ? 'Unmute audio' : 'Mute audio');
      }
    }

    function updateTime() {
      if (!timeEl) return;
      timeEl.textContent = `${formatTime(audioEl.currentTime)} / ${formatTime(audioEl.duration)}`;
      if (seekSlider && !isSeeking && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
        seekSlider.value = String(Math.round((audioEl.currentTime / audioEl.duration) * 1000));
      }
    }

    function renderDeck() {
      const playing = !audioEl.paused && !audioEl.ended;
      deck.classList.toggle('is-playing', playing);
      playBtn.textContent = playing ? '[||]' : '[>]';
      playBtn.setAttribute('aria-label', playing ? 'Pause blur by what now' : 'Play blur by what now');
      statusEl.textContent = playing ? 'playing' : 'paused';
      if (audioEl.currentTime === 0 && !playing) {
        statusEl.textContent = 'ready';
      }
      updateTime();
      renderVolume();
      if (playing) startVizLoop();
    }

    audioEl.addEventListener('loadedmetadata', updateTime);
    audioEl.addEventListener('timeupdate', updateTime);
    audioEl.addEventListener('play', renderDeck);
    audioEl.addEventListener('pause', renderDeck);
    audioEl.addEventListener('ended', () => {
      audioEl.currentTime = 0;
      audioEl.play().catch(() => renderDeck());
    });

    if (seekSlider) {
      seekSlider.addEventListener('input', () => {
        isSeeking = true;
        if (timeEl && Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
          const previewSec = (parseFloat(seekSlider.value) / 1000) * audioEl.duration;
          timeEl.textContent = `${formatTime(previewSec)} / ${formatTime(audioEl.duration)}`;
        }
      });

      const commitSeek = () => {
        if (Number.isFinite(audioEl.duration) && audioEl.duration > 0) {
          audioEl.currentTime = (parseFloat(seekSlider.value) / 1000) * audioEl.duration;
        }
        isSeeking = false;
        updateTime();
      };
      seekSlider.addEventListener('change', commitSeek);
      seekSlider.addEventListener('pointerup', commitSeek);
    }

    if (volSlider) {
      volSlider.addEventListener('input', () => {
        const v = Math.min(1, Math.max(0, parseFloat(volSlider.value)));
        currentVol = v;
        isMuted = v === 0;
        if (v > 0) lastVol = v;
        ensureGainNode();
        applyGainSmooth(isMuted ? 0 : currentVol);
        renderVolume();
      });

      volSlider.addEventListener('change', () => {
        try { localStorage.setItem(VOL_KEY, String(currentVol)); } catch (_) {}
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        blip(420, 0.03, 0.02);
        ensureGainNode();
        if (isMuted || currentVol === 0) {
          isMuted = false;
          currentVol = lastVol > 0 ? lastVol : DEFAULT_VOL;
        } else {
          lastVol = currentVol;
          isMuted = true;
        }
        applyGainSmooth(isMuted ? 0 : currentVol);
        renderVolume();
      });
    }

    playBtn.addEventListener('click', async () => {
      blip(440, 0.04, 0.025);
      const ctx = ensureContext();
      if (ctx && ctx.state === 'suspended') {
        try { await ctx.resume(); } catch (_) {}
      }
      if (audioEl.paused) {
        ensureGainNode();
        applyGainSmooth(isMuted ? 0 : currentVol);
        audioEl.play().catch(() => {
          statusEl.textContent = 'click again';
        });
      } else {
        audioEl.pause();
      }
    });

    // Start visually showing saved volume (25% default) while keeping audio paused
    audioEl.muted = false;
    renderDeck();
  }

  // 1-Bit Bayer Dither with animated matrix dissolve & ambient phosphor shimmer
  function initDeckDither() {
    const img = document.querySelector('#tape-deck .deck-cover');
    if (!img) return;

    const size = 38;
    const canvas = document.createElement('canvas');
    canvas.className = 'deck-cover deck-dither';
    canvas.width = size;
    canvas.height = size;
    canvas.style.cursor = 'pointer';
    canvas.title = 'click to play / hover to reveal';

    const bayer4 = [
       0,  8,  2, 10,
      12,  4, 14,  6,
       3, 11,  1,  9,
      15,  7, 13,  5
    ];

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let imgData = null;
    let targetProgress = 0; // 0 = 1-bit dither, 1 = full color
    let currentProgress = 0;
    let animId = 0;
    let lastRenderTime = 0;

    function extractPixels() {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      const offCtx = off.getContext('2d');
      if (!offCtx) return;
      offCtx.drawImage(img, 0, 0, size, size);
      imgData = offCtx.getImageData(0, 0, size, size);
      render(currentProgress);
    }

    if (img.complete && img.naturalWidth > 0) {
      extractPixels();
    } else {
      img.addEventListener('load', extractPixels);
    }

    img.parentNode.insertBefore(canvas, img);
    img.style.display = 'none';

    function render(progress) {
      if (!imgData || !ctx) return;
      const src = imgData.data;
      const out = ctx.createImageData(size, size);
      const dst = out.data;

      const rootStyle = getComputedStyle(document.documentElement);
      const rawMesh = rootStyle.getPropertyValue('--mesh-rgb') || '224, 108, 108';
      const rgb = rawMesh.split(',').map((n) => parseInt(n.trim(), 10) || 200);

      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const idx = (y * size + x) * 4;
          const r = src[idx];
          const g = src[idx + 1];
          const b = src[idx + 2];
          const a = src[idx + 3];

          if (a === 0) {
            dst[idx + 3] = 0;
            continue;
          }

          // Perceptual luminance (Rec. 601)
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const bayerRank = bayer4[(y % 4) * 4 + (x % 4)] / 16;
          const isBitOn = lum > bayerRank;

          // Animated Bayer matrix dissolve: pixels resolve from 1-bit to full color in a cascading diagonal matrix sweep
          const diagCoord = (x + y) / (size * 1.8);
          const dissolveThreshold = diagCoord * 0.35 + bayerRank * 0.65;
          const isRevealed = progress >= dissolveThreshold;

          if (isRevealed) {
            dst[idx] = r;
            dst[idx + 1] = g;
            dst[idx + 2] = b;
          } else {
            // Deterministic 1-bit Bayer dither phosphor pixel
            if (isBitOn) {
              dst[idx] = rgb[0];
              dst[idx + 1] = rgb[1];
              dst[idx + 2] = rgb[2];
            } else {
              dst[idx] = 13;
              dst[idx + 1] = 13;
              dst[idx + 2] = 13;
            }
          }
          dst[idx + 3] = a;
        }
      }
      ctx.putImageData(out, 0, 0);
    }

    function loop() {
      const diff = targetProgress - currentProgress;
      const isTransitioning = Math.abs(diff) > 0.005;

      if (isTransitioning) {
        currentProgress += diff * 0.16;
        render(currentProgress);
        animId = requestAnimationFrame(loop);
      } else {
        currentProgress = targetProgress;
        render(currentProgress);
        animId = 0;
      }
    }

    function wakeLoop() {
      if (!animId) animId = requestAnimationFrame(loop);
    }

    function setTarget(val) {
      targetProgress = val;
      wakeLoop();
    }

    canvas.addEventListener('pointerenter', () => setTarget(1));
    canvas.addEventListener('pointerleave', () => setTarget(0));

    canvas.addEventListener('click', () => {
      const playBtn = document.getElementById('deck-play-btn');
      if (playBtn) playBtn.click();
    });

    window.addEventListener('accent-changed', () => {
      render(currentProgress);
    });
  }

  window.retroAudio = {
    isSfxEnabled: () => sfxEnabled,
    toggleSfx,
    click: () => blip(520, 0.03, 0.025),
    confirm: () => blip(740, 0.05, 0.025),
    error: () => blip(190, 0.09, 0.03),
    getEnergy: () => ({ active: false, bass: 0, mid: 0, bins: null }),
    blip,
  };

  document.addEventListener('DOMContentLoaded', () => {
    const sfxBtn = document.getElementById('sfx-toggle');
    if (sfxBtn) {
      sfxBtn.addEventListener('click', toggleSfx);
      updateSfxButton();
    }
    initTapeDeck();
    initDeckDither();
  });
})();
