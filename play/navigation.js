export class ViewControls {
  constructor(element, actions) {
    this.element = element;
    this.actions = actions;
    this.pointers = new Map();
    this.last = null;
    element.addEventListener('contextmenu', event => event.preventDefault());
    element.addEventListener('pointerdown', event => this.down(event));
    element.addEventListener('pointermove', event => this.move(event));
    element.addEventListener('pointerup', event => this.up(event));
    for (const name of ['pointercancel', 'lostpointercapture']) element.addEventListener(name, event => this.cancel(event.pointerId));
    element.addEventListener('wheel', event => this.wheel(event), { passive: false });
    window.addEventListener('blur', () => this.reset());
  }
  down(event) {
    if (!this.actions.enabled() || (event.pointerType === 'mouse' && event.button > 2)) return;
    event.preventDefault();
    this.element.focus({ preventScroll: true });
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: event.button !== 0 });
    try { this.element.setPointerCapture(event.pointerId); } catch {}
    this.element.classList.add('dragging');
    if (this.pointers.size > 1) for (const point of this.pointers.values()) point.moved = true;
    this.last = this.gesture();
  }
  gesture() {
    const points = [...this.pointers.values()];
    if (!points.length) return null;
    const x = points.reduce((sum, point) => sum + point.x, 0) / points.length;
    const y = points.reduce((sum, point) => sum + point.y, 0) / points.length;
    return { x, y, count: points.length, gap: points.length > 1 ? Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) : 0 };
  }
  move(event) {
    const point = this.pointers.get(event.pointerId);
    if (!point || !this.actions.enabled()) return;
    event.preventDefault();
    point.x = event.clientX;
    point.y = event.clientY;
    if (Math.hypot(point.x - point.startX, point.y - point.startY) > 5) point.moved = true;
    const current = this.gesture();
    if (this.last && this.last.count === current.count && [...this.pointers.values()].some(item => item.moved)) {
      this.actions.orbit((current.x - this.last.x) * .006, (current.y - this.last.y) * .004);
      if (current.count > 1 && this.last.gap > 0 && current.gap > 0) this.actions.zoom(Math.log(this.last.gap / current.gap) * 18);
    }
    this.last = current;
  }
  up(event) {
    const point = this.pointers.get(event.pointerId);
    if (!point) return;
    if (!point.moved && this.pointers.size === 1 && this.actions.enabled()) this.actions.tap(event.clientX, event.clientY);
    this.cancel(event.pointerId);
  }
  cancel(id) {
    this.pointers.delete(id);
    for (const point of this.pointers.values()) point.moved = true;
    this.last = this.gesture();
    if (!this.pointers.size) this.element.classList.remove('dragging');
  }
  wheel(event) {
    if (!this.actions.enabled()) return;
    event.preventDefault();
    const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.element.clientHeight : 1;
    const dx = event.deltaX * factor, dy = event.deltaY * factor;
    const trackpad = event.deltaMode === 0 && (Math.abs(dx) > 0 || Math.abs(dy) < 50);
    if (event.ctrlKey || (!trackpad && !event.shiftKey)) this.actions.zoom(dy * (event.ctrlKey ? .08 : .025));
    else this.actions.orbit((event.shiftKey ? dy : dx) * .004, event.shiftKey ? 0 : dy * .003);
  }
  reset() {
    this.pointers.clear();
    this.last = null;
    this.element.classList.remove('dragging');
  }
}
export function localGate(position, gate) {
  const x = position.x - gate.x, z = position.z - gate.z;
  const angle = gate.angle || 0;
  return { x: x * Math.cos(angle) - z * Math.sin(angle), z: x * Math.sin(angle) + z * Math.cos(angle) };
}
export function crossedGate(previous, current, gate) {
  const a = localGate(previous, gate), b = localGate(current, gate);
  if (a.z <= 0 || b.z > 0) return false;
  const t = a.z / (a.z - b.z);
  return Math.abs(a.x + (b.x - a.x) * t) < (gate.width || 1.45);
}
export function gatePoint(gate, distance) {
  return { x: gate.x + Math.sin(gate.angle) * distance, z: gate.z + Math.cos(gate.angle) * distance };
}
export function findRoute(start, requested, walkable) {
  const key = point => `${point.x},${point.z}`;
  const origin = { x: Math.round(start.x), z: Math.round(start.z) };
  let goal = { x: Math.round(requested.x), z: Math.round(requested.z) };
  if (!walkable(goal)) {
    const alternatives = [];
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) {
      const point = { x: goal.x + x, z: goal.z + z };
      if (walkable(point)) alternatives.push(point);
    }
    alternatives.sort((a, b) => Math.hypot(a.x - requested.x, a.z - requested.z) - Math.hypot(b.x - requested.x, b.z - requested.z));
    if (!alternatives.length) return [];
    goal = alternatives[0];
  }
  const queue = [origin], parents = new Map([[key(origin), null]]);
  let found = null;
  for (let index = 0; index < queue.length && index < 7000; index++) {
    const point = queue[index];
    if (point.x === goal.x && point.z === goal.z) { found = point; break; }
    for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const next = { x: point.x + dx, z: point.z + dz };
      if (!parents.has(key(next)) && walkable(next)) { parents.set(key(next), point); queue.push(next); }
    }
  }
  if (!found) return [];
  const route = [];
  while (parents.get(key(found))) { route.unshift(found); found = parents.get(key(found)); }
  const endpoint = walkable(requested) ? requested : goal;
  route.push({ x: endpoint.x, z: endpoint.z });
  const clear = (a, b) => {
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 5);
    for (let i = 1; i <= steps; i++) if (!walkable({ x: a.x + (b.x - a.x) * i / steps, z: a.z + (b.z - a.z) * i / steps })) return false;
    return true;
  };
  const smooth = [];
  let from = start;
  for (let index = 0; index < route.length;) {
    let next = route.length - 1;
    while (next > index && !clear(from, route[next])) next--;
    smooth.push(route[next]);
    from = route[next];
    index = next + 1;
  }
  return smooth;
}
