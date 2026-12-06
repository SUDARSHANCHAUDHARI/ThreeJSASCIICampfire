// Known-answer check for the campfire simulation in ../index.html. It cuts the block between `// SIM-START` and
// `// SIM-END` out of the page itself, so it tests the code the page runs. Hand-worked answers:
// 1. rng(1) is deterministic and stays in 0..1; two nights built from the same seed are identical after 20 s.
// 2. Burning down: with no new logs the fuel only falls. dF/dt = -(0.003 + 0.004 F) from F = 1 gives
//    F(60) = 1.75 e^-0.24 - 0.75 = 0.627, so the fire is "burning" at 60 s; by 300 s it is "embers", the flames are
//    gone, and the embers still glow (fire light above 0.08).
// 3. A log: a click on the fire adds LOG_FUEL to the fuel, flares, adds a log and throws at least BURST sparks; the
//    flames come back. Logs never pass MAX_LOGS, and once the fuel is near FUEL_MAX a log is refused ("the fire is full").
// 4. Sparks: a burst rises (its mean height climbs more than 4 units in a second), no spark outlives its life and there
//    are never more than MAX_SPARKS.
// 5. Shooting stars: the first is due in 4-9 s. One starts from a click in the open sky at exactly that point; every
//    shooting star is gone within a second, and after an automatic one the next is due in 9-20 s. A click on the
//    ground away from the fire does nothing.
// 6. Wind: gusty wind averages above 4.5 units/s and leans the flames (mean lean above 0.35), sparks drift with it
//    and smoke drifts off to the right; calm brings the wind below 0.5; an unknown mode is ignored.
// 7. Stars: hundreds are drawn, none inside the trees or below the tree line, and the sky turns (they move over a minute).
// 8. Drawing: static and moving points are finite, have a size, and every layer fits the page's LAYER_MAX buffers even
//    with a full, flaring fire in a gusty wind; the status line reads like
//    "campfire · breeze · fire burning 100% · logs 4 · sparks 0 · next shooting star in N s".
// Usage: node sim-check.mjs           (checks the page)
//        control: node control-sim.mjs (same check with a log that adds no fuel; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const page = () => readFileSync(here('../index.html'), 'utf8');
export const pageSim = () => {
  const m = page().match(/\/\/ SIM-START[\s\S]*?\/\/ SIM-END/);
  assert.ok(m, 'SIM-START ... SIM-END block not found in index.html');
  return m[0];
};
const layerMax = () => {
  const m = page().match(/const LAYER_MAX = \[([\d,\s]+)\]/);
  assert.ok(m, 'LAYER_MAX not found in index.html');
  return m[1].split(',').map(Number);
};

const NAMES = ['rng', 'makeSim', 'stepSim', 'poke', 'addLog', 'shootingStar', 'setWind', 'emitStatic', 'emitDynamic', 'statusText',
               'fireName', 'flameLevel', 'treeAt', 'FAR_BASE', 'LOG_FUEL', 'FUEL_MAX', 'MAX_LOGS', 'BURST', 'MAX_SPARKS', 'EMBER_AT'];
const load = (code) => new Function(`${code}\nreturn { ${NAMES.join(', ')} };`)();
const run = (S, sim, seconds, each) => {
  for (let i = 0; i < Math.round(seconds * 30); i++) { S.stepSim(sim, 1 / 30); if (each) each(sim); }
};
const ASPECT = 16 / 9;
const layerCount = (S, sim, layer) => { let n = 0; S.emitDynamic(sim, (x, y, r, g, b, size, l) => { if (l === layer) n++; }); return n; };

