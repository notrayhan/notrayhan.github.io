# AGENTS.md — notrayhan.github.io

## Overview
Personal portfolio for Rayhan Irfan, deployed on GitHub Pages. Built with **Eleventy (`@11ty/eleventy` v3) + Nunjucks + modular vanilla CSS/JS** — no React, Vue, or bundler bloat.

Dual-mode single-page architecture backed by one shared set of `_data/*.json` files:
1. **OS Mode (default)**: Retro dark CRT/OS workspace inspired by `henryheffernan.com` (`#111111` base, `#ece6e6` text, default muted dark-red `#f09090` / `#e06c6c` / `#5e1111` accent, sharp `1px` borders, subtle scanlines, system monospace stack).
   - Skippable `RAYHAN-BIOS v2.7` boot screen (runs once per tab via `sessionStorage`, click/key skips, respects `prefers-reduced-motion`, replayable via `reboot`).
   - Calm static **dot-matrix grid + fine film-grain** background tinted to the active CSS accent.
   - Draggable, z-index-stackable windows (`about`, `terminal`, `experience`, `projects`, `homelab`, `contact`). Initial desktop load opens `experience` and `terminal` (mobile default tab: `experience`).
   - Left desktop icon dock (including `/resume.pdf`) + slim bottom taskbar with open-window tabs, `accent` palette popover (`red` default, `amber`, `green`, `ice`, `violet`, `mono`, saved in `localStorage`), `Plain Mode` toggle, `sfx` toggle (on by default, lazy `AudioContext`), and live Seattle (`America/Los_Angeles`) clock.
   - Interactive mini-terminal (`guest@windows`, `guest@mac`, `guest@linux`, etc. derived from `navigator.userAgent`) with tab-autocomplete, history, live-session `neofetch`, `help`, `ls`, `cat`, `whoami`, `open`, `accent`, `tailscale status`, `tailscale ping`, `plain`, `clear`, `reboot`, `sudo`, and `whatnow`.
   - Docked `deck://what-now` mini-player playing full local `/assets/audio/blur.mp3` (`3:54`, `preload="metadata"`, `loop = true`) with `blur-cover.png`, scrubber, quadratic (`v * v`) volume slider defaulting to `25%` (`-24 dB`) via Web Audio `GainNode` (`setTargetAtTime` smoothing) + `AnalyserNode` placed *before* `GainNode`, 10-bar FFT meter, and the signature **black-hole audio visualizer** in `assets/js/mesh-bg.js` (event horizon, lensing haze, mirrored smoothed photon rings, tilted accretion disk, 28 orbiting specks, 14 inward-spiraling infall stars, smooth `vizFade`).
2. **Plain Mode**: Fast-scanning, matte, single-column editorial layout (`assets/css/plain.css`, self-hosted `Inter`) for recruiters, synced to the same data files, with a visible `/resume.pdf` nav link.

## Current Snapshot
- **Branch**: `main` at `61d27c4` (`Polish background, recruiter UX, resume links, and authentic project notes`), clean working tree, pushed to `origin/main`.
- **Recent polish (do not undo)**:
  - Removed static SVG planets, click-ripple constellation mesh, and background tooltips in favor of the calm dot-matrix + grain backdrop so the black-hole visualizer hits harder when playing.
  - Added `/resume.pdf` links in Plain Mode nav, OS Mode left dock, and `about.txt`.
  - Added authentic human-voice notes (`human` field) to `_data/projects.json` and `_data/homelab.json`.
  - Fixed accent popover overlap with `deck://what-now` and `ollama-mcp` ASCII preview horizontal overflow.
- **Open check**: Confirm `expected march 2027` in `about.txt` / `index.md` with the user before changing it. (`_data/interests.json` is currently unused leftover data; verify before deleting.)

## Architecture & Key Files
- `.eleventy.js` — Passthrough copies `assets`, `img`, `fonts`, and `resume.pdf`. (`.eleventyignore` excludes `README.md` and `AGENTS.md` from `_site/`.)
- `_includes/base.njk` + `index.md` — Renders both OS Mode and Plain Mode from shared data.
- `_data/experience.json` — 3 roles with company-logo color accents:
  - `ericsson software technology` (**singular `technology`**, white official Ericsson SVG `#ffffff`, `#7cc4ff`, `https://www.est.tech/`, `github.com/rayhanest`).
  - `university of washington, bothell` (`#b394ff`, `https://www.uwb.edu/learning-commons/`).
  - `coding with kids` (`#ff914d`).
  - TrickFire Robotics was intentionally omitted.
