// Control for sim-check.mjs: the same check on the page with a log that adds no fuel, so a click on the fire flares and
// throws sparks but the fire keeps burning down. It must fail.
import { check, pageSim } from './sim-check.mjs';

const broken = pageSim().replace('sim.fuel = Math.min(FUEL_MAX, sim.fuel + LOG_FUEL);', 'sim.fuel = Math.min(FUEL_MAX, sim.fuel);');
if (broken === pageSim()) throw new Error('control could not find the log to break');
check(broken);
console.log('control passed: sim-check cannot tell a log that adds no fuel');
