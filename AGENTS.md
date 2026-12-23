# ThreeJSASCIICampfire Repository Instructions

## Scope

ThreeJSASCIICampfire is a single static page, `index.html`, with no build step and no asset files. Node checks live in `checks/`, and the shared `threejs-sites` Worker answers `/api/visits` and holds the `DB` binding; `functions/api/visits.js` is the older Cloudflare Pages version of the visit counter, kept but not deployed. Its runtime is three.js r170 (ES modules from jsDelivr through an import map, pinned to an exact version) and Google Fonts. Do not add a framework, bundler, backend or analytics unless the project owner explicitly asks.

## Behavior contracts

- The simulation lives between `// SIM-START` and `// SIM-END`. It is plain JavaScript with no THREE or DOM use, so `checks/sim-check.mjs` can cut it out and run it. The Python terminal version (`PythonASCIICampfireTerminal/campfire.py`) is a line-for-line port with the same constants, `rng`, `hash2`, `vnoise`, emitters, step order and order of random draws; keep the two in step.
- The view is `WORLD_H` = 60 units tall with y up from the bottom edge; x runs across. Everything in `layout(W)` stands at a fraction of the view's width W, so a resize that changes the aspect starts the night again.
- The scene, back to front: a dark night sky with a faint airglow, the Milky Way (`skyBand`) and the fire's glow; a far row of pines on `FAR_BASE` = 22 and a near row with gaps on `NEAR_BASE` = 20.6 (`pineHit`, `treeAt`), with undergrowth at their feet; the clearing below `clearingEdge` (grass with tufts, bare earth and ash by the fire, and the fire's warm pool). In front stand the tent at 0.2 W (open door, lantern inside, guy ropes), the fire at 0.5 W in a ring of `STONES` = 14 stones, the log bench on the right, and two big framing pines at the left and right edges.
- The fire: `fuel` starts at `FUEL_START` = 1 and falls by `(0.003 + 0.004 × fuel)` per second, so a full fire reaches embers (`EMBER_AT` = 0.12) in about three minutes. `flameLevel` follows the fuel, shrinks smoothly to 0 below `EMBER_AT` and adds 0.45 × `flare`. Status names: roaring above 1.05, burning above 0.5, low above `EMBER_AT`, then embers.
- `addLog` (click on the fire within `FIRE_HIT` = 8 units, `L`, or the panel) adds `LOG_FUEL` = 0.45 up to `FUEL_MAX` = 1.4, sets `flare` to 1 (it fades over 1.6 s), adds a log (at most `MAX_LOGS` = 7) and throws `BURST` = 70 sparks. Within 0.05 of `FUEL_MAX` it is refused with "the fire is full".
- Flames: seven tongues whose heights and widths dance with noise and lean with `lean`; colour runs through `FLAME` from white-yellow in the core to orange to red at the tips, with licks of flame above the tips. Logs char black within 8 s and glow through cracks; embers pulse in the ashes.
- Sparks: at most `MAX_SPARKS` = 500, rising and carried by the wind. Smoke: at most `MAX_SMOKE` = 160 puffs, drawn as a soft additive glow.
- Shooting stars: the first after 4-9 s (`SHOOT_FIRST`), then every 9-20 s (`SHOOT_GAP`). `launchStar` always draws the same random numbers, so a click in the open sky (above `FAR_BASE`, outside the trees) starts one at that point, and `T` or the panel starts one at random.
- The sky turns around `layout.pole` at `SKY_RATE` = 0.0025 rad/s from `SKY0` = 0.6. Stars are placed on that disc at `STAR_DENSITY` = 0.16 per square unit (at most `MAX_STARS` = 8000) and twinkle at their own pace.
- Wind: `calm`, `breeze` (default) or `gusty` (`WIND` = target wind, gust strength: 0.3 / 0, 2.4 / 0.35, 6 / 0.9). The wind eases toward the target; flames lean with it and sparks and smoke drift with it.
- Rendering is two passes, like the ASCII koi pond. Pass 1 draws into a render target with 2 texels per cell across and 3.5 down: the ground shader (uniforms `uSize`, `uFire` = fire x, y and light, `uTint`, `uSky` = pole and angle), then six point layers: 0 stars and shooting stars (round), 1 tent, stones, logs and bench, 2 smoke (additive glow), 3 the two framing pines, 4 embers, flames and sparks, 5 additive glow. Layer 3 never moves and is uploaded once per layout (`emitStatic`); the others every frame (`emitDynamic`). Every layer must fit its `LAYER_MAX` buffer; `sim-check` checks this. The shader uses a GLSL port of `hash2`, `vnoise`, `clearingEdge`, `pineHit`, `treeAt` and `skyBand` with unsigned 32-bit maths. Pass 2 is the ASCII shader: glyph index `floor(clamp(pow(lum, 0.75) * 1.1, 0.0, 0.999) * uCount)` over ` .,:-~=+*vxo%#&W@`.
- The shaders are GLSL ES 3.00 (three.js r170 prepends `#version 300 es` to a `ShaderMaterial`). Do not name a variable `half` or another reserved word.
- Colour management is off before the first `THREE.Color`, and the output is linear, so shader colours are screen colours.
- Keys: `W` calm / breeze / gusty, `L` add a log, `T` shooting star, `H` cell size, `S` screenshot, `V` record, `Space` pause, `R` restart. Keys and the panel (Wind, Fire and sky, Cell size, Capture) change the same state and `syncPanel` copies it back. A focused panel button or slider keeps Space, Enter and the arrows for itself.
- URL option `wind` (`calm`, `breeze`, `gusty`) picks the starting wind.
- The hamburger button opens and closes the settings with correct `aria-expanded`. Keep `[hidden] { display: none !important; }`, because `.panel` and `.nogl` set `display: grid`.
- `prefers-reduced-motion` starts paused. Clicks, keys and the panel still work.
- When WebGL is unavailable, the page shows the `#nogl` message instead of a blank screen.
- Keep the `window.__campfire` test hook (`state`, `sim`, `setWind`, `poke`, `addLog`, `shootingStar`, `grid`, `drawAt`). `drawAt(t)` restarts the night, runs it to t seconds in 1/30 s steps, pauses and draws that frame, because background tabs throttle `requestAnimationFrame`.
- The visit counter posts at most once per browser per day to `/api/visits` (site name `campfire`, localStorage key `campfire-visit-day`) and stays hidden when it cannot be reached or while recording.
- Change the look only when the project owner asks, one part at a time.

