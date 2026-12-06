// Explanation panel, controls and cards. Reads the machine and the current frame.
import { STEPS } from '../scenario/connected.js';
import { SENSORS } from '../assets/car.js';

const $ = id => document.getElementById(id);
const set = (el, html) => { if (el._h !== html) { el.innerHTML = html; el._h = html; } };

export function makePanel(m, ui) {
  const track = $('track');
  let built = -1;
  function buildTrack() {
    track.innerHTML = m.stages.map((s, i) => `<button class="step" data-i="${i}" title="${s.title}" aria-label="Stage ${i + 1}: ${s.title}"><span><i></i></span><em>${i + 1}</em></button>`).join('');
    built = m.world;
  }
  track.addEventListener('click', e => { const b = e.target.closest('.step'); if (b) { ui.dismiss(); m.go(+b.dataset.i); m.playing = true; ui.refresh(); } });

  function stageChanged() {
    if (built !== m.world) buildTrack();
    const s = m.current;
    document.body.dataset.world = m.world + 1;
    for (const w of [0, 1]) $('tab' + w).setAttribute('aria-pressed', m.world === w);
    $('count').textContent = `World ${m.world + 1} · Stage ${m.stage + 1} of ${m.stages.length}`;
    $('title').textContent = s.title; $('what').textContent = s.what; $('tech').textContent = s.tech; $('why').textContent = s.why;
    set($('play'), m.playing ? '<i class="ico pause"></i><span>Pause</span>' : '<i class="ico play"></i><span>Play</span>');
    $('prev').disabled = m.stage === 0 && m.t < 2.5;
    $('next').querySelector('span').textContent = m.stage === m.stages.length - 1 ? 'Finish' : 'Next';
    $('end').hidden = !m.finished;
    $('end1').hidden = m.world !== 0; $('end2').hidden = m.world !== 1;
  }

  function frame(s) {
    [...track.children].forEach((b, i) => {
      b.classList.toggle('on', i === m.stage); b.classList.toggle('done', i < m.stage);
      b.querySelector('i').style.width = (i < m.stage ? 100 : i > m.stage ? 0 : m.t / m.current.duration * 100) + '%';
    });
    const names = { location: 'Where the car is', fault: 'What is wrong', readings: 'Vehicle readings', notice: 'Advance warning', prep: 'Parts and bay' };
    set($('knows'), Object.entries(s.knows).map(([k, [v, l]]) => `<li class="l${l}"><span>${names[k]}</span><b>${v}</b></li>`).join(''));
    set($('calls'), m.world === 0
      ? `<span>Separate calls and arrangements</span><b>${s.calls}</b>`
      : `<span>Calls the driver had to make</span><b>0</b>`);
    $('stepsBox').hidden = s.step < 0;
    if (s.step >= 0) set($('steps'), STEPS.map((x, i) => `<li class="${i < s.step ? 'done' : i === s.step ? 'on' : ''}">${x}</li>`).join(''));
    $('readBox').hidden = !s.readings || !$('inspect').hidden;
    if (s.readings) {
      const r = s.readings;
      set($('readings'), [['Engine temperature', r.temp + '°C', r.hot], ['Coolant level', r.coolant, r.coolant === 'Low'], ['Battery voltage', r.battery], ['Vehicle location', r.location]]
        .map(([a, b, h]) => `<div class="${h ? 'hot' : ''}"><span>${a}</span><b>${b}</b></div>`).join(''));
    }
    $('ledgerNote').hidden = !(m.world === 1 && m.stage >= 6);
  }

  function inspect(id) {
    const box = $('inspect');
    box.hidden = !id;
    if (!id) return;
    const d = SENSORS[id];
    set(box, `<header><i style="background:#${d.color.toString(16).padStart(6, '0')}"></i><b>${d.name} sensor</b><button id="closeInspect" aria-label="Close sensor details">×</button></header><p>${d.info}</p><p class="net">${m.world === 0 ? 'World 1: the reading stays inside the car. Nothing sends it to the service centre.' : 'World 2: the telematics unit can send this reading to the connected service platform.'}</p><div class="chips">${Object.entries(SENSORS).map(([k, v]) => `<button data-s="${k}" aria-pressed="${k === id}">${v.short}</button>`).join('')}</div>`);
    box.querySelector('#closeInspect').onclick = () => ui.select(null);
    box.querySelectorAll('[data-s]').forEach(b => b.onclick = () => ui.select(b.dataset.s));
  }
  // on narrow screens the readings sit under the scene instead of on top of it
  const narrow = matchMedia('(max-width: 900px)');
  const dock = () => narrow.matches ? $('knows').parentElement.before($('readBox')) : $('stage').append($('readBox'));
  narrow.addEventListener('change', dock); dock();
  return { stageChanged, frame, inspect };
}
