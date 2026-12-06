// World 2: identical diorama, but the car, platform and service centre exchange information.
import { R, sample, MECH_HOME, MECH_DESK, DRIVER_ROADSIDE, DRIVER_WAIT, BAY } from '../core/paths.js';
import { seg, within, easeOut, lerp } from '../core/kit.js';
import { arcCurve } from '../assets/network.js';
import { SENSORS, TCU_POS, ANTENNA_POS } from '../assets/car.js';
import { chainPos, BLOCKS } from '../assets/sky.js';
import { v, ANCHOR, SPOT, AI_CORE, cloudAt, carPoint, over, drive, go, place, towRecovery, unload, intoBay, tag, link, flow, focusOn, know } from './actions.js';

export const STEPS = ['Engine temperature rises', 'Sensor detects an abnormal reading', 'Sensor changes colour and pulses', 'A data packet is created', 'Packet travels to the telematics unit', 'Telematics unit packages all readings', 'Data travels wirelessly', 'Cloud node receives it', 'Service centre gets the alert'];
const CAR_AT = [SPOT.x, SPOT.z];
// one continuous route for the car: the cruise road, then the stretch where it stops
const LA = R.carCruise.getLength(), LB = R.carStop.getLength(), TOTAL = LA + LB, D1 = 4.2, D2 = 11.2;
const along = d => d <= LA ? sample(R.carCruise, d / LA) : sample(R.carStop, (d - LA) / LB);
function setCar(c, d, driving) { const p = along(d); c.x = p.x; c.z = p.z; c.h = p.h; c.roll = d; c.driving = driving; }
const PHONE = () => v(DRIVER_ROADSIDE[0], 2.4, DRIVER_ROADSIDE[1]);
const sensorAt = (s, id) => carPoint(s, SENSORS[id].pos);
const allOn = s => { for (const id in SENSORS) s.car.sensors[id] = 1; s.car.xray = 1; };
const uplink = s => arcCurve(carPoint(s, ANTENNA_POS), cloudAt(-1.2, -0.7, 0.9), 1.6);
const downlink = () => arcCurve(cloudAt(1.5, -0.4, 0.9), ANCHOR.antenna, 1.7);
const wire = () => arcCurve(ANCHOR.antenna.clone().add(v(0, -0.35, 0.5)), ANCHOR.screenTop, 0.9);
const alertScreen = (o = {}) => ({ mode: 'alert', chart: 1, map: 1, rows: 3, ...o });
const sensorLabels = (s, t, times) => {
  const off = { temp: [-96, -118], coolant: [92, -96], battery: [132, 6], tyre: [76, 88] };
  Object.keys(SENSORS).forEach((id, i) => { if (t > times[i]) tag(s, 'sl-' + id, sensorAt(s, id), SENSORS[id].name + ' sensor', { kind: 'sensor', color: SENSORS[id].color, dx: off[id][0], dy: off[id][1], sensor: id }); });
};

