# notrayhan.github.io

Personal portfolio for Rayhan Irfan, deployed on GitHub Pages.
Built with Eleventy (`@11ty/eleventy` v3) + Nunjucks + modular vanilla CSS/JS without frontend frameworks or bundlers.

Dual-mode architecture driven by `_data/*.json`:
1. OS Mode (default): Retro CRT desktop workspace with draggable windows, taskbar, terminal, docked audio player, interactive ASCII world map, and Joy Division pulsar wave visualizer.
2. Plain Mode: Clean editorial layout for recruiters (`assets/css/plain.css`, Inter font) with visible `/resume.pdf` link.

## Architecture
- `.eleventy.js`: Passthrough copies `assets`, `img`, `fonts`, and `resume.pdf`.
- `_includes/base.njk` + `index.md`: Renders both OS and Plain modes from `_data/*.json`.
- `_data/`: Single source of truth for `experience.json`, `projects.json`, and `homelab.json`.
- `assets/css/`: `theme.css` (OS mode) and `plain.css` (Plain mode).
- `assets/js/`: Modular vanilla scripts (`audio.js`, `desktop.js`, `mesh-bg.js`, `terminal.js`).
- `_site/`: Ignored in git. Built by Eleventy and deployed by GitHub Actions.

## Technical Rules & Invariants
- Audio muting: Always mute with `GainNode.gain`, never `audio.muted = true` (Chromium zeroes the `AnalyserNode` on `audio.muted`). Keep `AnalyserNode` before `GainNode`.
- Cache busting: Increment `?v=N` query strings in `_includes/base.njk` whenever updating CSS or JS files.
- Terminal & Boot: Preserve the `90ms` delay before registering boot skip listeners so pressing `Enter` on `reboot` does not skip immediately.
- Layout: Never set `overflow-x: hidden` on `body` (breaks middle-click autoscroll; use `overflow-x: clip`).
- Copy: Keep lowercase across portfolio copy. Always use `ericsson software technology` (singular).
- Privacy: Never commit phone numbers, real Tailscale/private IPs (`100.64.*`), internal disk paths (`F:\...`), or internal ticket keys.

## Commands
```bash
npm run build                  # rebuild _site/ with Eleventy
npx @11ty/eleventy --serve     # local dev server
node --check assets/js/*.js    # syntax check
```

## Guardrails
- Commit author: `notrayhan <54970814+notrayhan@users.noreply.github.com>`. Wait for user confirmation before committing or pushing. Use `git -c http.postBuffer=52428800 push` if large audio commits hit HTTP 401.
- Preferred skills: `ponytail`, `simple-english`, `impeccable`, `anti-slop-writing`.
- Delegate mechanical tasks (log summaries, diff summaries, boilerplate) to the local `ollama` MCP tool `ask_local` (`model="qwen"` default).
