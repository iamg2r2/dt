// World 1: the same breakdown handled by phone calls and physical inspection.
import { R, MECH_HOME, MECH_DESK, MECH_CAR, DRIVER_ROADSIDE, DRIVER_WAIT, BAY } from '../core/paths.js';
import { seg, within, easeOut, lerp } from '../core/kit.js';
import { arcCurve } from '../assets/network.js';
import { v, ANCHOR, SPOT, carPoint, over, drive, go, place, towRecovery, unload, intoBay, tag, link, focusOn, know } from './actions.js';

const CAR_FRONT = [SPOT.x, SPOT.z];
const PHONE = () => v(DRIVER_ROADSIDE[0], 2.4, DRIVER_ROADSIDE[1]);
const DEPOT = v(-16.6, 3.2, -4.6);

export default [
  {
    title: 'A normal journey', duration: 8,
    what: 'The driver is on the road. The service centre, towing company and mechanic have no connection with this car.',
    tech: 'None connected. The car has sensors, but their readings stay inside the vehicle.',
    why: 'Everyone will learn about a problem only when somebody tells them.',
    apply(s, t) {
      s.car.driverInside = true;
      drive(s.car, R.carCruise, t, 0, 8, k => k);
      s.car.scale = seg(t, 0, 0.9);
      s.mech.act = 'work'; s.mech.h = Math.PI;
    }
  },
  {
    title: 'The engine overheats', duration: 13,
    what: 'A temperature warning lights up on the dashboard. The driver slows down, stops safely and gets out.',
    tech: 'A dashboard warning lamp. It informs only the person in the seat.',
    why: 'The driver knows something is wrong, but not what or how serious.',
    apply(s, t) {
      s.car.scale = 1; s.mech.act = 'idle';
      const k = drive(s.car, R.carStop, t, 0, 7.5, easeOut);
      s.car.warning = t > 1.4; s.heat = seg(t, 2, 6); s.car.coolant = 1 - 0.75 * seg(t, 1, 6); s.car.shake = within(t, 2, 7.5) ? 1 - k * 0.6 : 0;
      if (t > 1.6) tag(s, 'warn', carPoint(s, [0.4, 2.5, 0]), '<i class="ico therm"></i><b>Temperature warning</b><small>on the dashboard</small>', { kind: 'warn', dy: -54 });
      if (t >= 8.4) { s.car.driverInside = false; go(s.driver, [[-5.7, 6.4], [-6.6, 6.6], DRIVER_ROADSIDE], t, 8.4, 10, 'react', CAR_FRONT); }
      if (t > 10.2) tag(s, 'react', over(s.driver, 2.9), 'What happened?', { kind: 'bubble', dx: -66 });
      focusOn(s, -7.5, 1.5, 4, t > 6 ? 1.55 : 1.25);
    }
  },
  {
    title: 'Searching for help', duration: 15,
    what: 'The driver searches on a phone, calls a service centre and tries to describe the problem and the location.',
    tech: 'An ordinary voice call. No vehicle data is sent.',
    why: 'The service centre knows only what the driver can explain.',
    apply(s, t) {
      s.heat = 1 - 0.45 * seg(t, 0, 15); s.car.warning = true;
      place(s.driver, DRIVER_ROADSIDE, [-3, 12], t > 4.2 ? 'phone' : 'look');
      if (within(t, 0.5, 4.2)) tag(s, 'search', PHONE(), '<b>Searching</b><small>“car repair near me”</small>', { kind: 'bubble', dy: -48 });
      go(s.mech, [MECH_HOME, [8, -0.4], MECH_DESK], t, 3.2, 6, 'phone', [4, 8]);
      if (t > 4.4) link(s, arcCurve(PHONE(), v(7.5, 2.5, -1.75), 3.2), 0xffb36b, seg(t, 4.4, 6.2));
      if (within(t, 6.2, 10)) tag(s, 'say1', over(s.driver, 2.9), '“My car has stopped. It is steaming!”', { kind: 'bubble', dy: -26, dx: -40 });
      if (within(t, 9, 14)) tag(s, 'say2', v(7.5, 2.9, -1.75), '“Where are you? What is wrong?”', { kind: 'bubble', dy: -46 });
      if (t > 6) { s.centre.screen = { mode: 'call' }; s.calls = 1; know(s, 'location', 'Described by phone', 1); }
      if (t > 10.5) tag(s, 'nodata', carPoint(s, [-0.6, 2.7, 0]), '<i class="ico off"></i><b>No data leaves the car</b>', { kind: 'muted', dy: -40, dx: 30 });
      focusOn(s, -1, 1.5, 1.5, 1.12);
    }
  },
  {
    title: 'The mechanic arrives', duration: 18,
    what: 'The mechanic travels to the car, opens the bonnet and inspects the engine by hand.',
    tech: 'Experience and hand tools. Diagnosis begins only after physical inspection.',
    why: 'Time passes before anyone knows what the fault is, or which part may be needed.',
    apply(s, t) {
      s.heat = 0.55 - 0.3 * seg(t, 0, 16);
      place(s.driver, DRIVER_ROADSIDE, CAR_FRONT, 'idle');
      go(s.mech, [MECH_DESK, [4, 0.9], [0.4, 2.2], [-1.4, 4], MECH_CAR], t, 0.4, 9, 'inspect', CAR_FRONT);
      if (t > 9.2 && t < 9.4) s.mech.act = 'idle';
      s.car.bonnet = seg(t, 9.4, 11);
      if (within(t, 1, 8)) tag(s, 'travel', over(s.mech, 2.9), '<i class="ico clock"></i><b>Travelling to the car</b>', { kind: 'muted', dy: -18 });
      if (within(t, 11, 15)) tag(s, 'check', carPoint(s, [1.3, 2.3, 0]), '<i class="ico search"></i><b>Manual inspection</b><small>diagnosis starts now</small>', { kind: 'label', dy: -78, dx: 34 });
      if (t > 15) { tag(s, 'found', over(s.mech, 2.9), '“Overheating. The coolant is low.”', { kind: 'bubble', dy: -52, dx: 40 }); know(s, 'fault', 'Found by inspection', 2); know(s, 'readings', 'Checked by hand', 1); know(s, 'location', 'Confirmed on site', 2); s.centre.screen = { mode: 'found' }; }
      focusOn(s, t < 8 ? 0 : -4, 1.5, t < 8 ? 1.8 : 4.4, t < 8 ? 1.2 : 1.85);
    }
  },
  {
    title: 'Separate arrangements', duration: 27,
    what: 'Towing, parts, warranty and payment are each arranged separately. The car waits, then is loaded and taken to the workshop.',
    tech: 'Phone calls, paper files and a separate payment counter. None of them share information.',
    why: 'The process works, but people repeat the same details and nobody sees the whole picture.',
    apply(s, t) {
      s.heat = 0.2 * (1 - seg(t, 0, 8)); s.car.warning = true;
      s.car.bonnet = 1 - seg(t, 8, 9.2);
      // mechanic walks back to check the shelf
      go(s.mech, [MECH_CAR, [-1, 3.6], [2, 2.2], [8, 0], [12.6, -2.2], [13.7, -4.5]], t, 1, 9, 'shrug', [13.7, -6]);
      if (t > 14) { s.mech.act = 'phone'; s.mech.h = 0.2; }
      if (t > 20) go(s.mech, [[13.7, -4.5], MECH_HOME], t, 20, 22, 'idle', [9, 3]);
      // driver on the phone, then steps aside and rides with the truck
      place(s.driver, DRIVER_ROADSIDE, [-14, 0], t < 17 ? 'phone' : 'idle');
      if (t > 19) s.driver.visible = false;
      if (within(t, 0.6, 8)) { link(s, arcCurve(PHONE(), DEPOT, 3), 0xffb36b, seg(t, 0.6, 2), { broken: t > 5 }); tag(s, 'tow', DEPOT, '<i class="ico clock"></i><b>1 · Towing</b><small>separate call, truck not free yet</small>', { kind: 'muted', dy: -30, dx: 24 }); }
      if (within(t, 8, 16)) tag(s, 'parts', ANCHOR.parts, '<i class="ico q"></i><b>2 · Parts</b><small>in stock? supplier will call back</small>', { kind: 'muted', dy: -76, dx: 6 });
      if (within(t, 10.5, 18)) { link(s, arcCurve(PHONE(), ANCHOR.warranty, 4.2), 0xc9b4ee, seg(t, 10.5, 12), { broken: true }); tag(s, 'war', ANCHOR.warranty, '<i class="ico doc"></i><b>3 · Warranty</b><small>papers checked later</small>', { kind: 'muted', dy: -112, dx: -56 }); }
      if (within(t, 12.5, 19)) { link(s, arcCurve(PHONE(), ANCHOR.pay, 2.4), 0xf7a8bb, seg(t, 12.5, 14), { broken: true }); tag(s, 'pay', ANCHOR.pay, '<i class="ico pay"></i><b>4 · Payment</b><small>settled separately</small>', { kind: 'muted', dy: 62, dx: 18 }); }
      s.calls = t > 12.5 ? 4 : t > 10.5 ? 3 : t > 8 ? 2 : Math.max(s.calls, t > 0.6 ? 2 : 1);
      if (t > 8 && t <= 10.5) s.calls = 3; if (t > 10.5) s.calls = 4; if (t > 12.5) s.calls = 5;
      towRecovery(s, t, 9.2);
      s.tow.beacon = within(t, 9.2, 26.2);
      if (t < 12) focusOn(s, -4, 2, 0, 1.08);
    }
  },
  {
    title: 'Waiting for the part', duration: 24,
    what: 'The car reaches the workshop. The original part is out of stock and the supplier cannot promise a date, so the car waits. A cheaper substitute is offered.',
    tech: 'Phone calls to suppliers. Stock information is not shared between the supplier, workshop and service desk.',
    why: 'Waiting for a part can take weeks or months, with the car off the road. The substitute may not be as good.',
    apply(s, t) {
      unload(s, t, 0);
      intoBay(s, t, 5, 8);
      s.car.driverInside = false; s.car.warning = true; s.car.coolant = 0.25; s.calls = 6;
      place(s.driver, DRIVER_WAIT, [10, -3], t > 15 ? 'shrug' : 'idle'); s.driver.visible = t > 2.4;
      s.car.bonnet = seg(t, 8.2, 9.2);
      go(s.mech, [MECH_HOME, [14.4, -2.4], [13.95, -2.85]], t, 7, 9, 'inspect', [BAY.x, BAY.z]);
      if (t > 12) go(s.mech, [[13.95, -2.85], [13.7, -4.5]], t, 12, 13.6, 'phone', [13.7, -6]);
      know(s, 'prep', 'Weeks or months', 1);
      if (within(t, 9.6, 14)) tag(s, 'stock', ANCHOR.parts, '<i class="ico q"></i><b>Original part: out of stock</b><small>supplier quotes 3 to 6 weeks, maybe more</small>', { kind: 'warn', dy: -84, dx: -20 });
      if (t > 13.6) { const day = Math.round(lerp(1, 45, seg(t, 14, 21))); tag(s, 'wait', v(11.5, 5.4, -3.6), `<i class="ico clock"></i><b>Day ${day}</b><small>still waiting (illustrative)</small>`, { kind: 'muted', dy: -48, dx: 10 }); }
      if (t > 15) tag(s, 'nocar', over(s.driver, 2.9), '“No car, and no date.”', { kind: 'bubble', dy: -30, dx: -60 });
      if (t > 20.4) tag(s, 'cheap', ANCHOR.parts, '<i class="ico q"></i><b>Cheaper non-original part offered</b><small>quality not verified</small>', { kind: 'muted', dy: -84, dx: -20 });
      focusOn(s, 9, 1.8, -1, 1.35);
    }
  },
  {
    title: 'Repair completed', duration: 18,
    what: 'The mechanic fits the cheaper, non-original part so the car can leave. The driver collects it and drives away.',
    tech: 'Manual job card and paper receipt.',
    why: 'The car runs again, but the part is unverified, the warranty position is unclear, and the history is scattered across calls, notes and receipts.',
    apply(s, t) {
      drive(s.car, R.carIn, t, -2, -1);
      s.car.driverInside = false; s.car.warning = t < 9; s.car.coolant = 0.25 + 0.75 * seg(t, 6.2, 9);
      place(s.driver, DRIVER_WAIT, [10, -3], 'idle');
      s.car.bonnet = 1 - seg(t, 9.4, 10.4);
      go(s.mech, [[13.7, -4.5], [14.4, -2.4], [13.95, -2.85]], t, 0, 2, t < 9.6 ? 'work' : 'idle', [BAY.x, BAY.z]);
      know(s, 'prep', 'Non-original part fitted', 1);
      if (within(t, 2.4, 9.4)) tag(s, 'fix', v(12.8, 3.4, -3), '<i class="ico wrench"></i><b>Repair in progress</b>', { kind: 'label', dy: -44 });
      if (within(t, 3.4, 9.4)) tag(s, 'sub', ANCHOR.parts, '<i class="ico q"></i><b>Non-original part fitted</b><small>quality not verified</small>', { kind: 'muted', dy: -84, dx: -20 });
      if (within(t, 10.2, 13.4)) tag(s, 'done', v(11.6, 3.4, -3), '<i class="ico tick"></i><b>Repair completed</b><small>paper receipt, warranty unclear</small>', { kind: 'good', dy: -44 });
      if (t > 10.4) s.centre.screen = { mode: 'done', note: 'Paper job card filed' };
      go(s.driver, [DRIVER_WAIT, [6, 0.4], [8.4, -1.4], [10.8, -1.55]], t, 10.4, 13);
      if (t >= 13.1) { s.driver.visible = false; s.car.driverInside = true; }
      if (t >= 13.4) drive(s.car, R.carOut, t, 13.4, 17.4);
      if (t < 13.4) focusOn(s, 9, 1.8, -2, 1.5);
    }
  }
];
