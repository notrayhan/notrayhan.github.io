(() => {
  let sfxEnabled = true;
  let audioCtx = null;

  function ensureContext() {
    if (!audioCtx && typeof window.AudioContext === 'function') {
      audioCtx = new window.AudioContext();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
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
    const statusEl = document.getElementById('deck-status');
    const timeEl = document.getElementById('deck-time');
    const audioEl = document.getElementById('whatnow-audio');
    if (!deck || !playBtn || !statusEl || !audioEl) return;

    audioEl.volume = 0.45;

    function updateTime() {
      if (!timeEl) return;
      timeEl.textContent = `${formatTime(audioEl.currentTime)} / ${formatTime(audioEl.duration)}`;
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
    }

    audioEl.addEventListener('loadedmetadata', updateTime);
    audioEl.addEventListener('timeupdate', updateTime);
    audioEl.addEventListener('play', renderDeck);
    audioEl.addEventListener('pause', renderDeck);
    audioEl.addEventListener('ended', renderDeck);

    playBtn.addEventListener('click', () => {
      blip(440, 0.04, 0.025);
      if (audioEl.paused) {
        audioEl.muted = false;
        audioEl.play().catch(() => {
          statusEl.textContent = 'click again';
        });
      } else {
        audioEl.pause();
      }
    });

    renderDeck();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const sfxBtn = document.getElementById('sfx-toggle');
    if (sfxBtn) {
      sfxBtn.addEventListener('click', toggleSfx);
      updateSfxButton();
    }
    initTapeDeck();
  });

  window.retroAudio = {
    isSfxEnabled: () => sfxEnabled,
    toggleSfx,
    click: () => blip(520, 0.03, 0.025),
    confirm: () => blip(740, 0.05, 0.025),
    error: () => blip(190, 0.09, 0.03),
    blip,
  };
})();