export function check(code) {
  const S = load(code);

  // 1. determinism
  const r1 = S.rng(1), r2 = S.rng(1);
  for (let i = 0; i < 1000; i++) { const v = r1(); assert.ok(v >= 0 && v < 1, `rng value ${v} outside 0..1`); assert.equal(v, r2()); }
  const d1 = S.makeSim(ASPECT, 3), d2 = S.makeSim(ASPECT, 3);
  for (const d of [d1, d2]) { S.poke(d, d.L.fire[0], d.L.fire[1] + 3); S.setWind(d, 'gusty'); }
  run(S, d1, 20); run(S, d2, 20);
  const snap = (d) => [d.fuel, d.flare, d.light, d.wind, d.lean, d.logs, d.sparks, d.smoke, d.shooting, d.shootTimer, d.stars.slice(0, 50)];
  assert.deepEqual(snap(d1), snap(d2), 'same seed gave different nights');

  // 2. burning down
  const b = S.makeSim(ASPECT, 1);
  let prev = b.fuel;
  run(S, b, 60, (s) => { assert.ok(s.fuel <= prev, 'the fuel went up with no new log'); prev = s.fuel; });
  assert.ok(Math.abs(b.fuel - 0.627) < 0.01, `fuel after 60 s is ${b.fuel.toFixed(3)}, expected about 0.627`);
  assert.equal(S.fireName(b), 'burning');
  const flamesBurning = layerCount(S, b, 4);
  run(S, b, 240);
  assert.equal(S.fireName(b), 'embers');
  assert.ok(b.fuel < S.EMBER_AT, `fuel still ${b.fuel.toFixed(3)} at 300 s`);
  assert.ok(b.light > 0.08 && b.light < 0.35, `embers light ${b.light.toFixed(3)} (expected a dim glow)`);
  const flamesEmbers = layerCount(S, b, 4);
  assert.ok(flamesBurning > 500 && flamesEmbers < 250, `fire points: ${flamesBurning} burning, ${flamesEmbers} as embers`);

  // 3. a log on the embers
  const [fx, fy] = b.L.fire, fuel0 = b.fuel, sparks0 = b.sparks.length, logs0 = b.logs.length;
  assert.equal(S.poke(b, fx, fy + 3), 'log added');
  assert.ok(Math.abs(b.fuel - fuel0 - S.LOG_FUEL) < 1e-12, `a log added ${b.fuel - fuel0} fuel`);
  assert.equal(b.flare, 1);
  assert.equal(b.logs.length, Math.min(S.MAX_LOGS, logs0 + 1));
  assert.ok(b.sparks.length >= Math.min(S.MAX_SPARKS, sparks0 + S.BURST), `only ${b.sparks.length - sparks0} new sparks`);
  run(S, b, 1);
  assert.ok(layerCount(S, b, 4) > 500, 'the flames did not come back after a log');
  let full = '';
  for (let i = 0; i < 10 && full !== 'the fire is full'; i++) full = S.addLog(b);
  assert.equal(full, 'the fire is full');
  assert.ok(b.fuel <= S.FUEL_MAX && b.logs.length <= S.MAX_LOGS, `fuel ${b.fuel}, ${b.logs.length} logs`);

  // 4. sparks
  const sp = S.makeSim(ASPECT, 1);
  sp.sparks = []; sp.sparkAcc = -1e9;                              // only the burst
  S.addLog(sp);
  const mean = (s) => s.sparks.reduce((a, p) => a + p.y, 0) / s.sparks.length;
  const y0 = mean(sp);
  run(S, sp, 1, (s) => { for (const p of s.sparks) assert.ok(p.age < p.life, 'a spark outlived its life'); });
  assert.ok(mean(sp) - y0 > 4, `the burst rose only ${(mean(sp) - y0).toFixed(2)} units in a second`);
  run(S, sp, 6);
  assert.equal(sp.sparks.length, 0, 'burst sparks did not burn out');
  const many = S.makeSim(ASPECT, 1);
  for (let i = 0; i < 12; i++) { many.fuel = 0; S.addLog(many); }
  assert.ok(many.sparks.length <= S.MAX_SPARKS, `${many.sparks.length} sparks`);

  // 5. shooting stars
  const st = S.makeSim(ASPECT, 1);
  assert.ok(st.shootTimer >= 4 && st.shootTimer <= 9, `first shooting star due in ${st.shootTimer} s`);
  let firstAt = -1;
  run(S, st, 10, (s) => { if (firstAt < 0 && s.shots > 0) firstAt = s.t; });
  assert.ok(firstAt > 3.9 && firstAt < 9.1, `first shooting star at ${firstAt} s`);
  const gap = st.shootTimer + (st.t - firstAt);
  assert.ok(gap >= 9 - 1e-9 && gap <= 20 + 1e-9, `the next shooting star was due ${gap.toFixed(2)} s after the first`);
  run(S, st, 1.2);
  assert.equal(st.shooting.length, 0, 'a shooting star lasted more than a second');
  const sky = [st.L.fire[0], 55];
  assert.equal(S.treeAt(sky[0], sky[1]), 0, 'test point is not open sky');
  assert.equal(S.poke(st, sky[0], sky[1]), 'a shooting star');
  assert.deepEqual([st.shooting[0].x, st.shooting[0].y], sky, 'the shooting star did not start at the click');
  assert.equal(S.shootingStar(st), 'a shooting star');
  assert.equal(st.shooting.length, 2);
  assert.equal(S.poke(st, 4, 3), 'click the fire to add a log');

  // 6. wind
  const w = S.makeSim(ASPECT, 1);
  S.setWind(w, 'gusty');
  run(S, w, 10);
  let wsum = 0, lsum = 0, n = 0;
  run(S, w, 20, (s) => { wsum += s.wind; lsum += s.lean; n++; });
  assert.ok(wsum / n > 4.5, `gusty wind averaged ${(wsum / n).toFixed(2)}`);
  assert.ok(lsum / n > 0.35, `gusty lean averaged ${(lsum / n).toFixed(2)}`);
  const vx = w.sparks.reduce((a, p) => a + p.vx, 0) / w.sparks.length;
  assert.ok(vx > 2, `sparks drift at ${vx.toFixed(2)} in a gusty wind`);
  const sx = w.smoke.reduce((a, p) => a + p.x - w.L.fire[0], 0) / w.smoke.length;
  assert.ok(sx > 3, `smoke sits ${sx.toFixed(2)} units from the fire in a gusty wind`);
  S.setWind(w, 'calm');
  run(S, w, 20);
  assert.ok(w.wind < 0.5, `calm wind still ${w.wind.toFixed(2)}`);
  S.setWind(w, 'hurricane');
  assert.equal(w.mode, 'calm', 'an unknown wind was accepted');

  // 7. stars
  const sk = S.makeSim(ASPECT, 1);
  const starsAt = (s) => { const out = []; S.emitDynamic(s, (x, y, r, g, bl, size, l) => { if (l === 0) out.push([x, y]); }); return out; };
  const a0 = starsAt(sk);
  assert.ok(a0.length > 200, `only ${a0.length} stars drawn`);
  for (const [x, y] of a0) assert.ok(y > S.FAR_BASE && S.treeAt(x, y) === 0, `a star at ${x.toFixed(1)}, ${y.toFixed(1)} is behind the trees`);
  sk.shootTimer = 1e9;
  run(S, sk, 60);
  const a1 = starsAt(sk);
  const moved = a0.length !== a1.length || a0.some((p, i) => Math.hypot(p[0] - a1[i][0], p[1] - a1[i][1]) > 1e-6);
  assert.ok(moved, 'the sky did not turn');

  // 8. drawing and status
  const max = layerMax();
  const s8 = S.makeSim(ASPECT, 1, 'gusty');
  run(S, s8, 5);
  for (let i = 0; i < 6; i++) S.addLog(s8);
  S.shootingStar(s8);
  run(S, s8, 0.3);
  const stat = [0, 0, 0, 0, 0, 0], dyn = [0, 0, 0, 0, 0, 0];
  const ok = (x, y, r, g, bl, size) => assert.ok(size > 0 && Number.isFinite(x + y + r + g + bl + size), 'a point is not finite');
  S.emitStatic(s8, (x, y, r, g, bl, size, layer) => { stat[layer]++; ok(x, y, r, g, bl, size); });
  S.emitDynamic(s8, (x, y, r, g, bl, size, layer) => { dyn[layer]++; ok(x, y, r, g, bl, size); });
  assert.ok(stat[3] > 3000, `the framing pines drew too little: ${stat}`);
  assert.ok(dyn[0] > 200 && dyn[1] > 2000 && dyn[4] > 800, `moving layers drew too little: ${dyn}`);
  for (let i = 0; i < 6; i++) {
    assert.ok(stat[i] + dyn[i] <= max[i], `layer ${i} needs ${stat[i] + dyn[i]} points but LAYER_MAX holds ${max[i]}`);
  }
  const wide = S.makeSim(3.2, 1, 'gusty');                         // a very wide window: more stars and longer pines
  for (let i = 0; i < 6; i++) S.addLog(wide);
  run(S, wide, 0.3);
  const ws = [0, 0, 0, 0, 0, 0];
  S.emitStatic(wide, (x, y, r, g, bl, size, layer) => { ws[layer]++; });
  S.emitDynamic(wide, (x, y, r, g, bl, size, layer) => { ws[layer]++; });
  for (let i = 0; i < 6; i++) assert.ok(ws[i] <= max[i], `wide view: layer ${i} needs ${ws[i]} points but LAYER_MAX holds ${max[i]}`);
  const s9 = S.makeSim(ASPECT, 1);
  assert.match(S.statusText(s9), /^campfire · breeze · fire burning 100% · logs 4 · sparks 0 · next shooting star in \d+ s$/);
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  check(pageSim());
  console.log('sim-check passed: determinism, burning down to embers, adding logs, sparks, shooting stars, wind, turning stars, drawing and status');
}
