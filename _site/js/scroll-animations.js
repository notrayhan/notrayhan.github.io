document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.getElementById('main-header');
  const scrollCue = document.querySelector('.scroll-cue');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = Array.from(document.querySelectorAll('.full-page'));

  // --- Scroll progress bar, sticky header state, active nav link ---
  function updateScrollState() {
    const scrollTop = window.scrollY;
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const progress = Math.min(Math.max(scrollTop / maxScroll, 0), 1);

    document.documentElement.style.setProperty('--scroll-progress', progress.toFixed(4));
    if (header) {
      header.classList.toggle('scrolled', scrollTop > 24);
    }
    if (scrollCue) {
      scrollCue.classList.toggle('is-hidden', scrollTop > 40);
    }

    const probeY = scrollTop + window.innerHeight * 0.36;
    let activeId = sections[0]?.id;
    for (const section of sections) {
      if (section.offsetTop <= probeY) {
        activeId = section.id;
      }
    }

    for (const link of navLinks) {
      link.classList.toggle('is-active', link.dataset.section === activeId);
    }
  }

  window.addEventListener('scroll', updateScrollState, { passive: true });
  window.addEventListener('resize', updateScrollState);
  updateScrollState();

  // --- Section reveal observer (stay visible once revealed) ---
  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.05 }
  );

  for (const section of sections) {
    if (section.id !== 'page-1') {
      revealObserver.observe(section);
    }
  }

  // --- Experience Tabs with dynamic company-logo accent colors ---
  const jobsContainer = document.querySelector('.jobs-container');
  if (jobsContainer) {
    const tabList = jobsContainer.querySelector('.job-tabs');
    const tabs = Array.from(jobsContainer.querySelectorAll('.job-tab'));
    const indicator = jobsContainer.querySelector('.tab-indicator');
    const panels = Array.from(jobsContainer.querySelectorAll('.job-panel'));

    function positionIndicator(activeTab) {
      if (!activeTab || !indicator) return;
      const isMobile = window.innerWidth <= 780;

      if (isMobile) {
        indicator.style.width = `${activeTab.offsetWidth}px`;
        indicator.style.height = `${activeTab.offsetHeight}px`;
        indicator.style.transform = `translate3d(${activeTab.offsetLeft - 8}px, 0, 0)`;
      } else {
        indicator.style.width = '';
        indicator.style.height = `${activeTab.offsetHeight}px`;
        indicator.style.transform = `translate3d(0, ${activeTab.offsetTop - 8}px, 0)`;
      }
    }

    function applyCompanyTheme(tab) {
      jobsContainer.style.setProperty('--job-accent', tab.dataset.accent);
      jobsContainer.style.setProperty('--job-accent-soft', tab.dataset.accentSoft);
      jobsContainer.style.setProperty('--job-accent-glow', tab.dataset.accentGlow);
      jobsContainer.style.setProperty('--job-accent-border', tab.dataset.accentBorder);
    }

    function selectTab(targetTab, focusTab = false) {
      const targetPanelId = targetTab.dataset.target;

      for (const tab of tabs) {
        const isSelected = tab === targetTab;
        tab.classList.toggle('active', isSelected);
        tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        tab.setAttribute('tabindex', isSelected ? '0' : '-1');
      }

      for (const panel of panels) {
        const isActive = panel.id === targetPanelId;
        panel.classList.toggle('active', isActive);
        panel.hidden = !isActive;
      }

      applyCompanyTheme(targetTab);
      positionIndicator(targetTab);

      if (focusTab) {
        targetTab.focus();
      }
      if (window.innerWidth <= 780) {
        targetTab.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }

    tabList.addEventListener('click', (event) => {
      const clickedTab = event.target.closest('.job-tab');
      if (clickedTab) {
        selectTab(clickedTab);
      }
    });

    tabList.addEventListener('keydown', (event) => {
      const currentIndex = tabs.indexOf(document.activeElement);
      if (currentIndex === -1) return;

      let nextIndex = currentIndex;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = tabs.length - 1;
      } else {
        return;
      }

      event.preventDefault();
      selectTab(tabs[nextIndex], true);
    });

    const syncActiveIndicator = () => {
      const activeTab = tabs.find((tab) => tab.classList.contains('active')) || tabs[0];
      positionIndicator(activeTab);
    };

    window.addEventListener('resize', syncActiveIndicator);
    window.addEventListener('load', syncActiveIndicator);
    requestAnimationFrame(syncActiveIndicator);
  }

  // --- Subtle 3D tilt on project cards ---
  if (!prefersReducedMotion) {
    const isFinePointer = window.matchMedia('(pointer: fine)').matches;
    const trail = [];
    const sparks = [];
    let lastPointer = null;

    if (isFinePointer) {
      window.addEventListener(
        'pointermove',
        (event) => {
          const now = performance.now();
          const x = event.clientX;
          const y = event.clientY;
          trail.push({ x, y, t: now });

          if (lastPointer) {
            const dx = x - lastPointer.x;
            const dy = y - lastPointer.y;
            const speed = Math.hypot(dx, dy);
            if (speed > 4 && sparks.length < 48) {
              const count = speed > 18 ? 2 : 1;
              for (let i = 0; i < count; i++) {
                sparks.push({
                  x,
                  y,
                  vx: -dx * 0.04 + (Math.random() - 0.5) * 0.9,
                  vy: -dy * 0.04 + (Math.random() - 0.5) * 0.9,
                  life: 1,
                  size: 0.9 + Math.random() * 1.4,
                });
              }
            }
          }
          lastPointer = { x, y };
        },
        { passive: true }
      );

      document.addEventListener('pointerleave', () => {
        lastPointer = null;
      });

      const tiltCards = document.querySelectorAll('[data-tilt]');
      for (const card of tiltCards) {
        card.addEventListener('pointermove', (event) => {
          const rect = card.getBoundingClientRect();
          const x = event.clientX - rect.left;
          const y = event.clientY - rect.top;
          const rx = ((y / rect.height) - 0.5) * -6;
          const ry = ((x / rect.width) - 0.5) * 6;

          card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-4px)`;
        });

        card.addEventListener('pointerleave', () => {
          card.style.transform = '';
        });
      }
    }

    // --- Accurate J2000 constellations + meteor cursor trail ---
    const canvas = document.getElementById('bg-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const deg = Math.PI / 180;

      // J2000 RA (hours), Dec (degrees), apparent magnitude V, optional spectral tint
      const CONSTELLATIONS = [
        {
          name: 'orion',
          anchorX: 0.14,
          anchorY: 0.31,
          scale: 7.4,
          minWidth: 0,
          stars: [
            { id: 'betelgeuse', ra: 5.9195, dec: 7.4069, mag: 0.42, color: '#ffcfb0' },
            { id: 'bellatrix', ra: 5.4189, dec: 6.3497, mag: 1.64, color: '#d8e6ff' },
            { id: 'mintaka', ra: 5.5334, dec: -0.2992, mag: 2.20, color: '#dceaff' },
            { id: 'alnilam', ra: 5.6036, dec: -1.2019, mag: 1.69, color: '#dceaff' },
            { id: 'alnitak', ra: 5.6793, dec: -1.9425, mag: 1.77, color: '#dceaff' },
            { id: 'saiph', ra: 5.7959, dec: -9.6697, mag: 2.07, color: '#dceaff' },
            { id: 'rigel', ra: 5.2423, dec: -8.2017, mag: 0.18, color: '#cfe0ff' },
          ],
          edges: [
            ['betelgeuse', 'bellatrix'],
            ['betelgeuse', 'alnitak'],
            ['bellatrix', 'mintaka'],
            ['mintaka', 'alnilam'],
            ['alnilam', 'alnitak'],
            ['mintaka', 'rigel'],
            ['alnitak', 'saiph'],
            ['rigel', 'saiph'],
          ],
        },
        {
          name: 'ursa major',
          anchorX: 0.82,
          anchorY: 0.24,
          scale: 5.8,
          minWidth: 0,
          stars: [
            { id: 'dubhe', ra: 11.0622, dec: 61.7511, mag: 1.79, color: '#ffe5c4' },
            { id: 'merak', ra: 11.0306, dec: 56.3825, mag: 2.37, color: '#f5f2ff' },
            { id: 'phecda', ra: 11.8972, dec: 53.6947, mag: 2.44, color: '#f5f2ff' },
            { id: 'megrez', ra: 12.2569, dec: 57.0325, mag: 3.31, color: '#f5f2ff' },
            { id: 'alioth', ra: 12.9006, dec: 55.9597, mag: 1.77, color: '#f5f2ff' },
            { id: 'mizar', ra: 13.3989, dec: 54.9253, mag: 2.23, color: '#f5f2ff' },
            { id: 'alkaid', ra: 13.7925, dec: 49.3133, mag: 1.86, color: '#dceaff' },
          ],
          edges: [
            ['dubhe', 'merak'],
            ['merak', 'phecda'],
            ['phecda', 'megrez'],
            ['megrez', 'dubhe'],
            ['megrez', 'alioth'],
            ['alioth', 'mizar'],
            ['mizar', 'alkaid'],
          ],
        },
        {
          name: 'cassiopeia',
          anchorX: 0.16,
          anchorY: 0.78,
          scale: 8.6,
          minWidth: 0,
          stars: [
            { id: 'caph', ra: 0.1528, dec: 59.1503, mag: 2.28, color: '#fff3e2' },
            { id: 'schedar', ra: 0.6751, dec: 56.5375, mag: 2.24, color: '#ffdab8' },
            { id: 'navi', ra: 0.9451, dec: 60.7167, mag: 2.47, color: '#d8e6ff' },
            { id: 'ruchbah', ra: 1.4302, dec: 60.2356, mag: 2.68, color: '#eef2ff' },
            { id: 'segin', ra: 1.9066, dec: 63.6703, mag: 3.35, color: '#dceaff' },
          ],
          edges: [
            ['caph', 'schedar'],
            ['schedar', 'navi'],
            ['navi', 'ruchbah'],
            ['ruchbah', 'segin'],
          ],
        },
        {
          name: 'cygnus',
          anchorX: 0.84,
          anchorY: 0.73,
          scale: 6.4,
          minWidth: 640,
          stars: [
            { id: 'deneb', ra: 20.6905, dec: 45.2803, mag: 1.25, color: '#eef4ff' },
            { id: 'sadr', ra: 20.3705, dec: 40.2567, mag: 2.23, color: '#fff1d9' },
            { id: 'albireo', ra: 19.5120, dec: 27.9597, mag: 3.08, color: '#ffe1bd' },
            { id: 'aljanah', ra: 20.7701, dec: 33.9694, mag: 2.48, color: '#ffdfc0' },
            { id: 'fawaris', ra: 19.7496, dec: 45.1308, mag: 2.86, color: '#dceaff' },
          ],
          edges: [
            ['deneb', 'sadr'],
            ['sadr', 'albireo'],
            ['fawaris', 'sadr'],
            ['sadr', 'aljanah'],
          ],
        },
        {
          name: 'lyra',
          anchorX: 0.56,
          anchorY: 0.16,
          scale: 11.5,
          minWidth: 900,
          stars: [
            { id: 'vega', ra: 18.6156, dec: 38.7836, mag: 0.03, color: '#cfe0ff' },
            { id: 'zeta', ra: 18.7462, dec: 37.6050, mag: 4.37, color: '#efecec' },
            { id: 'delta2', ra: 18.9084, dec: 36.8986, mag: 4.22, color: '#ffd0b3' },
            { id: 'sulafat', ra: 18.9824, dec: 32.6894, mag: 3.25, color: '#dceaff' },
            { id: 'sheliak', ra: 18.8347, dec: 33.3628, mag: 3.52, color: '#e6eeff' },
          ],
          edges: [
            ['vega', 'zeta'],
            ['zeta', 'delta2'],
            ['delta2', 'sulafat'],
            ['sulafat', 'sheliak'],
            ['sheliak', 'zeta'],
          ],
        },
        {
          name: 'crux',
          anchorX: 0.45,
          anchorY: 0.82,
          scale: 12.2,
          minWidth: 900,
          stars: [
            { id: 'acrux', ra: 12.4433, dec: -63.0992, mag: 0.76, color: '#cfe0ff' },
            { id: 'mimosa', ra: 12.7954, dec: -59.6889, mag: 1.25, color: '#d8e6ff' },
            { id: 'gacrux', ra: 12.5194, dec: -57.1133, mag: 1.64, color: '#ffc9a6' },
            { id: 'imai', ra: 12.2525, dec: -58.7489, mag: 2.79, color: '#dceaff' },
          ],
          edges: [
            ['gacrux', 'acrux'],
            ['mimosa', 'imai'],
          ],
        },
      ];

      let width = 0;
      let height = 0;
      let projected = [];
      let fieldStars = [];
      let shootingStar = null;
      let nextShotAt = performance.now() + 4500;
      let rafId = 0;

      // Tangent-plane projection matching real sky orientation (east left, north up)
      function projectConstellation(c, scaleFactor) {
        const raVals = c.stars.map((s) => s.ra * 15);
        const decVals = c.stars.map((s) => s.dec);
        const ra0 = (Math.min(...raVals) + Math.max(...raVals)) / 2;
        const dec0 = (Math.min(...decVals) + Math.max(...decVals)) / 2;
        const cosDec0 = Math.cos(dec0 * deg);

        const raw = c.stars.map((s) => ({
          ...s,
          rx: -(s.ra * 15 - ra0) * cosDec0,
          ry: -(s.dec - dec0),
        }));

        const cx = c.anchorX * width;
        const cy = c.anchorY * height;
        const unit = c.scale * scaleFactor;
        const byId = {};

        const stars = raw.map((s) => {
          const item = {
            ...s,
            x: cx + s.rx * unit,
            y: cy + s.ry * unit,
            r: Math.max(1.15, 3.3 - s.mag * 0.48),
            alpha: Math.min(0.95, Math.max(0.42, 0.96 - s.mag * 0.11)),
            phase: Math.random() * Math.PI * 2,
          };
          byId[s.id] = item;
          return item;
        });

        return {
          stars,
          edges: c.edges.map(([a, b]) => [byId[a], byId[b]]),
        };
      }

      function resizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const scaleFactor = Math.min(Math.max(width / 1280, 0.62), 1.15);
        projected = CONSTELLATIONS
          .filter((c) => width >= c.minWidth)
          .map((c) => projectConstellation(c, scaleFactor));

        const starCount = Math.min(Math.floor((width * height) / 9500), 140);
        fieldStars = Array.from({ length: starCount }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.45 + Math.random() * 0.95,
          base: 0.16 + Math.random() * 0.36,
          speed: 0.4 + Math.random() * 1.1,
          phase: Math.random() * Math.PI * 2,
        }));
      }

      function drawMeteorTrail(now) {
        const maxAge = 340;
        while (trail.length && now - trail[0].t > maxAge) {
          trail.shift();
        }

        if (trail.length >= 2) {
          for (let i = 1; i < trail.length; i++) {
            const p0 = trail[i - 1];
            const p1 = trail[i];
            const age = (now - p1.t) / maxAge;
            const life = Math.max(0, 1 - age);

            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.strokeStyle = `rgba(153, 53, 53, ${(life * 0.5).toFixed(3)})`;
            ctx.lineWidth = life * 6.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.strokeStyle = `rgba(242, 232, 232, ${(life * 0.68).toFixed(3)})`;
            ctx.lineWidth = life * 2.1;
            ctx.stroke();
          }

          const head = trail[trail.length - 1];
          const headLife = Math.max(0, 1 - (now - head.t) / maxAge);
          if (headLife > 0.12) {
            ctx.beginPath();
            ctx.arc(head.x, head.y, 2.2 * headLife, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 248, 248, ${(headLife * 0.92).toFixed(3)})`;
            ctx.fill();
          }
        }

        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.life -= 0.032;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(201, 107, 107, ${(s.life * 0.65).toFixed(3)})`;
          ctx.fill();
        }
      }

      function drawShootingStar(now) {
        if (!shootingStar && now >= nextShotAt) {
          const fromLeft = Math.random() > 0.5;
          shootingStar = {
            x: fromLeft ? width * (0.1 + Math.random() * 0.35) : width * (0.55 + Math.random() * 0.35),
            y: height * (0.05 + Math.random() * 0.28),
            vx: fromLeft ? 7.5 : -7.5,
            vy: 3.1 + Math.random() * 1.4,
            life: 1,
          };
          nextShotAt = now + 7000 + Math.random() * 7000;
        }

        if (!shootingStar) return;

        const m = shootingStar;
        m.x += m.vx;
        m.y += m.vy;
        m.life -= 0.018;

        if (m.life <= 0) {
          shootingStar = null;
          return;
        }

        const tailX = m.x - m.vx * 14;
        const tailY = m.y - m.vy * 14;
        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 248, 248, ${(m.life * 0.85).toFixed(3)})`);
        grad.addColorStop(0.35, `rgba(153, 53, 53, ${(m.life * 0.52).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(71, 25, 25, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 250, 250, ${(m.life * 0.9).toFixed(3)})`;
        ctx.fill();
      }

      function drawFrame(now) {
        const t = now * 0.001;
        ctx.clearRect(0, 0, width, height);

        // Background field stars
        for (const s of fieldStars) {
          const twinkle = 0.78 + Math.sin(t * s.speed + s.phase) * 0.22;
          ctx.fillStyle = `rgba(239, 236, 236, ${(s.base * twinkle).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Accurate constellation linework, stars, and labels
        for (const c of projected) {
          ctx.strokeStyle = 'rgba(214, 195, 195, 0.2)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          for (const [a, b] of c.edges) {
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
          }
          ctx.stroke();

          for (const s of c.stars) {
            const twinkle = 0.88 + Math.sin(t * 0.9 + s.phase) * 0.12;
            const alpha = s.alpha * twinkle;

            ctx.globalAlpha = alpha * 0.22;
            ctx.fillStyle = s.color;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r * 3.1, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.globalAlpha = 1;
        }

        drawShootingStar(now);
        drawMeteorTrail(now);

        rafId = requestAnimationFrame(drawFrame);
      }

      resizeCanvas();
      rafId = requestAnimationFrame(drawFrame);
      window.addEventListener('resize', resizeCanvas);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          cancelAnimationFrame(rafId);
        } else {
          rafId = requestAnimationFrame(drawFrame);
        }
      });
    }
  }
});