## Verification

Syntax-check the module script before committing:

```sh
awk '/<script type="module">/{f=1;next}/<\/script>/{f=0}f' index.html > /tmp/asciicampfire-check.mjs && node --check /tmp/asciicampfire-check.mjs
```

The Node checks live in `checks/`. Run everything below from `checks/`. First fetch the vendor file into `checks/vendor/` (ignored by Git):

```sh
curl --create-dirs -fsSLo vendor/three.module.js https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js
```

Then run each check and its control:

```sh
node sim-check.mjs      # exit 0: determinism, burning down to embers, adding logs, sparks, shooting stars, wind, turning stars, drawing fits LAYER_MAX, status
node control-sim.mjs    # exit 1: same check with a log that adds no fuel, so the fire keeps burning down
node api-check.mjs      # exit 0: import map pins three@0.170.0, vendor is r170, every THREE.* name the page uses exists in r170
node control-api.mjs    # exit 1: same check with a removed API (THREE.sRGBEncoding) added to the page
```

A shader or WebGL error does not show up in these checks. It only appears in the browser console, so serve the folder (`python3 -m http.server -b 127.0.0.1`) and ask the owner to confirm the render. The bind address is not optional: without it `http.server` listens on every interface and serves the whole folder. Do not use browser automation, screenshots, recordings or traces unless the project owner explicitly authorizes that exact action in the current request.

## Repository safety

- Use `SUDARSHANCHAUDHARI <sunny.sudarshan@gmail.com>` for Git operations.
- Stage files explicitly; do not use `git add .`.
- Never commit `.env*`, credentials, private keys, host-local state, or generated caches.
- This repository is **public**: the project owner approved public visibility on 2026-12-05. Everything committed here is world-readable, so never add anything that should not be.
- Do not add GitHub Actions workflows.
