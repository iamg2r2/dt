// The complete description of one frame of the story.
import { MECH_HOME, TOW_HOME, R, sample } from '../core/paths.js';

export function initialState() {
  const c = sample(R.carCruise, 0);
  return {
    car: { x: c.x, y: 0, z: c.z, h: c.h, scale: 1, bonnet: 0, roll: 0, driving: false, shake: 0, xray: 0, warning: false, coolant: 1, tcu: 0, sensors: {}, hot: {}, pulse: false, driverInside: true, selected: null },
    driver: { visible: false, x: -6, z: 6.4, h: 0, act: 'idle', moving: false, dist: 0 },
    mech: { visible: true, x: MECH_HOME[0], z: MECH_HOME[1], h: -0.5, act: 'idle', moving: false, dist: 0 },
    tow: { visible: true, x: TOW_HOME.x, z: TOW_HOME.z, h: 0, scale: 1, tilt: 0, roll: 0, driving: false, beacon: false },
    centre: { screen: { mode: 'idle' }, alert: 0, receive: 0, ready: 0, part: 0 },
    cloud: { on: 0, analyse: 0, progress: 0 },
    chain: [0, 0, 0, 0, 0], flash: -1,
    heat: 0,
    knows: { location: ['Unknown', 0], fault: ['Unknown', 0], readings: ['None', 0], notice: ['None', 0], prep: ['Not known', 0] },
    calls: 0,
    readings: null,
    flows: [], links: [], tags: [], focus: null, step: -1
  };
}
/** Things that only exist during the stage that creates them. */
export function resetTransient(s) {
  s.flows = []; s.links = []; s.tags = []; s.focus = null; s.step = -1; s.flash = -1;
  s.car.driving = false; s.car.shake = 0; s.car.pulse = false; s.tow.driving = false;
  s.driver.moving = false; s.mech.moving = false; s.centre.receive = 0;
}
