(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let canvas = null;
  let ctx = null;
  let width = 0;
  let height = 0;
  let nodes = [];
  let ripples = [];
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

    const targetCount = Math.min(Math.max(Math.floor((width * height) / 26000), 18), 44);
    nodes = Array.from({ length: targetCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.34,
      vy: (Math.random() - 0.5) * 0.34,
      r: i % 7 === 0 ? 3 : 2,
      energy: 0,
    }));

    if (prefersReducedMotion) {
      draw(0, true);
    }
  }

  function pulse(x, y, strength = 1) {
    if (!canvas) return;
    const px = typeof x === 'number' ? x : width * (0.28 + Math.random() * 0.44);
    const py = typeof y === 'number' ? y : height * (0.24 + Math.random() * 0.48);

    ripples.push({
      x: px,
      y: py,
      radius: 8,
      maxRadius: Math.min(Math.max(width, height) * 0.32, 340) * Math.max(0.7, strength),
      life: 1,
    });

    if (prefersReducedMotion) {
      draw(0, true);
    }
  }

  function draw(now, staticPass = false) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    if (!staticPass) {
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 10 || n.x > width - 10) n.vx *= -1;
        if (n.y < 10 || n.y > height - 10) n.vy *= -1;
        n.energy = Math.max(0, n.energy - 0.018);
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 5.4;
        rp.life = Math.max(0, 1 - rp.radius / rp.maxRadius);

        for (const n of nodes) {
          const dist = Math.hypot(n.x - rp.x, n.y - rp.y);
          if (Math.abs(dist - rp.radius) < 26) {
            n.energy = Math.min(1, n.energy + 0.55);
          }
        }

        if (rp.life <= 0) {
          ripples.splice(i, 1);
        }
      }
    }

    // Network edges
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 155) {
          const baseAlpha = (1 - dist / 155) * 0.16;
          const boost = Math.max(a.energy, b.energy);
          if (boost > 0.08) {
            ctx.strokeStyle = `rgba(${meshBrightRgb}, ${(baseAlpha + boost * 0.55).toFixed(3)})`;
            ctx.lineWidth = 1.3;
          } else {
            ctx.strokeStyle = `rgba(${meshRgb}, ${baseAlpha.toFixed(3)})`;
            ctx.lineWidth = 1;
          }
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    // Nodes (lit up cleanly when clicked or pulsed, no expanding sonar rings)
    for (const n of nodes) {
      const size = n.r + n.energy * 2.2;
      ctx.fillStyle = n.energy > 0.15
        ? `rgba(${meshBrightRgb}, ${(0.55 + n.energy * 0.45).toFixed(3)})`
        : `rgba(${meshRgb}, 0.34)`;
      ctx.beginPath();
      ctx.arc(n.x, n.y, size, 0, Math.PI * 2);
      ctx.fill();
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

    canvas.addEventListener('pointerdown', (event) => {
      if (document.body.classList.contains('mode-plain')) return;
      const rect = canvas.getBoundingClientRect();
      pulse(event.clientX - rect.left, event.clientY - rect.top, 1);
      window.retroAudio?.blip(360, 0.04, 0.02);
    });
  });

  window.meshBg = {
    pulse,
    refreshColor,
  };
})();
