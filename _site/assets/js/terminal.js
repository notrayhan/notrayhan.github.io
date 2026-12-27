(() => {
  const WINDOWS = ['about', 'experience', 'projects', 'homelab', 'contact', 'terminal'];

  const FILES = {
    'about.txt': [
      'rayhan irfan',
      'csse student @ university of washington, bothell (expected march 2027)',
      'bellevue, wa | originally from indonesia',
      'focus: software engineering, security remediation, linux homelabbing',
    ].join('\n'),
    'experience.log': [
      '[2026-06..2026-12] ericsson software technology — software engineer intern (athlone, ireland)',
      '  46+ cves resolved across 18 merged prs; rabbitmq & spring backports; repo-auditor cli; github actions + docker caching (>60% faster)',
      '[2024-09..current] university of washington, bothell — lead peer tutor + facilitator',
      '  30+ students/week in dsa and oop (java, c++); mentor new peer tutors',
      '[2023-03..2025-10] coding with kids — coding instructor',
      '  15+ k-12 students/week across java, c#, and python',
    ].join('\n'),
    'projects.md': [
      '- chesticles: chess coach cli and agent skill -> https://github.com/notrayhan/chesticles',
      '- ditto: authentic voice correspondence skill -> https://github.com/notrayhan/ditto',
      '- deadlock recommender: match classifier and counter-item engine -> https://github.com/notrayhan/Deadlock-Item-Counter-Recommender',
      '- ollama-mcp: python stdio mcp server for local ollama -> https://github.com/notrayhan/ollama-mcp',
      '- disk-audit: read-only rust cli -> https://github.com/notrayhan/disk-audit',
      '- reverie: full-stack spotify room player -> https://github.com/notrayhan/reverie',
    ].join('\n'),
    'homelab.conf': [
      '# private tailscale mesh (zero open router ports)',
      'pi-hub    100.x.x.1  pi 3          wol trigger + pi-hole v6 dnssec',
      'win-pc    100.x.x.2  win11 / wsl2  r7 3800x · rx 9060 xt · opencode + ollama + sunshine',
      'macbook   100.x.x.3  macbook m1    remote dev client',
      'iphone    100.x.x.4  iphone        remote dev + dns client',
      '# ai: central opencode on desktop -> local ollama (qwen, gemma) + cloud apis (deepseek, gemini)',
    ].join('\n'),
    'contact.txt': [
      'email:     rayhan.irfan@gmail.com',
      'github:    https://github.com/notrayhan',
      'est gh:    https://github.com/rayhanest',
      'linkedin:  https://www.linkedin.com/in/rayhanirfan/',
      'instagram: https://www.instagram.com/notrayhan/',
      'music:     https://notrayhan.github.io/what-now/',
    ].join('\n'),
    'resume.pdf': '[binary file: application/pdf] -> type "resume" to open in a new tab',
  };

  const COMMANDS = [
    'help',
    'ls',
    'cat',
    'whoami',
    'open',
    'resume',
    'tailscale',
    'accent',
    'plain',
    'clear',
    'reboot',
    'neofetch',
    'sudo',
    'whatnow',
  ];

  const ACCENTS = ['red', 'amber', 'green', 'ice', 'violet', 'mono'];
  const BOOT_TIME = Date.now();

  function formatUptime() {
    const totalSec = Math.floor((Date.now() - BOOT_TIME) / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  }

  const HISTORY = [];
  let historyIdx = 0;

  function detectVisitorHost() {
    const ua = (navigator.userAgent || '').toLowerCase();
    if (ua.includes('iphone')) return 'iphone';
    if (ua.includes('ipad')) return 'ipad';
    if (ua.includes('android')) return 'android';
    if (ua.includes('mac os') || ua.includes('macintosh')) return 'mac';
    if (ua.includes('windows')) return 'windows';
    if (ua.includes('cros')) return 'chromebook';
    if (ua.includes('linux')) return 'linux';
    return 'web';
  }

  const HOST_NAME = detectVisitorHost();
  const PROMPT_STR = `guest@${HOST_NAME}:~$`;

  function appendLine(output, text, cls = '') {
    const div = document.createElement('div');
    div.className = `term-line ${cls}`.trim();
    div.textContent = text;
    output.appendChild(div);
  }

  function scrollBottom(body) {
    if (body) body.scrollTop = body.scrollHeight;
  }

  function runCommand(raw, output, body) {
    const input = raw.trim();
    appendLine(output, `${PROMPT_STR} ${raw}`, 'is-cmd');
    if (!input) {
      scrollBottom(body);
      return;
    }

    HISTORY.push(input);
    historyIdx = HISTORY.length;

    const parts = input.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');

    switch (cmd) {
      case 'help':
        appendLine(output, [
          'available commands:',
          '  help              show this list',
          '  ls                list files in /home/rayhan',
          '  cat <file>        print a file',
          '  whoami            short intro',
          '  open <window>     open: ' + WINDOWS.join(', '),
          '  resume            open candidate resume (/resume.pdf)',
          '  tailscale status  show sanitized ascii mesh map',
          '  tailscale ping    simulate a loose ping to a mesh node',
          '  accent <name>     switch palette: ' + ACCENTS.join(', '),
          '  plain             switch to static plain mode',
          '  neofetch          live browser + session info',
          '  whatnow           highlight the docked tape deck',
          '  reboot            replay boot sequence',
          '  clear             clear terminal output',
        ].join('\n'), 'is-ok');
        break;

      case 'ls':
        appendLine(output, Object.keys(FILES).join('   '), 'is-ok');
        break;

      case 'cat': {
        if (!arg) {
          appendLine(output, 'usage: cat <file> (try: ls)', 'is-err');
          window.retroAudio?.error();
          break;
        }
        const match = FILES[arg];
        if (!match) {
          appendLine(output, `cat: ${arg}: no such file`, 'is-err');
          window.retroAudio?.error();
        } else {
          appendLine(output, match);
          window.retroAudio?.confirm();
        }
        break;
      }

      case 'whoami':
        appendLine(output, 'rayhan — csse student @ uw bothell, prev. swe intern @ ericsson (est), homelab tinkerer.');
        break;

      case 'resume': {
        appendLine(output, 'fetching /resume.pdf... [opened in new tab]', 'is-ok');
        window.retroAudio?.confirm();
        const win = window.open('/resume.pdf', '_blank');
        if (!win) {
          appendLine(output, 'popup blocked. direct link: /resume.pdf', 'is-warn');
        }
        break;
      }

      case 'open': {
        const winId = arg.toLowerCase();
        if (!WINDOWS.includes(winId)) {
          appendLine(output, `open: unknown window "${arg}". options: ${WINDOWS.join(', ')}`, 'is-err');
          window.retroAudio?.error();
          break;
        }
        window.rayhanOS?.openWindow(winId);
        appendLine(output, `opened window: ${winId}`, 'is-ok');
        window.retroAudio?.confirm();
        break;
      }

      case 'tailscale': {
        const sub = (parts[1] || '').toLowerCase();
        if (sub === 'status') {
          appendLine(output, [
            'tailnet: sanitized-mesh (4/4 online, ips redacted)',
            '',
            '  [win-pc 100.x.x.2]       [macbook 100.x.x.3]',
            '           \\                     /',
            '            +--- [pi-hub] ------+',
            '                  100.x.x.1',
            '                  wol + pi-hole v6',
            '                      |',
            '              [iphone 100.x.x.4]',
          ].join('\n'), 'is-ok');
        } else if (sub === 'ping') {
          const target = parts[2] || 'pi-hub';
          const r1 = (1.3 + Math.random() * 1.4).toFixed(1);
          const r2 = (1.1 + Math.random() * 1.5).toFixed(1);
          appendLine(output, [
            `pong from ${target} (100.x.x.x) via DERP(sea) in ${r1}ms`,
            `pong from ${target} (100.x.x.x) via direct in ${r2}ms`,
          ].join('\n'), 'is-ok');
          window.retroAudio?.confirm();
        } else {
          appendLine(output, 'usage: tailscale <status|ping [node]>', 'is-err');
          window.retroAudio?.error();
        }
        break;
      }

      case 'plain':
        appendLine(output, 'switching to plain mode...', 'is-accent');
        setTimeout(() => window.rayhanOS?.setMode('plain'), 120);
        break;

      case 'accent': {
        const chosen = arg.toLowerCase();
        if (!chosen || !ACCENTS.includes(chosen)) {
          appendLine(output, `usage: accent <${ACCENTS.join('|')}>`, 'is-err');
          window.retroAudio?.error();
          break;
        }
        window.rayhanOS?.setAccent?.(chosen);
        appendLine(output, `accent switched to ${chosen}`, 'is-ok');
        window.retroAudio?.confirm();
        break;
      }

      case 'neofetch': {
        const dpr = window.devicePixelRatio || 1;
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown';
        const accent = document.documentElement.dataset.accent || 'red';
        const sfx = window.retroAudio?.isSfxEnabled?.() ? 'on' : 'off';
        const openCount = window.rayhanOS?.getOpenCount?.() ?? 0;
        const totalCount = window.rayhanOS?.getWindowCount?.() ?? 6;
        const colorCap = navigator.deviceMemory ? `${navigator.deviceMemory}gb ram (approx)` : 'sandboxed';
        appendLine(output, [
          `  _____     guest@${HOST_NAME}`,
          ' |  _  |    --------------',
          ` | |_) |    viewport: ${window.innerWidth}x${window.innerHeight} @${dpr}x`,
          ` |  _ <     timezone: ${tz}`,
          ` |_| \\_\\    uptime:   ${formatUptime()} (this session)`,
          `            memory:   ${colorCap}`,
          `            accent:   ${accent} | sfx: ${sfx}`,
          `            windows:  ${openCount}/${totalCount} open`,
        ].join('\n'), 'is-accent');
        break;
      }

      case 'sudo':
        appendLine(output, 'nice try. this user is not in the sudoers file. this incident will be ignored.', 'is-err');
        window.retroAudio?.error();
        break;

      case 'whatnow': {
        const deck = document.getElementById('tape-deck');
        if (deck) {
          deck.classList.add('is-highlighted');
          setTimeout(() => deck.classList.remove('is-highlighted'), 1600);
        }
        appendLine(output, 'what now - "blur" (dirty laundry) -> https://notrayhan.github.io/what-now/', 'is-accent');
        window.retroAudio?.confirm();
        break;
      }

      case 'reboot':
        window.rayhanOS?.reboot();
        break;

      case 'clear':
        output.innerHTML = '';
        break;

      default:
        appendLine(output, `command not found: ${cmd}. type "help".`, 'is-err');
        window.retroAudio?.error();
    }

    scrollBottom(body);
  }

  function autocomplete(value) {
    const parts = value.split(/\s+/);
    if (parts.length === 1) {
      const prefix = parts[0].toLowerCase();
      const hits = COMMANDS.filter((c) => c.startsWith(prefix));
      return hits.length === 1 ? `${hits[0]} ` : value;
    }
    const cmd = parts[0].toLowerCase();
    const prefix = (parts[1] || '').toLowerCase();
    if (cmd === 'cat') {
      const hits = Object.keys(FILES).filter((f) => f.startsWith(prefix));
      return hits.length === 1 ? `cat ${hits[0]}` : value;
    }
    if (cmd === 'open') {
      const hits = WINDOWS.filter((w) => w.startsWith(prefix));
      return hits.length === 1 ? `open ${hits[0]}` : value;
    }
    if (cmd === 'tailscale') {
      const hits = ['status', 'ping'].filter((s) => s.startsWith(prefix));
      return hits.length === 1 ? `tailscale ${hits[0]}` : value;
    }
    if (cmd === 'accent') {
      const hits = ACCENTS.filter((a) => a.startsWith(prefix));
      return hits.length === 1 ? `accent ${hits[0]}` : value;
    }
    return value;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const output = document.getElementById('term-output');
    const input = document.getElementById('term-input');
    const body = document.getElementById('term-body');
    if (!output || !input || !body) return;

    const promptLabel = document.getElementById('term-prompt-label');
    const winHost = document.getElementById('term-win-host');
    const badgeHost = document.getElementById('badge-host');
    if (promptLabel) promptLabel.textContent = PROMPT_STR;
    if (winHost) winHost.textContent = `guest@${HOST_NAME}`;
    if (badgeHost) badgeHost.textContent = HOST_NAME;

    appendLine(output, 'welcome to rayhanOS. type "help" or click icons on the left.', 'is-ok');

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        const val = input.value;
        input.value = '';
        runCommand(val, output, body);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (historyIdx > 0) {
          historyIdx -= 1;
          input.value = HISTORY[historyIdx];
        }
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        if (historyIdx < HISTORY.length - 1) {
          historyIdx += 1;
          input.value = HISTORY[historyIdx];
        } else {
          historyIdx = HISTORY.length;
          input.value = '';
        }
      } else if (event.key === 'Tab') {
        event.preventDefault();
        input.value = autocomplete(input.value);
      }
    });

    body.addEventListener('click', () => {
      if (!window.getSelection()?.toString()) {
        input.focus({ preventScroll: true });
      }
    });
  });
})();
