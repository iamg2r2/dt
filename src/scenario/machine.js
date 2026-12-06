// Animation state machine: one clock, one current stage. Every frame is rebuilt by
// replaying completed stages at their end and the current stage at time t.
import { initialState, resetTransient } from './state.js';
import traditional from './traditional.js';
import connected from './connected.js';

export const WORLDS = [traditional, connected];
const HOLD = 2.6; // seconds a finished stage rests on screen before auto-advancing

export function makeMachine(onChange) {
  const m = {
    world: 0, stage: 0, t: 0, held: 0, playing: false, auto: true, speed: 1, finished: false,
    get stages() { return WORLDS[m.world]; },
    get current() { return WORLDS[m.world][m.stage]; },
    go(stage, t = 0) {
      m.stage = Math.max(0, Math.min(m.stages.length - 1, stage));
      m.t = Math.max(0, Math.min(m.current.duration, t)); m.held = 0; m.finished = false; onChange();
    },
    setWorld(w) { m.world = w; m.go(0); },
    next() { if (m.stage < m.stages.length - 1) { m.go(m.stage + 1); m.playing = true; } else { m.t = m.current.duration; m.finished = true; m.playing = false; onChange(); } },
    prev() { m.go(m.t > 2.5 || m.finished ? m.stage : m.stage - 1); m.playing = true; },
    restart() { m.go(0); m.playing = true; },
    toggle() {
      if (m.finished) return m.restart();
      if (!m.playing && m.t >= m.current.duration) return m.next();
      m.playing = !m.playing; onChange();
    },
    tick(dt) {
      if (!m.playing) return;
      const d = m.current.duration;
      if (m.t < d) { m.t = Math.min(d, m.t + dt * m.speed); if (m.t >= d) onChange(); return; }
      m.held += dt * m.speed;
      if (m.stage === m.stages.length - 1) { if (m.held > 1.2) { m.finished = true; m.playing = false; onChange(); } }
      else if (!m.auto) { m.playing = false; onChange(); }
      else if (m.held > HOLD) m.next();
    },
    frame() {
      const s = initialState();
      for (let i = 0; i < m.stage; i++) { resetTransient(s); m.stages[i].apply(s, m.stages[i].duration); }
      resetTransient(s); m.current.apply(s, m.t);
      return s;
    }
  };
  return m;
}