export default [
  {
    title: 'A connected vehicle', duration: 14,
    what: 'The same car on the same road. Its sensors and a telematics control unit are shown through the body.',
    tech: 'IoT: small sensors on the engine, coolant tank, battery and wheel, linked to a telematics unit with a mobile connection.',
    why: 'The car can describe its own condition instead of waiting for someone to notice.',
    apply(s, t) {
      s.cloud.on = 0.35; s.car.driverInside = true; s.mech.act = 'work'; s.mech.h = Math.PI;
      setCar(s.car, D1 * t / 14, t < 14);
      s.car.scale = seg(t, 0, 0.9);
      s.car.xray = seg(t, 2, 3.6); s.car.pulse = true;
      const times = [3.8, 5.2, 6.6, 8];
      Object.keys(SENSORS).forEach((id, i) => s.car.sensors[id] = seg(t, times[i], times[i] + 0.6));
      sensorLabels(s, t, times);
      s.car.tcu = seg(t, 9.6, 10.4);
      if (t > 9.8) tag(s, 'tcu', carPoint(s, TCU_POS), 'Telematics control unit', { kind: 'sensor', color: 0x1fb8a8, dx: -128, dy: -34 });
      if (t > 2) focusOn(s, s.car.x + 0.3, 1.2, s.car.z, 2.5);
    }
  },
  {
    title: 'Trouble is predicted early', duration: 26,
    what: 'Nothing has failed yet. Small changes in the readings go to the cloud, where the AI spots a worrying pattern. The platform lines up the part, bay, mechanic, warranty check and tow truck.',
    tech: 'IoT data streaming, AI pattern detection (predictive maintenance) and a connected service platform.',
    why: 'Everything is ready before the breakdown. Nobody searches for help or waits for a part.',
    apply(s, t) {
      allOn(s); s.cloud.on = 0.35 + 0.65 * seg(t, 3, 4); s.car.scale = 1; s.car.pulse = true; s.car.tcu = 1;
      setCar(s.car, lerp(D1, D2, t / 26), true);
      s.car.hot.temp = 0.5 * seg(t, 5, 24); s.car.hot.coolant = 0.4 * seg(t, 9, 24);
      s.car.coolant = lerp(1, 0.85, seg(t, 6, 24));
      s.readings = { temp: Math.round(lerp(88, 99, seg(t, 0, 24))), coolant: t > 9 ? 'Slowly falling' : 'Normal', battery: '12.4 V', location: 'Available', hot: false };
      const up = uplink(s);
      link(s, up, 0x2f7de0, seg(t, 2, 3.5), { fade: 0.8 });
      flow(s, up, 0x1fb8a8, 3, { every: 2.4, until: 24, travel: 3.6, size: 0.2, bundle: true });
      if (within(t, 3.5, 9)) tag(s, 'routine', carPoint(s, [-1, 3.4, 0]), '<b>Routine data</b><small>sent while the car still runs</small>', { kind: 'label', dx: -120, dy: -44 });
      s.cloud.analyse = seg(t, 5, 6) - seg(t, 14.5, 15.5); s.cloud.progress = seg(t, 6, 13);
      if (within(t, 6, 13.2)) tag(s, 'an', cloudAt(0, 1.8, 0), `<i class="ico search"></i><b>AI comparing the trend… ${Math.round(s.cloud.progress * 100)}%</b>`, { kind: 'label', dy: -18 });
      if (t >= 13.2) {
        const li = (a, x) => `<li class="${t > a ? 'on' : ''}">${x}</li>`;
        tag(s, 'res', cloudAt(2.5, 0.2, 1), `<span class="eyebrow">AI early warning · probable, not certain</span><b>Cooling fault likely soon</b><ul>${li(14, 'Reserve the part')}${li(15, 'Hold a workshop bay')}${li(16, 'Put a tow truck on standby')}</ul>`, { kind: 'result', dx: 170, dy: 40 });
        know(s, 'fault', 'Risk flagged early', 2);
      }
      const jobs = [
        ['tow', v(-13.6, 2.9, -1.2), 0xff8a1f, 'Tow truck on standby', -20, -40],
        ['bay', v(11.5, 5.0, -5.8), 0xf76d5e, 'Bay 1 held', 20, -62],
        ['mech', v(13.9, 2.8, -0.9), 0x4d8fe8, 'Mechanic assigned', 112, 26],
        ['part', ANCHOR.parts, 0xffb800, 'Genuine part reserved', 122, -26],
        ['war', ANCHOR.warranty, 0x9b5de5, 'Warranty pre-checked', -150, 34]
      ];
      let done = 0;
      jobs.forEach(([id, to, col, text, dx, dy], i) => {
        const a = 15 + i, c = arcCurve(cloudAt((i - 2) * 0.4, -0.7, 1.1), to, 1.2 + (i % 3) * 0.7);
        if (within(t, a, 24.5)) link(s, c, col, seg(t, a, a + 1), { fade: 1 - seg(t, 23, 24.5), width: 0.1 });
        flow(s, c, col, a + 0.4, { travel: 2.5, size: 0.34 });
        if (t > a + 2.9) done++;
        if (within(t, a + 2.9, 25.8)) tag(s, 'job-' + id, to, `<i class="ico tick"></i><b>${text}</b>`, { kind: 'chip', color: col, dx, dy });
      });
      s.centre.screen = { mode: 'ready', ticks: done }; s.centre.part = t > 18.4 ? 1 : 0; s.centre.ready = seg(t, 16, 22);
      if (t > 18.4) know(s, 'prep', 'Reserved before failure', 2);
      if (t > 20) know(s, 'notice', 'Early warning sent', 2);
      if (within(t, 20, 25.8)) tag(s, 'adv', carPoint(s, [0.2, 2.9, 0]), '<b>Early warning</b><small>Cooling problem likely. Stop at the next safe place.</small>', { kind: 'phone', dx: -118, dy: -40 });
      if (within(t, 22, 25.8)) tag(s, 'nofail', carPoint(s, [-0.6, 2.7, 0]), '<i class="ico tick"></i><b>The car has not failed yet</b>', { kind: 'good', dx: -20, dy: 62 });
      if (t < 4) focusOn(s, s.car.x, 1.4, s.car.z, 2.3);
      else if (t < 15) focusOn(s, -5, 4.2, 0, 1.3);
      else focusOn(s, -1, 3, -1.5, 1.08);
    }
  },
  {
    title: 'Sensor data leaves the car', duration: 36,
    what: 'The failure now begins. Follow one abnormal temperature reading from the engine to the service centre.',
    tech: 'IoT sensing, a telematics unit, mobile data and a cloud platform.',
    why: 'The service centre learns about the fault while the car is still at the roadside.',
    apply(s, t) {
      s.mech.act = 'idle'; s.mech.h = -0.5; s.car.scale = 1; allOn(s); s.cloud.on = 0.35;
      setCar(s.car, lerp(D2, TOTAL, seg(t, 0, 9, easeOut)), t < 9);
      const temp = Math.round(lerp(99, 118, seg(t, 0.8, 8.5)));
      s.readings = { temp, coolant: t > 5 ? 'Low' : 'Slowly falling', battery: '12.4 V', location: t > 14 ? 'Available' : 'Reading…', hot: t > 3.6 };
      s.car.coolant = lerp(0.85, 0.25, seg(t, 2, 7));
      s.heat = seg(t, 3.2, 8); s.car.warning = t > 3.6; s.car.shake = within(t, 3, 9) ? 0.5 : 0;
      s.car.hot.temp = lerp(0.5, 1, seg(t, 3.8, 5)); s.car.hot.coolant = lerp(0.4, 1, seg(t, 6, 7));
      if (t >= 9.4) { s.car.driverInside = false; go(s.driver, [[-5.7, 6.4], [-6.6, 6.6], DRIVER_ROADSIDE], t, 9.4, 11, 'look', CAR_AT); }

      const T = sensorAt(s, 'temp'), U = carPoint(s, TCU_POS), born = T.clone().add(v(0, 0.75, 0));
      if (within(t, 9, 11)) flow(s, arcCurve(T, born, 0), 0xff5a47, 9, { travel: 2, size: 0.25, tail: 0.3 });
      if (t >= 11) link(s, arcCurve(born, U, 0.9), 0xff5a47, seg(t, 11, 11.6), { fade: 1 - seg(t, 18, 19), width: 0.06 });
      flow(s, arcCurve(born, U, 0.9), 0xff5a47, 11, { travel: 3.2, size: 0.25 });
      ['coolant', 'battery', 'tyre'].forEach((id, i) => {
        const c = arcCurve(sensorAt(s, id), U, 1.0 + i * 0.35), a = 14.4 + i * 0.7;
        if (t > a) link(s, c, SENSORS[id].color, seg(t, a, a + 0.5), { fade: 1 - seg(t, 19, 20), width: 0.055 });
        flow(s, c, SENSORS[id].color, a, { travel: 2.1, size: 0.19 });
      });
      s.car.tcu = t > 13.8 ? 1 : 0.15;
      if (within(t, 17.4, 19.4)) flow(s, arcCurve(U, carPoint(s, [-1.0, 3.35, 0]), 0), 0x1fb8a8, 17.4, { travel: 2, size: 0.4, bundle: true, tail: 0.3 });
      const up = arcCurve(carPoint(s, [-1.0, 3.35, 0]), cloudAt(-1.2, -0.7, 0.9), 1.6);
      if (t > 18.6) link(s, up, 0x2f7de0, seg(t, 18.6, 20));
      flow(s, up, 0x1fb8a8, 19.4, { travel: 6, size: 0.55, bundle: true });
      flow(s, up, 0x2f9bff, 22, { every: 1.3, until: 34, travel: 4, size: 0.2 });
      s.cloud.on = 0.35 + 0.65 * seg(t, 25.2, 25.8);
      const down = downlink();
      if (t > 25.8) link(s, down, 0x2f7de0, seg(t, 25.8, 27));
      flow(s, down, 0x1fb8a8, 26.6, { travel: 4.4, size: 0.52, bundle: true });
      if (t > 30.8) link(s, wire(), 0x1fb8a8, seg(t, 30.8, 31.4), { width: 0.07 });
      flow(s, wire(), 0xff5a47, 31, { every: 1.1, until: 35, travel: 1.2, size: 0.24 });
      s.centre.receive = seg(t, 30.7, 31.2); s.centre.alert = t > 31.2 ? 1 : 0;
      if (t > 32.2) { s.centre.screen = alertScreen({ chart: seg(t, 32.2, 35), map: seg(t, 33, 34), rows: 0 }); know(s, 'location', 'Live location', 2); know(s, 'readings', 'Live sensor readings', 2); know(s, 'notice', 'Yes, before arrival', 2); }

      s.step = t < 3.8 ? 0 : t < 5 ? 1 : t < 9 ? 2 : t < 11 ? 3 : t < 14.2 ? 4 : t < 19.4 ? 5 : t < 25.4 ? 6 : t < 30.8 ? 7 : 8;

      if (within(t, 4, 11)) tag(s, 'hot', T, `<b>${temp}°C</b><small>temperature sensor</small>`, { kind: 'warn', dx: -108, dy: -88 });
      if (within(t, 9.2, 11.4)) tag(s, 'pkt', born, 'Data packet', { kind: 'sensor', color: 0xff5a47, dx: 108, dy: -50 });
      if (within(t, 13.8, 19)) tag(s, 'tcu', U, '<b>Telematics unit</b><small>collecting 4 readings</small>', { kind: 'label', dx: -150, dy: -50 });
      if (within(t, 19.8, 25)) tag(s, 'wl', up.getPoint(0.5), 'Wireless mobile network', { kind: 'label', dx: -150, dy: 0 });
      if (within(t, 25.4, 36)) tag(s, 'cl', cloudAt(0, 1.7, 0), 'Network / cloud node', { kind: 'label', dy: -18 });
      if (t > 31.4) tag(s, 'sc', ANCHOR.antenna.clone().add(v(0, 0.9, 0)), '<i class="ico bell"></i><b>Vehicle alert received</b>', { kind: 'warn', dx: 100, dy: -16 });

      if (t < 18) focusOn(s, SPOT.x + 0.2 - 3.0 * (1 - seg(t, 0, 9, easeOut)), 1.5, 5, 2.55);
      else if (t < 25.4) focusOn(s, -4, 4.6, 0, 1.38);
      else if (t < 31.4) focusOn(s, 0, 5, -2.5, 1.38);
      else focusOn(s, 2.5, 3.6, -3, 1.45);
    }
  },
  {
    title: 'AI estimates the fault', duration: 19,
    what: 'Readings stream into the AI node. It compares the pattern and reports a likely fault with recommended actions.',
    tech: 'Artificial Intelligence running on the cloud platform.',
    why: 'It gives an early, probable diagnosis from the available data. A mechanic still confirms it.',
    apply(s, t) {
      allOn(s); s.heat = 0.85; s.car.tcu = 1; s.car.hot.temp = 1; s.car.hot.coolant = 1; s.cloud.on = 1; s.centre.alert = 1;
      s.readings = { temp: 118, coolant: 'Low', battery: '12.4 V', location: 'Available', hot: true };
      s.centre.screen = alertScreen({ rows: 0 });
      place(s.driver, DRIVER_ROADSIDE, CAR_AT, 'look');
      const up = uplink(s);
      link(s, up, 0x2f7de0, 1); link(s, downlink(), 0x2f7de0, 1);
      Object.values(SENSORS).forEach((d, i) => flow(s, arcCurve(carPoint(s, ANTENNA_POS), AI_CORE(), 1.2 + i * 0.5), d.color, 0.2 + i * 0.35, { every: 1.5, until: 8.5, travel: 3, size: 0.22 }));
      s.cloud.analyse = seg(t, 1.5, 2.5) - seg(t, 17.5, 19); s.cloud.progress = seg(t, 2.5, 10.5);
      if (within(t, 2.5, 10.8)) tag(s, 'an', cloudAt(0, 1.8, 0), `<i class="ico search"></i><b>AI analysing… ${Math.round(s.cloud.progress * 100)}%</b>`, { kind: 'label', dy: -18 });
      if (t >= 10.8) {
        const li = (a, x) => `<li class="${t > a ? 'on' : ''}">${x}</li>`;
        tag(s, 'res', cloudAt(2.5, 0.2, 1), `<span class="eyebrow">AI result · probable, not certain</span><b>Likely fault: Engine overheating</b><ul>${li(11.8, 'Stop vehicle safely')}${li(12.8, 'Arrange roadside assistance')}${li(13.8, 'Notify nearest suitable service centre')}</ul>`, { kind: 'result', dx: 170, dy: 40 });
        know(s, 'fault', 'Probable: overheating', 2);
        s.centre.screen = alertScreen({ rows: 1 });
      }
      const toPhone = arcCurve(cloudAt(-1.4, -0.8, 1), PHONE(), 0.8);
      if (t > 14) { link(s, toPhone, 0x42c77a, seg(t, 14, 15)); flow(s, toPhone, 0x42c77a, 14.4, { travel: 2.2, size: 0.34 }); }
      flow(s, downlink(), 0xffb800, 13.8, { every: 1.4, until: 17, travel: 2.6, size: 0.24 });
      if (t > 16.4) tag(s, 'adv', over(s.driver, 2.9), '<b>Please stay stopped.</b><small>Help is being arranged.</small>', { kind: 'phone', dx: -110, dy: -24 });
      focusOn(s, -2.4, 4.8, -1.5, 1.35);
    }
  },
  {
    title: 'The service centre is alerted', duration: 20,
    what: 'The workstation lights up. The mechanic reads the fault, location and temperature trend. The part and bay were already held, so the team only confirms.',
    tech: 'Connected service platform linking vehicle, cloud and workshop.',
    why: 'The workshop knew before the failure and is ready before the car arrives. Nothing is arranged from scratch.',
    apply(s, t) {
      allOn(s); s.heat = 0.65; s.car.tcu = 1; s.car.hot.temp = 1; s.car.hot.coolant = 1; s.cloud.on = 1;
      s.readings = { temp: 118, coolant: 'Low', battery: '12.4 V', location: 'Available', hot: true };
      place(s.driver, DRIVER_ROADSIDE, CAR_AT, 'look');
      const up = uplink(s), down = downlink();
      link(s, up, 0x2f7de0, 1); link(s, down, 0x2f7de0, 1); link(s, wire(), 0x1fb8a8, 1, { width: 0.07 });
      flow(s, up, 0xff5a47, 0, { every: 1.7, until: 18, travel: 3, size: 0.27 });
      flow(s, down, 0xff5a47, 1.5, { every: 1.7, until: 19, travel: 2.8, size: 0.27 });
      flow(s, wire(), 0xff5a47, 1, { every: 1.2, until: 18.5, travel: 1.2, size: 0.2 });
      s.centre.receive = 1 - seg(t, 9, 10); s.centre.alert = 1;
      s.centre.screen = alertScreen({ chart: seg(t, 1.5, 8), map: seg(t, 5.5, 7), rows: t > 11 ? 3 : t > 9.6 ? 2 : t > 8.4 ? 1 : 0 });
      go(s.mech, [MECH_HOME, [9.2, -0.5], MECH_DESK], t, 0.8, 4.4, 'look', [4.6, -2.9]);
      if (t > 8) s.mech.act = 'type';
      if (t > 12.5) go(s.mech, [MECH_DESK, [9.8, -0.9], [13.4, -4.4]], t, 12.5, 16, 'work', [13.7, -6]);
      s.centre.ready = 1; s.centre.part = 1;
      if (within(t, 5.8, 12)) tag(s, 'loc', ANCHOR.screen.clone().add(v(1.9, 0.2, 0.1)), '<i class="ico pin"></i><b>Location and temperature trend</b>', { kind: 'label', dx: -190, dy: -66 });
      if (t > 9) tag(s, 'prep', ANCHOR.bay, '<i class="ico wrench"></i><b>Bay already prepared</b><small>held since the early warning</small>', { kind: 'good', dy: -46 });
      if (t > 15.5) tag(s, 'still', carPoint(s, [0, 2.7, 0]), '<i class="ico pin"></i><b>Car is still at the roadside</b>', { kind: 'warn', dy: -40, dx: -20 });
      if (t < 12.5) focusOn(s, 5.4, 4.2, -3.4, 1.9);
      else if (t < 15) focusOn(s, 9, 2.4, -3, 1.5);
    }
  },
  {
    title: 'Help is coordinated', duration: 29,
    what: 'The early warning had already lined up the part, bay, mechanic and warranty check. Now the tow truck is sent from standby and the driver is kept informed.',
    tech: 'A connected service ecosystem sharing the same information with each partner.',
    why: 'Tasks were prepared in parallel and in advance, not arranged one phone call after another.',
    apply(s, t) {
      allOn(s); s.car.xray = 1 - seg(t, 10, 12); if (t > 11) { for (const id in SENSORS) s.car.sensors[id] = 1 - seg(t, 11, 12); }
      s.heat = 0.55 * (1 - seg(t, 0, 14)); s.car.tcu = t < 12 ? 1 : 0; s.car.hot.temp = 1 - seg(t, 10, 12); s.car.hot.coolant = 1 - seg(t, 10, 12);
      s.cloud.on = 1; s.centre.screen = alertScreen({ row3: 'Tow truck', row3v: t > 25 ? 'Arrived' : t > 3 ? 'Dispatched' : 'Requesting' }); s.centre.ready = 1;
      s.readings = { temp: Math.round(118 - 12 * seg(t, 0, 20)), coolant: 'Low', battery: '12.4 V', location: 'Available', hot: true };
      place(s.driver, DRIVER_ROADSIDE, CAR_AT, 'look');
      go(s.mech, [[13.4, -4.4], [12.2, -1.6], MECH_HOME], t, 6, 9, 'wave', [4, 6]);
      if (t > 11) s.mech.act = 'idle';
      const jobs = [
        ['tow', v(-13.6, 2.9, -1.2), 0xff8a1f, 'Tow truck sent from standby', -20, -40, 'wrench'],
        ['road', over(s.driver, 2.8), 0x42c77a, 'Driver updated', -100, 6, 'bell'],
        ['bay', v(11.5, 5.0, -5.8), 0xf76d5e, 'Bay 1 already held', 20, -62, 'tick'],
        ['mech', v(13.9, 2.8, -0.9), 0x4d8fe8, 'Mechanic already assigned', 112, 26, 'tick'],
        ['part', ANCHOR.parts, 0xffb800, 'Part already reserved', 122, -26, 'tick'],
        ['war', ANCHOR.warranty, 0x9b5de5, 'Warranty already checked', -38, -106, 'doc']
      ];
      jobs.forEach(([id, to, col, text, dx, dy], i) => {
        const a = 0.8 + i * 0.85, c = arcCurve(cloudAt((i - 2.5) * 0.4, -0.7, 1.1), to, 1.2 + (i % 3) * 0.7);
        if (within(t, a, 13)) link(s, c, col, seg(t, a, a + 1), { fade: 1 - seg(t, 11.5, 13), width: 0.1 });
        flow(s, c, col, a + 0.4, { travel: 2.5, size: 0.34 });
        if (within(t, a + 2.9, 12.8)) tag(s, 'job-' + id, to, `<i class="ico tick"></i><b>${text}</b>`, { kind: 'chip', color: col, dx, dy });
      });
      s.centre.part = 1;
      towRecovery(s, t, 7);
      if (t > 18) s.driver.visible = false;
      if (within(t, 12.8, 18)) tag(s, 'upd', over(s.driver, 2.9), '<b>Tow truck on the way</b><small>Bay, mechanic and part are ready</small>', { kind: 'phone', dx: -108, dy: -34 });
      if (within(t, 8, 14.5)) tag(s, 'truck', v(s.tow.x, 3.4, s.tow.z), 'Tow truck → car', { kind: 'label', dy: -22 });
      if (within(t, 19, 24)) tag(s, 'truck', v(s.tow.x, 4.2, s.tow.z), 'Car → workshop', { kind: 'label', dy: -22 });
      if (t >= 24) unload(s, t, 24);
      const down = downlink(); link(s, down, 0x2f7de0, 1, { fade: 0.7 });
      flow(s, down, 0x42c77a, 13, { every: 2.2, until: 27, travel: 2.8, size: 0.2 });
      know(s, 'notice', 'Prepared in advance', 2);
      if (within(t, 14, 24)) focusOn(s, -3.5, 2, 3, 1.3);
    }
  },
  {
    title: 'A trusted service record', duration: 31,
    what: 'The car is repaired while key service events are added, one linked block at a time.',
    tech: 'Blockchain: a permissioned, tamper-evident record shared by authorised parties.',
    why: 'Warranty, parts and repair history can be verified. It does not diagnose faults or store live sensor readings.',
    apply(s, t) {
      s.tow.visible = false; s.cloud.on = 1; allOn(s); s.car.xray = 0; for (const id in SENSORS) s.car.sensors[id] = 0; s.car.hot = {};
      s.readings = null; s.centre.alert = 0; s.centre.ready = 1; s.heat = 0;
      intoBay(s, t, 0, 3.2); s.car.driverInside = false;
      place(s.driver, DRIVER_WAIT, [10, -3], 'idle'); s.driver.visible = true;
      s.car.bonnet = seg(t, 4.2, 5.4) - seg(t, 22.4, 23.6);
      go(s.mech, [MECH_HOME, [14.4, -2.4], [13.95, -2.85]], t, 2.4, 4.2, t < 22.4 ? 'work' : 'idle', [BAY.x, BAY.z]);
      s.car.warning = t < 21; s.car.coolant = 0.25 + 0.75 * seg(t, 15, 20); s.centre.part = t < 13 ? 1 : 0;
      s.centre.screen = t < 23 ? alertScreen({ row3: 'Repair', row3v: t < 17 ? 'Authorising' : 'In progress' }) : { mode: 'done' };
      const from = [carPoint(s, [-0.9, 2.5, 0]), ANCHOR.warranty, ANCHOR.parts, ANCHOR.screen, v(12, 3, -3)];
      const at = [3.4, 7.4, 11.4, 15.4, 24];
      at.forEach((a, i) => {
        const c = arcCurve(from[i], chainPos(i), 1.4);
        if (within(t, a, a + 3.2)) link(s, c, BLOCKS[i].color, seg(t, a, a + 0.8), { fade: 1 - seg(t, a + 2.4, a + 3.2), width: 0.09 });
        flow(s, c, BLOCKS[i].color, a + 0.3, { travel: 1.9, size: 0.34 });
        s.chain[i] = seg(t, a + 1.6, a + 3.4, k => k);
        if (within(t, a + 2, a + 3.9)) s.flash = i;
        if (t > a + 3.2) tag(s, 'blk' + i, chainPos(i), `<b>${i + 1} · ${BLOCKS[i].title}</b><small>${BLOCKS[i].sub}</small>`, { kind: 'block', color: BLOCKS[i].color, dy: i % 2 ? 62 : -62 });
      });
      if (t > 9) know(s, 'fault', 'Confirmed by mechanic', 2);
      if (within(t, 5.6, 9.4)) tag(s, 'confirm', over(s.mech, 2.9), '<i class="ico search"></i><b>Mechanic confirms the fault</b>', { kind: 'bubble', dx: 96, dy: 4 });
      if (within(t, 9.4, 21)) tag(s, 'fix', v(12.8, 3.4, -3), '<i class="ico wrench"></i><b>Repair in progress</b>', { kind: 'label', dy: -48, dx: 30 });
      if (t > 22.8) tag(s, 'ok', v(11.8, 3.4, -3), '<i class="ico tick"></i><b>Repair completed</b>', { kind: 'good', dy: -48, dx: 30 });
      if (t > 28.4) tag(s, 'chain', chainPos(2), 'Permissioned · tamper-evident · linked', { kind: 'good', dy: 128 });
      focusOn(s, -1.5, 4, -1.5, 1.03);
    }
  },
  {
    title: 'Repaired and back on the road', duration: 18,
    what: 'The driver is told the repair is complete, the digital service history is updated, and the car drives away.',
    tech: 'IoT, AI, the service platform and the Blockchain record each play their own part.',
    why: 'Everyone involved had the same, timely view of what was happening.',
    apply(s, t) {
      s.chain = [1, 1, 1, 1, 1]; s.cloud.on = 1; s.centre.screen = { mode: 'done' }; s.car.warning = false; s.car.coolant = 1; s.car.bonnet = 0;
      place(s.driver, DRIVER_WAIT, [3, 9], t < 5.4 ? 'look' : 'wave'); s.mech.h = -0.9; s.mech.act = t > 10 ? 'wave' : 'idle';
      const c = arcCurve(cloudAt(-0.6, -0.8, 1), v(DRIVER_WAIT[0], 2.3, DRIVER_WAIT[1]), 0.6);
      if (t < 8) { link(s, c, 0x42c77a, seg(t, 0.3, 1.3), { fade: 1 - seg(t, 6.5, 8) }); flow(s, c, 0x42c77a, 0.8, { every: 1.3, until: 3.6, travel: 2.2, size: 0.32 }); }
      if (within(t, 3, 7)) tag(s, 'conf', over(s.driver, 2.9), '<b><i class="ico tick"></i> Repair complete</b><small>Service history updated</small>', { kind: 'phone', dy: -40, dx: -70 });
      if (t > 1.5) tag(s, 'hist', chainPos(2), '<i class="ico tick"></i><b>Digital service history updated</b>', { kind: 'good', dy: -70 });
      s.flash = within(t, 1.5, 4) ? 4 : -1;
      go(s.driver, [DRIVER_WAIT, [6, 0.4], [8.4, -1.4], [10.8, -1.55]], t, 7, 9.8);
      if (t >= 9.9) { s.driver.visible = false; s.car.driverInside = true; }
      if (t >= 10.4) drive(s.car, R.carOut, t, 10.4, 15.6);
      s.car.xray = seg(t, 15.4, 16.4) * 0.85; for (const id in SENSORS) s.car.sensors[id] = seg(t, 15.6, 16.6);
      if (t > 15.6) {
        s.car.pulse = true; s.car.tcu = 1;
        tag(s, 'back', carPoint(s, [0, 2.7, 0]), '<i class="ico tick"></i><b>Back on the road, still connected</b>', { kind: 'good', dy: -44, dx: -60 });
        const u = uplink(s); link(s, u, 0x2f7de0, seg(t, 15.8, 16.8), { fade: 0.8 }); flow(s, u, 0x42c77a, 16, { every: 0.8, until: 18, travel: 1.8, size: 0.22 });
      }
      if (within(t, 6.5, 10.4)) focusOn(s, 8, 1.8, -1, 1.45);
      if (t > 15.2) focusOn(s, 9, 2.8, 1, 1.18);
    }
  }
];
