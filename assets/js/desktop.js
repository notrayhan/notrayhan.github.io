(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MODE_KEY = 'rayhan-view-mode';
  const BOOT_KEY = 'rayhan-booted';
  const ACCENT_KEY = 'rayhan-accent';
  const ACCENTS = ['red', 'amber', 'green', 'ice', 'violet', 'mono'];
  const MOBILE_BP = 820;

  const BOOT_LINES = [
    { tag: '[OK]', text: 'initializing display driver (crt-60hz)' },
    { tag: '[OK]', text: 'mounting root filesystem (ro -> rw)' },
    { tag: '[OK]', text: 'loading window manager & font table' },
    { tag: '[OK]', text: 'starting audio subsystem' },
    { tag: '[OK]', text: 'binding keyboard & pointer events' },
    { tag: '[OK]', text: 'loading user profile' },
    { tag: '[OK]', text: 'spawning interactive shell' },
    { tag: '[OK]', text: 'rayhanOS ready' },
  ];

  const PREVIEWS = {
    chesticles: {
      title: 'chesticles · preview',
      caption: 'chess coach cli and agent skill with stockfish pattern analysis',
      frames: [
        [
          ' > chesticles run --user rayhan',
          ' connecting to chess.com api...',
          ' fetching recent rated blitz games...',
        ].join('\n'),
        [
          ' > chesticles run --user rayhan',
          ' [fetch   ] 142 rated blitz games found',
          ' [analysis] depth 18: 4,820 ply [========  ] 68%',
        ].join('\n'),
        [
          ' > chesticles run --user rayhan',
          ' [blunder ] move 14: e5 hung (-3.2)',
          '   best: 14... Nf6 (+0.4)',
          ' [pattern ] 4 hung bishops in nov',
        ].join('\n'),
        [
          ' > chesticles run --user rayhan',
          ' [blunder ] move 14: e5 hung (-3.2)',
          '   best: 14... Nf6 (+0.4)',
          ' [pattern ] 4 hung bishops in nov',
          ' [report  ] reports/rayhan.html (ready)',
        ].join('\n'),
      ],
    },
    ditto: {
      title: 'ditto · preview',
      caption: 'agent skill that drafts email and outreach in your measured voice',
      frames: [
        [
          ' > ditto check draft.txt',
          ' scanning outreach draft...',
        ].join('\n'),
        [
          ' > ditto check draft.txt',
          ' [stylometry] length: 52w (inquiry: 35-65w)',
          ' [opener    ] "I wanted to send a quick note"',
        ].join('\n'),
        [
          ' > ditto check draft.txt',
          ' [stylometry] length: 52w (inquiry: 35-65w)',
          ' [opener    ] "I wanted to send a quick note"',
          ' [filler    ] 0 banned pleasantries',
          ' [sign-off  ] "Rayhan" (verified)',
        ].join('\n'),
        [
          ' > ditto check draft.txt',
          ' [stylometry] length: 52w (inquiry: 35-65w)',
          ' [opener    ] "I wanted to send a quick note"',
          ' [filler    ] 0 banned pleasantries',
          ' [status    ] copy-ready Turn 1',
        ].join('\n'),
      ],
    },
    'deadlock-recommender': {
      title: 'deadlock recommender · preview',
      caption: 'match data pipeline and classifier for situational counter-items',
      frames: [
        [
          ' > python -m recommender --hero haze --vs pocket',
          ' querying valve match telemetry api...',
        ].join('\n'),
        [
          ' > python -m recommender --hero haze --vs pocket',
          ' [dataset ] 1,200 match records loaded',
          ' [features] grouped 150+ items by role & type',
        ].join('\n'),
        [
          ' > python -m recommender --hero haze --vs pocket',
          ' [dataset ] 1,200 match records loaded',
          ' [model   ] random forest classifier (acc: 81%)',
          ' [counters] knockdown (46%), curse (32%)',
        ].join('\n'),
        [
          ' > python -m recommender --hero haze --vs pocket',
          ' [dataset ] 1,200 match records loaded',
          ' [model   ] random forest classifier (acc: 81%)',
          ' [counters] knockdown (46%), curse (32%)',
          ' [build   ] active counter re-rank: completed',
        ].join('\n'),
      ],
    },
    'ollama-mcp': {
      title: 'ollama-mcp · preview',
      caption: 'stdio mcp bridge for local ollama models',
      frames: [
        [
          ' > python -m ollama_mcp --transport stdio',
          ' initializing stdio json-rpc 2.0 handshake...',
        ].join('\n'),
        [
          ' > python -m ollama_mcp --transport stdio',
          ' [mcp    ] connected via stdio',
          ' [ollama ] ping localhost:11434 -> 200 OK',
        ].join('\n'),
        [
          ' > python -m ollama_mcp --transport stdio',
          ' [ollama ] models found: qwen2.5:7b, gemma2:9b',
          ' [tools  ] registered: ask_local, list_models',
        ].join('\n'),
        [
          ' > python -m ollama_mcp --transport stdio',
          ' [ollama ] models found: qwen2.5:7b, gemma2:9b',
          ' [tools  ] registered: ask_local, list_models',
          ' [bridge ] ready for opencode & claude code sessions',
        ].join('\n'),
      ],
    },
    'disk-audit': {
      title: 'disk-audit · preview',
      caption: 'read-only rust cli with risk labels: safe, check_first, keep',
      frames: [
        [
          ' > disk-audit scan /home --fast',
          ' traversing mounted directory nodes...',
        ].join('\n'),
        [
          ' > disk-audit scan /home --fast',
          ' [scanner ] parsed 48,200 directories in 34ms',
          ' [triage  ] evaluating heuristics...',
        ].join('\n'),
        [
          ' > disk-audit scan /home --fast',
          ' [keep       ] cache/models   4.2 GB',
          ' [check_first] Downloads/iso  2.8 GB',
          ' [safe       ] .cache/pip     640 MB',
        ].join('\n'),
        [
          ' > disk-audit scan /home --fast',
          ' [keep       ] cache/models   4.2 GB',
          ' [check_first] Downloads/iso  2.8 GB',
          ' [safe       ] .cache/pip     640 MB',
          ' [status     ] read_only: true | zero mutation',
        ].join('\n'),
      ],
    },
    reverie: {
      title: 'reverie · preview',
      caption: 'explorable room spotify player with sqlite listening-time tracker',
      frames: [
        [
          ' > reverie dev',
          ' mounting 3d interactive room scene...',
        ].join('\n'),
        [
          ' > reverie dev',
          ' [room   ] 3d canvas scene mounted (three.js)',
          ' [auth   ] authenticating spotify sdk session...',
        ].join('\n'),
        [
          ' > reverie dev',
          ' [spotify] stream connected: "Dirty Laundry" - What Now',
          ' [sqlite ] logging active listening time (1Hz)',
        ].join('\n'),
        [
          ' > reverie dev',
          '  +-------------------------+',
          '  |  (o) turntable  [shelf] |',
          '  |  [pc: stats]  sqlite db |',
          '  +-------------------------+',
          ' [ready  ] localhost:3000 online',
        ].join('\n'),
      ],
    },
    whatnow: {
      title: 'what now · band photo',
      caption: 'seattle bedroom music project',
      image: '/img/whatnow.jpeg',
      alt: 'what now band photo',
    },
  };

  let topZ = 20;
  let bootTimers = [];
  let bootFinishCleanup = null;
  let windowsMap = {};
  let activeMobileId = 'about';
  let activePreviewTimer = null;
  let applyAccentFn = () => {};

  function isMobile() {
    return window.innerWidth <= MOBILE_BP;
  }

  function getDefaultLayout() {
    const vw = window.innerWidth;
    const vh = window.innerHeight - 38;
    const leftOffset = 114;
    const rightMargin = 20;
    const availW = Math.max(vw - leftOffset - rightMargin, 320);

    const gap = 16;
    // About on left, Terminal on right side-by-side
    const aboutW = Math.min(420, Math.max(320, Math.floor(availW * 0.42)));
    const termW = Math.min(560, Math.max(340, availW - aboutW - gap));
    const termX = Math.min(leftOffset + aboutW + gap, Math.max(vw - termW - 18, leftOffset));
    const expW = Math.min(620, Math.max(420, Math.floor(availW * 0.52)));

    return {
      about: { x: leftOffset, y: 32, w: aboutW, h: Math.min(350, vh - 90), open: true },
      terminal: {
        x: termX,
        y: 32,
        w: termW,
        h: Math.min(440, vh - 120),
        open: true,
      },
      experience: { x: leftOffset, y: 48, w: expW, h: Math.min(520, vh - 80), open: false },
      projects: { x: Math.min(200, Math.max(vw - 680, 114)), y: 54, w: Math.min(680, availW), h: Math.min(540, vh - 84), open: false },
      homelab: { x: Math.min(220, Math.max(vw - 680, 114)), y: 52, w: Math.min(660, availW), h: Math.min(540, vh - 76), open: false },
      contact: { x: Math.min(260, Math.max(vw - 420, 114)), y: 112, w: Math.min(400, availW), h: Math.min(320, vh - 140), open: false },
    };
  }

  function applyWindowBounds(win, cfg) {
    win.style.left = `${Math.max(8, cfg.x)}px`;
    win.style.top = `${Math.max(8, cfg.y)}px`;
    win.style.width = `${cfg.w}px`;
    win.style.height = `${cfg.h}px`;
  }

  function syncTaskbar() {
    const tabsHost = document.getElementById('taskbar-tabs');
    if (tabsHost) {
      tabsHost.innerHTML = '';
      for (const [id, win] of Object.entries(windowsMap)) {
        if (win.classList.contains('is-closed')) continue;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tb-tab';
        if (win.classList.contains('is-focused')) btn.classList.add('is-active');
        if (win.classList.contains('is-minimized')) btn.classList.add('is-minimized');
        btn.textContent = id;
        btn.addEventListener('click', () => {
          window.retroAudio?.click();
          if (win.classList.contains('is-minimized')) {
            openWindow(id);
          } else if (win.classList.contains('is-focused')) {
            minimizeWindow(id);
          } else {
            focusWindow(id);
          }
        });
        tabsHost.appendChild(btn);
      }
    }

    const mobileTabs = document.querySelectorAll('.mobile-tab');
    for (const tab of mobileTabs) {
      tab.classList.toggle('is-active', tab.dataset.mobileWin === activeMobileId);
    }
  }

  function focusWindow(id) {
    const target = windowsMap[id];
    if (!target) return;
    topZ += 1;
    target.style.zIndex = String(topZ);

    for (const [winId, win] of Object.entries(windowsMap)) {
      win.classList.toggle('is-focused', winId === id);
      win.classList.toggle('is-mobile-active', winId === id);
    }
    activeMobileId = id;
    syncTaskbar();

    if (id === 'terminal') {
      const input = document.getElementById('term-input');
      if (input && !document.body.classList.contains('mode-plain')) {
        input.focus({ preventScroll: true });
      }
    }
  }

  function openWindow(id) {
    const target = windowsMap[id];
    if (!target) return false;
    target.classList.remove('is-closed', 'is-minimized');
    focusWindow(id);
    return true;
  }

  function minimizeWindow(id) {
    const target = windowsMap[id];
    if (!target) return;
    target.classList.add('is-minimized');
    target.classList.remove('is-focused', 'is-mobile-active');
    if (activeMobileId === id) activeMobileId = null;
    syncTaskbar();
  }

  function closeWindow(id) {
    const target = windowsMap[id];
    if (!target) return;
    target.classList.add('is-closed');
    target.classList.remove('is-focused', 'is-minimized', 'is-mobile-active');
    if (activeMobileId === id) activeMobileId = null;
    if (id === 'projects') clearActivePreviewTimer();
    syncTaskbar();
  }

  function resetDesktop() {
    const layout = getDefaultLayout();
    for (const [id, win] of Object.entries(windowsMap)) {
      const cfg = layout[id];
      if (!cfg) continue;
      applyWindowBounds(win, cfg);
      if (cfg.open) {
        win.classList.remove('is-closed', 'is-minimized');
      } else {
        win.classList.add('is-closed');
        win.classList.remove('is-minimized', 'is-focused');
      }
    }
    focusWindow('about');
  }

  function makeDraggable(win) {
    const bar = win.querySelector('.win-titlebar');
    if (!bar) return;

    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origX = 0;
    let origY = 0;

    bar.addEventListener('pointerdown', (event) => {
      if (isMobile() || event.target.closest('.win-btn')) return;
      dragging = true;
      startX = event.clientX;
      startY = event.clientY;
      origX = win.offsetLeft;
      origY = win.offsetTop;
      focusWindow(win.dataset.window);
      bar.setPointerCapture(event.pointerId);
    });

    bar.addEventListener('pointermove', (event) => {
      if (!dragging) return;
      const maxX = Math.max(8, window.innerWidth - win.offsetWidth - 8);
      const maxY = Math.max(8, window.innerHeight - 38 - 36);
      const nextX = Math.min(Math.max(8, origX + (event.clientX - startX)), maxX);
      const nextY = Math.min(Math.max(8, origY + (event.clientY - startY)), maxY);
      win.style.left = `${nextX}px`;
      win.style.top = `${nextY}px`;
    });

    const endDrag = () => {
      dragging = false;
    };
    bar.addEventListener('pointerup', endDrag);
    bar.addEventListener('pointercancel', endDrag);
  }

  function setMode(mode) {
    const next = mode === 'plain' ? 'plain' : 'os';
    document.body.classList.toggle('mode-plain', next === 'plain');
    document.body.classList.toggle('mode-os', next === 'os');
    try {
      localStorage.setItem(MODE_KEY, next);
    } catch (_) {}

    if (next === 'plain') {
      clearActivePreviewTimer();
    }

    const plainBtn = document.getElementById('plain-toggle');
    if (plainBtn) {
      plainBtn.setAttribute('aria-pressed', next === 'plain' ? 'true' : 'false');
    }
    if (next === 'os') {
      syncTaskbar();
      window.dispatchEvent(new Event('resize'));
    }
  }

  function toggleMode() {
    setMode(document.body.classList.contains('mode-plain') ? 'os' : 'plain');
  }

  function runBoot(force = false) {
    const overlay = document.getElementById('boot-overlay');
    const post = document.getElementById('boot-post');
    const log = document.getElementById('boot-log');
    const stageEl = document.getElementById('boot-stage');
    const fillEl = document.getElementById('boot-progress-fill');
    const pctEl = document.getElementById('boot-progress-pct');
    if (!overlay || !log || !post) return;

    const alreadyBooted = !force && (() => {
      try { return sessionStorage.getItem(BOOT_KEY) === '1'; } catch (_) { return false; }
    })();

    if (prefersReducedMotion || alreadyBooted || document.body.classList.contains('mode-plain')) {
      overlay.classList.add('is-hidden');
      return;
    }

    // Clear any prior boot run
    for (const id of bootTimers) {
      clearInterval(id);
      clearTimeout(id);
    }
    bootTimers = [];
    if (bootFinishCleanup) {
      bootFinishCleanup();
      bootFinishCleanup = null;
    }

    log.innerHTML = '';
    post.innerHTML = '';
    if (fillEl) fillEl.style.width = '0%';
    if (pctEl) pctEl.textContent = '0%';
    if (stageEl) stageEl.textContent = 'POST 1/2';
    overlay.classList.remove('is-hidden', 'is-fading');

    let finished = false;
    const setProgress = (pct) => {
      const clamped = Math.min(100, Math.max(0, Math.round(pct)));
      if (fillEl) fillEl.style.width = `${clamped}%`;
      if (pctEl) pctEl.textContent = `${clamped}%`;
    };

    const finish = (immediate = false) => {
      if (finished) return;
      finished = true;
      for (const id of bootTimers) {
        clearInterval(id);
        clearTimeout(id);
      }
      bootTimers = [];
      try { sessionStorage.setItem(BOOT_KEY, '1'); } catch (_) {}
      if (bootFinishCleanup) {
        bootFinishCleanup();
        bootFinishCleanup = null;
      }

      if (immediate) {
        overlay.classList.add('is-hidden');
        overlay.classList.remove('is-fading');
      } else {
        setProgress(100);
        overlay.classList.add('is-fading');
        bootTimers.push(setTimeout(() => {
          overlay.classList.add('is-hidden');
          overlay.classList.remove('is-fading');
        }, 100));
      }
    };

    const skipHandler = () => finish(true);
    // Wait briefly so the Enter keypress that launched `reboot` cannot immediately skip boot
    const attachTimer = setTimeout(() => {
      if (finished) return;
      overlay.addEventListener('click', skipHandler);
      document.addEventListener('keydown', skipHandler);
    }, 90);
    bootTimers.push(attachTimer);
    bootFinishCleanup = () => {
      overlay.removeEventListener('click', skipHandler);
      document.removeEventListener('keydown', skipHandler);
    };

    // Phase 1: BIOS POST memory counter + hardware checks
    const memTarget = 16384;
    let mem = 0;
    const memLine = document.createElement('div');
    const cpuLine = document.createElement('div');
    const busLine = document.createElement('div');
    const dspLine = document.createElement('div');
    memLine.innerHTML = 'MEM: <span class="boot-post-val">0M</span>';
    cpuLine.innerHTML = 'CPU: <span class="boot-post-val">x86_64 OK</span>';
    busLine.innerHTML = 'IO : <span class="boot-post-val">CHECKING</span>';
    dspLine.innerHTML = 'CRT: <span class="boot-post-val">60HZ SYNC</span>';
    post.append(memLine, cpuLine, busLine, dspLine);

    const memVal = memLine.querySelector('.boot-post-val');
    const busVal = busLine.querySelector('.boot-post-val');

    const memTimer = setInterval(() => {
      mem = Math.min(memTarget, mem + 4096);
      if (memVal) memVal.textContent = `${mem}M ${mem >= memTarget ? 'OK' : ''}`.trim();
      setProgress((mem / memTarget) * 24);
      if (mem >= memTarget) {
        clearInterval(memTimer);
        if (busVal) busVal.textContent = 'READY';
        if (stageEl) stageEl.textContent = 'INIT 2/2';
        startInitLines();
      }
    }, 18);
    bootTimers.push(memTimer);

    // Phase 2: Staggered OS init stream
    function startInitLines() {
      let index = 0;
      const pushLine = () => {
        if (index >= BOOT_LINES.length) {
          bootTimers.push(setTimeout(() => finish(false), 80));
          return;
        }
        const line = BOOT_LINES[index++];
        const li = document.createElement('li');
        const tagSpan = document.createElement('span');
        tagSpan.className = 'boot-ok';
        tagSpan.textContent = `${line.tag} `;
        li.appendChild(tagSpan);
        li.appendChild(document.createTextNode(line.text));
        log.appendChild(li);
        setProgress(24 + (index / BOOT_LINES.length) * 76);
        const delay = index === BOOT_LINES.length ? 60 : 28 + (index % 3) * 10;
        bootTimers.push(setTimeout(pushLine, delay));
      };
      pushLine();
    }
  }

  function updateClock() {
    const clockEl = document.getElementById('tb-clock');
    if (!clockEl) return;
    const now = new Date();
    const text = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(now);
    clockEl.textContent = `${text} PT`;
  }

  function initExperienceTabs() {
    const container = document.getElementById('os-exp-container');
    if (!container) return;
    const tabs = Array.from(container.querySelectorAll('.exp-tab'));
    const panels = Array.from(container.querySelectorAll('.exp-panel'));

    function selectTab(tab, shouldFocus = false) {
      const targetId = tab.dataset.target;
      container.style.setProperty('--job-accent', tab.dataset.accent || '#e06c6c');
      for (const t of tabs) {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
        t.setAttribute('tabindex', active ? '0' : '-1');
      }
      for (const p of panels) {
        p.hidden = p.id !== targetId;
      }
      if (shouldFocus) tab.focus();
    }

    container.addEventListener('click', (event) => {
      const tab = event.target.closest('.exp-tab');
      if (tab) {
        window.retroAudio?.click();
        selectTab(tab);
      }
    });

    container.addEventListener('keydown', (event) => {
      const idx = tabs.indexOf(document.activeElement);
      if (idx === -1) return;
      let next = idx;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (idx + 1) % tabs.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (idx - 1 + tabs.length) % tabs.length;
      else return;
      event.preventDefault();
      selectTab(tabs[next], true);
    });
  }

  function clearActivePreviewTimer() {
    if (activePreviewTimer) {
      clearInterval(activePreviewTimer);
      activePreviewTimer = null;
    }
  }

  function initProjectPreviews() {
    const items = Array.from(document.querySelectorAll('.proj-item[data-preview]'));
    const slot = document.getElementById('proj-preview-slot');
    if (!items.length || !slot) return;

    function showPreview(key, activeItem) {
      clearActivePreviewTimer();
      const data = PREVIEWS[key];
      if (!data) return;
      for (const item of items) {
        item.classList.toggle('is-selected', item === activeItem);
      }

      slot.innerHTML = '';
      const bar = document.createElement('div');
      bar.className = 'proj-preview-bar';
      bar.textContent = data.title;
      slot.appendChild(bar);

      if (data.image) {
        const img = document.createElement('img');
        img.src = data.image;
        img.alt = data.alt || data.title;
        img.className = 'proj-preview-art';
        slot.appendChild(img);
      } else if (data.frames && data.frames.length) {
        const pre = document.createElement('pre');
        pre.className = 'proj-preview-ascii';
        slot.appendChild(pre);

        if (prefersReducedMotion) {
          pre.textContent = data.frames[data.frames.length - 1];
        } else {
          let frameIdx = 0;
          let holdCount = 0;
          pre.textContent = data.frames[0];
          activePreviewTimer = setInterval(() => {
            if (frameIdx < data.frames.length - 1) {
              frameIdx++;
              pre.textContent = data.frames[frameIdx];
            } else {
              holdCount++;
              // Hold completed terminal report for 5 ticks (~1.7s) before looping
              if (holdCount > 5) {
                holdCount = 0;
                frameIdx = 0;
                pre.textContent = data.frames[0];
              }
            }
          }, 340);
        }
      } else if (data.ascii) {
        const pre = document.createElement('pre');
        pre.className = 'proj-preview-ascii';
        pre.textContent = data.ascii;
        slot.appendChild(pre);
      }

      const cap = document.createElement('p');
      cap.style.margin = '0';
      cap.textContent = data.caption;
      slot.appendChild(cap);
    }

    for (const item of items) {
      item.addEventListener('mouseenter', () => showPreview(item.dataset.preview, item));
      item.addEventListener('focus', () => showPreview(item.dataset.preview, item));
      item.addEventListener('click', (event) => {
        if (event.target.closest('a')) return;
        window.retroAudio?.click();
        showPreview(item.dataset.preview, item);
      });
    }

    showPreview(items[0].dataset.preview, items[0]);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const windows = Array.from(document.querySelectorAll('.os-window[data-window]'));
    for (const win of windows) {
      windowsMap[win.dataset.window] = win;
      win.addEventListener('pointerdown', () => focusWindow(win.dataset.window));
      makeDraggable(win);

      const minBtn = win.querySelector('.win-btn-min');
      const closeBtn = win.querySelector('.win-btn-close');
      if (minBtn) {
        minBtn.addEventListener('click', (event) => {
          event.stopPropagation();
          window.retroAudio?.click();
          minimizeWindow(win.dataset.window);
        });
      }
      if (closeBtn) {
        closeBtn.addEventListener('click', (event) => {
          event.stopPropagation();
          window.retroAudio?.click();
          closeWindow(win.dataset.window);
        });
      }
    }

    // Desktop icons and quick window triggers
    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('[data-open-win]');
      if (!trigger) return;
      window.retroAudio?.click();
      openWindow(trigger.dataset.openWin);
    });

    // Mobile tab switcher
    for (const tab of document.querySelectorAll('.mobile-tab')) {
      tab.addEventListener('click', () => {
        window.retroAudio?.click();
        const winId = tab.dataset.mobileWin;
        const win = windowsMap[winId];
        if (activeMobileId === winId && win && win.classList.contains('is-mobile-active')) {
          closeWindow(winId);
        } else {
          openWindow(winId);
        }
      });
    }

    const brandBtn = document.getElementById('tb-brand-reset');
    if (brandBtn) {
      brandBtn.addEventListener('click', () => {
        window.retroAudio?.confirm();
        resetDesktop();
      });
    }

    const plainBtn = document.getElementById('plain-toggle');
    if (plainBtn) {
      plainBtn.addEventListener('click', () => {
        window.retroAudio?.click();
        toggleMode();
      });
    }

    const accentBtn = document.getElementById('accent-toggle');
    const accentMenu = document.getElementById('accent-menu');
    const accentOpts = accentMenu ? Array.from(accentMenu.querySelectorAll('[data-set-accent]')) : [];

    function applyAccent(name) {
      const next = ACCENTS.includes(name) ? name : 'red';
      if (next === 'red') {
        document.documentElement.removeAttribute('data-accent');
      } else {
        document.documentElement.dataset.accent = next;
      }
      if (accentBtn) accentBtn.textContent = `accent: ${next}`;
      for (const opt of accentOpts) {
        const active = opt.dataset.setAccent === next;
        opt.classList.toggle('is-selected', active);
        opt.setAttribute('aria-checked', active ? 'true' : 'false');
      }
      try { localStorage.setItem(ACCENT_KEY, next); } catch (_) {}
      window.meshBg?.refreshColor?.();
      window.dispatchEvent(new CustomEvent('accent-changed'));
    }

    function positionAccentMenu() {
      if (!accentBtn || !accentMenu) return;
      const rect = accentBtn.getBoundingClientRect();
      const menuW = accentMenu.offsetWidth || 148;
      const menuH = accentMenu.offsetHeight || 200;
      const taskbarH = 38;
      const margin = 10;
      accentMenu.style.bottom = '';
      let right = Math.max(8, window.innerWidth - rect.right);
      const menuBottomY = window.innerHeight - (taskbarH + 6);
      const menuTopY = menuBottomY - menuH;
      const deck = document.getElementById('tape-deck');
      if (deck && !document.body.classList.contains('mode-plain')) {
        const deckRect = deck.getBoundingClientRect();
        const overlapsVertically = menuBottomY > deckRect.top && menuTopY < deckRect.bottom;
        const menuLeft = window.innerWidth - right - menuW;
        const overlapsHorizontally = menuLeft < deckRect.right && menuLeft + menuW > deckRect.left;
        if (overlapsVertically && overlapsHorizontally) {
          if (deckRect.left - margin - menuW >= 8) {
            right = window.innerWidth - (deckRect.left - margin);
          } else {
            accentMenu.style.bottom = `${Math.max(8, window.innerHeight - deckRect.top + margin)}px`;
          }
        }
      }
      accentMenu.style.right = `${right}px`;
    }

    function setAccentMenuOpen(open) {
      if (!accentBtn || !accentMenu) return;
      accentMenu.hidden = !open;
      if (open) positionAccentMenu();
      accentBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    applyAccentFn = applyAccent;
    let savedAccent = 'red';
    try {
      const val = localStorage.getItem(ACCENT_KEY);
      if (ACCENTS.includes(val)) savedAccent = val;
    } catch (_) {}
    applyAccent(savedAccent);

    if (accentBtn && accentMenu) {
      accentBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        window.retroAudio?.click();
        setAccentMenuOpen(accentMenu.hidden);
      });

      accentMenu.addEventListener('click', (event) => {
        const opt = event.target.closest('[data-set-accent]');
        if (!opt) return;
        window.retroAudio?.confirm();
        applyAccent(opt.dataset.setAccent);
        setAccentMenuOpen(false);
      });

      document.addEventListener('click', (event) => {
        if (!accentMenu.hidden && !accentMenu.contains(event.target) && event.target !== accentBtn) {
          setAccentMenuOpen(false);
        }
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !accentMenu.hidden) {
          setAccentMenuOpen(false);
          accentBtn.focus();
        }
      });

      window.addEventListener('resize', () => {
        if (!accentMenu.hidden) positionAccentMenu();
      });
    }

    const backToOsBtn = document.getElementById('back-to-os');
    if (backToOsBtn) {
      backToOsBtn.addEventListener('click', () => setMode('os'));
    }

    const pingBtn = document.getElementById('homelab-ping-btn');
    if (pingBtn) {
      let pingRunning = false;
      const PING_FRAMES = ['[o   ]', '[ o  ]', '[  o ]', '[   o]', '[  o ]', '[ o  ]'];
      pingBtn.addEventListener('click', () => {
        if (pingRunning) return;
        const out = document.getElementById('homelab-ping-out');
        const rows = Array.from(document.querySelectorAll('[data-window="homelab"] .mesh-table tbody tr'));
        const origStates = rows.map((row) => {
          const cell = row.lastElementChild;
          return { cell, text: cell ? cell.textContent : '', cls: cell ? cell.className : '' };
        });

        if (prefersReducedMotion || rows.length === 0) {
          window.retroAudio?.confirm();
          if (out) {
            const avg = (1.6 + Math.random() * 2.4).toFixed(1);
            out.textContent = `4/4 pong · avg ${avg} ms (sim)`;
          }
          return;
        }

        pingRunning = true;
        pingBtn.disabled = true;
        window.retroAudio?.confirm();

        let step = 0;
        let frame = 0;
        const rtts = [];
        const bounceTimer = setInterval(() => {
          frame = (frame + 1) % PING_FRAMES.length;
          if (out && step < rows.length) {
            const nodeName = rows[step].firstElementChild?.textContent || 'node';
            out.textContent = `${PING_FRAMES[frame]} pinging ${nodeName}...`;
          }
        }, 120);

        const sweepNext = () => {
          if (step > 0) {
            rows[step - 1].classList.remove('is-pinging');
          }
          if (step >= rows.length) {
            clearInterval(bounceTimer);
            const avg = (rtts.reduce((a, b) => a + b, 0) / Math.max(1, rtts.length)).toFixed(1);
            if (out) out.textContent = `[====] 4/4 pong · avg ${avg} ms (sim)`;
            setTimeout(() => {
              origStates.forEach(({ cell, text, cls }) => {
                if (!cell) return;
                cell.textContent = text;
                cell.className = cls;
              });
              pingBtn.disabled = false;
              pingRunning = false;
            }, 1300);
            return;
          }

          const row = rows[step];
          const nodeName = row.firstElementChild?.textContent || 'node';
          const rtt = 1.4 + Math.random() * 3.1;
          rtts.push(rtt);
          row.classList.add('is-pinging');
          const { cell } = origStates[step];
          if (cell) {
            cell.textContent = `pong ${rtt.toFixed(1)}ms`;
            cell.className = 'is-pong';
          }
          if (out) out.textContent = `${PING_FRAMES[frame]} ${nodeName} -> pong ${rtt.toFixed(1)}ms`;
          window.retroAudio?.blip(480 + step * 70, 0.03, 0.015);
          step += 1;
          setTimeout(sweepNext, 260);
        };

        sweepNext();
      });
    }

    const copyEmailBtn = document.getElementById('copy-email-btn');
    if (copyEmailBtn) {
      copyEmailBtn.addEventListener('click', () => {
        navigator.clipboard?.writeText('rayhan.irfan@gmail.com').then(() => {
          window.retroAudio?.confirm();
          copyEmailBtn.textContent = 'copied';
          setTimeout(() => { copyEmailBtn.textContent = 'copy email'; }, 1400);
        }).catch(() => {
          copyEmailBtn.textContent = 'rayhan.irfan@gmail.com';
        });
      });
    }

    // Check URL parameters and hash for direct plain mode routing
    const urlParams = new URLSearchParams(window.location.search);
    const directPlain = urlParams.has('plain') || urlParams.get('mode') === 'plain' || window.location.hash === '#plain';

    // Restore persisted view mode before boot check
    let savedMode = directPlain ? 'plain' : 'os';
    if (!directPlain) {
      try {
        const val = localStorage.getItem(MODE_KEY);
        if (val === 'plain' || val === 'os') savedMode = val;
      } catch (_) {}
    }

    resetDesktop();
    setMode(savedMode);
    initExperienceTabs();
    initProjectPreviews();
    updateClock();
    setInterval(updateClock, 1000);
    runBoot(false);
  });

  window.rayhanOS = {
    openWindow,
    closeWindow,
    minimizeWindow,
    focusWindow,
    resetDesktop,
    setMode,
    toggleMode,
    setAccent: (name) => applyAccentFn(name),
    getOpenCount: () => Object.values(windowsMap).filter((w) => !w.classList.contains('is-closed')).length,
    getWindowCount: () => Object.keys(windowsMap).length,
    reboot: () => {
      setMode('os');
      runBoot(true);
    },
  };
})();