- `_data/projects.json` — `ollama-mcp`, `disk-audit`, `reverie` (each with `human` voice line). Deadlock Item-Counter Recommender was intentionally removed.
- `_data/homelab.json` — Sanitized 4-node Tailscale mesh (`pi-hub`, `win-pc`, `macbook`, `iphone` with masked `100.x.x.x` placeholders), 5 concise notes, and `human` line.
- `assets/css/{theme,plain}.css` — OS Mode and Plain Mode styles.
- `assets/js/{audio,desktop,mesh-bg,terminal}.js` — Audio/FFT/GainNode, window manager/BIOS/taskbar/ping animation, black-hole canvas visualizer, and mini-terminal.
- `assets/audio/blur.mp3` + `img/{blur-cover.png,whatnow.jpeg,ericsson.svg,uw.svg,cwk.png}` + `resume.pdf`.
- `_site/` — **Tracked in git**; always run `npm run build` after edits so `_site/` stays in sync.

## Settled Design, Content & Technical Rules
- **Anti-AI-slop & matte craft**: No rounded glassmorphism cards, no soft glow blobs, no redundant buttons (e.g., no `open ...` buttons in `about.txt`; project rows select the preview while explicit `github`/`listen` anchors navigate), no regurgitating bio info in `neofetch`.
- **Voice & copy**: Lowercase throughout, plain English, concise high-level bullets without heavy jargon, zero corporate buzzwords. Preserve exact real metrics (`46+ cves`, `18 pull requests`, `60%` faster CI via Docker layer caching, `150+` repos via `repo-auditor`, `30+` students weekly).
- **Exact naming**: Always `ericsson software technology` (not `technologies`). Terminal prompt uses visitor OS (`guest@<os>`), not `rayhan@tailnet`.
- **Plain Mode parity**: Keep Plain Mode synced with OS Mode content, except omit the simulated `state` column in `#plain-homelab` so recruiters don't mistake mock labels for live uptime.
- **Technical gotchas**:
  - **Cache busting**: Bump `?v=N` query params in `_includes/base.njk` whenever changing CSS or JS files.
  - **Audio muting**: Mute via `GainNode`, NEVER `audio.muted = true` (Chromium zeroes `AnalyserNode` when muted). Keep `AnalyserNode` upstream of `GainNode` so visualizers work at low volume.
  - **Boot skip race**: Keep the `120ms` delay before attaching `keydown` skip listeners in `runBoot()` so pressing `Enter` on `reboot` does not immediately skip the boot screen.
  - **Middle-mouse autoscroll**: Never set `overflow-x: hidden` on `body` (use `overflow-x: clip`).
- **Strict privacy**: Never commit phone numbers, real private/Tailscale IPs (`100.64.*`), MAC addresses, internal drive paths (`F:\...`), internal ports (`11434`), or internal Ericsson ticket IDs (`ESTA-*`).

## Commands & Verification
```bash
npm run build                  # rebuild _site/ with Eleventy
npx @11ty/eleventy --serve     # local dev preview
node --check assets/js/*.js    # JS syntax check
```
Verify in a browser at desktop (`1280x937` and `1920x917`) and mobile (`390x844`): zero console errors, zero horizontal overflow, clean popover positioning, mobile `×` close & active-tab toggle, black-hole visualizer on play, and Plain Mode parity.

## Workflow & Guardrails
- **Git & pushing**: Wait for user confirmation before committing/pushing unless explicitly asked. Commit author: `rayhan <54970814+notrayhan@users.noreply.github.io>`. Because `blur.mp3` sits in both `assets/audio/` and `_site/assets/audio/`, use `git -c http.postBuffer=52428800 push` if Git hits a chunked HTTP 401.
- **Preferred skills**: `ponytail`, `simple-english`, `grilling` / `grill-me`, `impeccable`, `design-taste-frontend`, `taste-copywriting`.
- **Local Ollama MCP delegation**:
  - Delegate high-input/low-output mechanical chores (log summaries, diff summaries, regex, boilerplate, commit messages) to the local `ollama` MCP tool `ask_local`.
  - When analyzing a local file or log, pass `input_path` so the raw file never enters cloud context.
  - Use `model="qwen"` for fast mechanical tasks and `model="gemma"` for heavier single-file reasoning or explanations.
  - Leave `think=False` unless a reasoning task genuinely benefits from chain-of-thought output.
  - Keep multi-file edits, architecture decisions, and final debugging in the cloud model.
