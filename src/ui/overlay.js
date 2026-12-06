// Small labels and speech bubbles pinned to points in the 3D world.
export function makeOverlay(host, stage, onSensor) {
  const layer = host.querySelector('#tags'), svg = host.querySelector('#leads');
  const live = new Map();
  function update(tags) {
    const seen = new Set(), { W, H } = stage.size(), k = Math.max(0.55, Math.min(1.15, W / 1050));
    const boxes = [];
    for (const t of tags) {
      seen.add(t.id);
      let n = live.get(t.id);
      if (!n) {
        const el = document.createElement('div'), line = document.createElementNS('http://www.w3.org/2000/svg', 'line'), pin = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        pin.setAttribute('r', 3.5);
        layer.append(el); svg.append(line, pin);
        n = { el, line, pin, html: null }; live.set(t.id, n);
        if (t.sensor) el.addEventListener('click', () => onSensor(t.sensor));
      }
      const cls = 'tag ' + (t.kind || 'label') + (t.sensor ? ' click' : '');
      if (n.el.className !== cls) n.el.className = cls;
      if (n.html !== t.html) { n.el.innerHTML = t.html; n.html = t.html; n.w = 0; }
      if (t.color !== undefined) n.el.style.setProperty('--tint', '#' + t.color.toString(16).padStart(6, '0'));
      if (!n.w) { n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; }
      const a = stage.project(t.at);
      const off = a.x < -40 || a.x > W + 40 || a.y < -40 || a.y > H + 40;
      const x = Math.max(n.w / 2 + 6, Math.min(W - n.w / 2 - 6, a.x + (t.dx || 0) * k));
      let y = Math.max(n.h / 2 + 6, Math.min(H - n.h / 2 - 6, a.y + (t.dy ?? -30) * k));
      // nudge apart any two labels that would sit on top of each other
      for (let tries = 0; tries < 4; tries++) {
        const hit = boxes.find(b => Math.abs(b.x - x) < (b.w + n.w) / 2 + 2 && Math.abs(b.y - y) < (b.h + n.h) / 2 + 2);
        if (!hit) break;
        y = y <= hit.y ? hit.y - (hit.h + n.h) / 2 - 5 : hit.y + (hit.h + n.h) / 2 + 5;
        y = Math.max(n.h / 2 + 6, Math.min(H - n.h / 2 - 6, y));
      }
      boxes.push({ x, y, w: n.w, h: n.h });
      n.el.style.transform = `translate(${Math.round(x - n.w / 2)}px,${Math.round(y - n.h / 2)}px)`;
      n.el.style.visibility = off ? 'hidden' : '';
      n.line.setAttribute('x1', a.x); n.line.setAttribute('y1', a.y); n.line.setAttribute('x2', x); n.line.setAttribute('y2', y);
      n.pin.setAttribute('cx', a.x); n.pin.setAttribute('cy', a.y);
      n.line.style.display = n.pin.style.display = off ? 'none' : '';
    }
    for (const [id, n] of live) if (!seen.has(id)) { n.el.remove(); n.line.remove(); n.pin.remove(); live.delete(id); }
  }
  return { update, clear: () => update([]) };
}
