# ThreeJSASCIICampfire

**Live demo:** https://campfire.three.sudarshantechlabs.com

![License: MIT](https://img.shields.io/badge/license-MIT-green) ![three.js r170](https://img.shields.io/badge/three.js-r170-black) ![WebGL](https://img.shields.io/badge/platform-WebGL-blue)

> A campfire in a forest clearing under a sky full of stars, drawn in coloured ASCII letters and rendered live with three.js. The flames dance, sparks rise and fade, the Milky Way turns slowly overhead and now and then a shooting star crosses the sky.

ThreeJSASCIICampfire is a single-page WebGL piece. A fire burns in a ring of stones in the middle of a clearing, with a tent on the left, a log to sit on in front and a line of pines behind. The flames are white-yellow in the core, orange further out and red at the tips. Sparks fly up, smoke drifts off with the wind, and the firelight warms the grass, the tent and the trees. Left alone, the fire burns down to glowing embers over about three minutes. Click the fire to add a log: it flares up and throws a burst of sparks. Click the open sky for a shooting star, or change the wind from calm to a breeze to gusty and watch the flames, sparks and smoke lean. Every pixel on screen is a letter from a 17-step ASCII ramp.

## Screenshots

![ThreeJSASCIICampfire screenshot 1](screenshots/screenshot-1.jpg)
![ThreeJSASCIICampfire screenshot 2](screenshots/screenshot-2.jpg)
![ThreeJSASCIICampfire screenshot 3](screenshots/screenshot-3.jpg)
![ThreeJSASCIICampfire screenshot 4](screenshots/screenshot-4.jpg)
![ThreeJSASCIICampfire screenshot 5](screenshots/screenshot-5.jpg)

## Overview

The sky, the Milky Way, the tree line and the ground are painted by one fragment shader into a small off-screen image with two by three and a half texels per character cell. The stars, the tent, the stones, the logs, the smoke, two big framing pines, the flames and the sparks are drawn over it as points in six layers. A full-screen shader then reads each cell's colour, picks a letter by its brightness and draws that letter in the cell's colour. Everything that moves comes from a seeded simulation in plain JavaScript, shared line for line with the terminal version, [PythonASCIICampfireTerminal](https://github.com/SUDARSHANCHAUDHARI/PythonASCIICampfireTerminal), so both show the same night. There is no model, no texture file, no npm install and no build step.

## Features

- **The fire**: seven tongues of flame whose heights and widths dance with noise, white-yellow in the core, then orange, then red at the tips, with small licks of flame that break off and fade. Under them the logs char black and glow through their cracks, and embers pulse in the ashes.
- **Burning down**: with no new wood the fire shrinks from a full blaze to low flames to glowing embers over about three minutes, and its light on the clearing dims and turns redder.
- **Add a log**: click the fire, press `L` or use **Add a log**. The fire flares, a fresh log lands on it and a burst of sparks flies up. Once the fire is full, a log is refused.
- **Sparks** that rise, wander and fade, and **smoke** that drifts up and away with the wind.
- **Wind** in three strengths: calm, a breeze (the default) and gusty. The flames, sparks and smoke all lean with it, and gusty wind comes in gusts.
- **The night sky**: twinkling stars in a few tints and a Milky Way with a dark dust lane, all turning slowly around a point above the top-right corner.
- **Shooting stars** every 9 to 20 seconds. Click the open sky to start one there, or press `T` or use **Shooting star**.
- A ring of stones lit on the side toward the fire, a tent with an open door and a lantern inside, a log bench with a sawn end, grass with tufts and bare earth and ash around the fire, and two rows of pines with undergrowth behind the clearing.
- A status line such as `campfire · breeze · fire burning 87% · logs 4 · sparks 25 · next shooting star in 2 s`.
- A cell size slider from 4 to 10 pixels: small cells give fine detail, big cells give chunky letters.
- **Screenshot** saves a PNG; **Record** saves a video (MP4 where the browser supports it, otherwise WebM).
- A hamburger button opens the settings: **Wind**, **Fire and sky** (Add a log, Shooting star), **Cell size** and **Capture**.
- Keyboard shortcuts: `W` wind, `L` add a log, `T` shooting star, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart.
- URL option: `?wind=gusty` (or `calm`, `breeze`).
- Reduced-motion support: with `prefers-reduced-motion`, the night starts paused. Clicks, keys and the panel still work.
- A plain message instead of a blank screen when WebGL is not available.

## Usage

Open the page through any static file server:

```sh
git clone https://github.com/SUDARSHANCHAUDHARI/ThreeJSASCIICampfire.git
cd ThreeJSASCIICampfire
python3 -m http.server -b 127.0.0.1 8080
# open http://127.0.0.1:8080
```

Requirements: a current browser with WebGL 2 and an internet connection. three.js and the fonts load from a CDN.

## How It Works

- **Two passes.** The clearing renders into an off-screen target with 2 texels per character cell across and 3.5 down, so a texel is square on screen and round stars stay round. A full-screen shader samples each cell, takes its brightest colour channel as brightness and picks glyph `floor(clamp(lum^0.75 × 1.1, 0, 0.999) × 17)` from the ramp ` .,:-~=+*vxo%#&W@`. The letter comes from a glyph atlas drawn on a 2D canvas and is tinted with the cell's colour.
- **The clearing.** The view is 60 units tall and every part of the scene stands at a fraction of its width. The shader paints a dark night sky with a faint airglow near the horizon, the Milky Way, the warm glow the fire throws on the sky, a near row of tall pines with gaps, a far row of shorter ones, dark undergrowth at their feet, and the clearing: grass with tufts, bare earth and ash around the fire, and a warm pool of firelight that grows and shrinks with the fire.
- **Six point layers.** Back to front: stars and shooting stars, then the tent, stones, logs and bench, then the smoke (added as a soft glow), then the two big framing pines, then the embers, flames and sparks, and last a soft additive glow. The framing pines never move, so they are uploaded once; the rest is rebuilt every frame.
- **The fire.** The fuel falls a little every second, faster when the fire is big, so a full fire burns down to embers in about three minutes. The size of the flames follows the fuel and shrinks smoothly to nothing as it reaches embers. A log adds fuel and a flare that fades over 1.6 seconds. The number of sparks and puffs of smoke a second follows the flames too.
- **The sky.** The stars and the Milky Way turn around one point at a fixed slow rate. Each star twinkles at its own pace. A shooting star crosses at 50 to 80 units a second and is gone within a second.
- **Wind.** Each strength sets a target wind and how strong its gusts are; the wind eases toward the target, the flames lean with it, and the sparks and smoke are carried by it.
- **Shared maths.** The shader uses a GLSL port of the simulation's integer hash, value noise, tree line and Milky Way band with unsigned 32-bit maths, so the scene matches the terminal version.
- **Colour.** three.js colour management is off and the output is linear, so the colours in the code reach the screen unchanged.
- **Same night every time.** All placement and every random choice use a seeded generator (mulberry32), so the stars, the stones, the logs and the timings start the same on every load.

## Tech Stack

- [three.js](https://threejs.org/) r170, loaded as ES modules from jsDelivr through an import map
- WebGL 2 and GLSL ES 3.00
- `MediaRecorder` for video capture
- HTML and CSS, no framework and no build step
- Fonts: Chakra Petch and IBM Plex Mono from Google Fonts
- Node checks: three.js r170 (MIT), fetched into `checks/vendor/` and not committed

## Deployment

Served by the shared **threejs-sites** Cloudflare Worker at
**https://campfire.three.sudarshantechlabs.com**. A push to `main` does not deploy: after a change, redeploy from the `stl-edge` repo.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty, there is no build) |
| Build output directory | `/` |

`_headers` adds the security headers. There is no `_redirects`: it is one page with no routes.

**Visit counter.** `functions/api/visits.js` is a Cloudflare Pages Function at `/api/visits` (GET reads, POST adds one). The page counts one visit per browser per day and shows the total in the top-left corner; while a recording is running the `● REC` line shares that corner. The count is stored in the shared D1 database `sudarshantechlabs-visits`, bound to the Pages project as `DB`, in the row `campfire`; the table creates itself. Without the binding, or on a local server, the counter simply stays hidden.

## License

MIT © 2026 Sudarshan Kishor Chaudhari (SudarshanTechLabs) — see [LICENSE](LICENSE).

---

## About

I'm Sudarshan Kishor Chaudhari, a Senior Quality Engineer, Test Automation specialist, and AI systems builder based in Bangkok, Thailand.

I have 13+ years of experience in software quality engineering, working across SaaS, fintech, gaming, web, mobile, cloud, and digital signage platforms. My background combines hands-on test automation with QA leadership, test strategy, CI/CD, release quality, production investigation, and cross-platform validation.

Alongside my professional QA career, I run [SudarshanTechLabs](https://sudarshantechlabs.com/), my independent engineering and product lab where I design, build, test, and ship software across Android, web, AI, cybersecurity, developer tooling, and cross-platform applications.

### What I work on

- ⚙️ **Quality Engineering & Test Automation** — Playwright, Selenium, Cypress, Appium, API testing, automation frameworks, end-to-end testing, CI/CD, release gates, GitHub Actions, risk-based testing, and production validation
- 🤖 **AI Systems & Automation** — AI agents, multi-agent orchestration, MCP servers, AI-assisted QA, prompt tooling, developer workflows, automation systems, and Claude Code plugins
- 📱 **Mobile & Cross-Platform Applications** — Android applications built with Kotlin and Jetpack Compose, Google Play releases, automated build and publishing pipelines, and cross-platform development spanning iOS, web, Windows, and macOS
- 🌐 **Web Applications & Platforms** — Full-stack applications using Next.js, TypeScript, Firebase, Cloudflare, REST APIs, and modern web infrastructure
- 🛠️ **Developer Tooling & CLI Engineering** — Rust, Python, TypeScript, CLI utilities, multi-repository tooling, build automation, release tooling, and engineering productivity systems
- 🛡️ **Cybersecurity & Observability** — Threat detection, log analysis, security auditing, vulnerability assessment, monitoring, and security-focused developer tools
- 📺 **Digital Signage & Device Platforms** — Content validation, playback testing, device compatibility, production investigation, monitoring, and QA across diverse hardware and operating-system environments

My work sits at the intersection of quality engineering, automation, AI, and software development. I approach products with a QA mindset from the beginning: understanding failure modes, designing for testability, automating repetitive work, and building release confidence into the engineering process.

Through SudarshanTechLabs, I also build products and tools from idea to production, covering architecture, development, testing, CI/CD, release automation, monitoring, and ongoing maintenance.

🌐 [sudarshantechlabs.com](https://sudarshantechlabs.com/) · 💼 [LinkedIn](https://linkedin.com/in/sudarshan-chaudhari) · 🐙 [GitHub](https://github.com/SUDARSHANCHAUDHARI) · ✉️ [sunny.sudarshan@gmail.com](mailto:sunny.sudarshan@gmail.com)
