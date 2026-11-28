import { destinations, panels } from './content.js';
const $ = selector => document.querySelector(selector);
const detail = $('#detail'), help = $('#help'), enterButton = $('#enter');
const labels = new Map(), visited = new Set();
let island, started = false, failed = false, currentZone = 'hub';
let lastFocus, toastTimer, audio, audioEnabled = false, lastNear = '', activeExhibit = null;
let dismissedExhibit = null, stickPointer = null, pendingDestination = null;
const loadTimer = setTimeout(() => {
  if (!island?.hasFrame) $('#loading-note').textContent = 'Still preparing the coast. The classic portfolio is available below.';
}, 15000);
function toast(message) {
  $('#toast').textContent = message; $('#toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').hidden = true; }, 4200);
}
function toggleDirectory(open = $('#directory').hidden) {
  $('#directory').hidden = !open;
  $('#directory-toggle').setAttribute('aria-expanded', String(open));
  $('#map-toggle').setAttribute('aria-expanded', String(open));
  if (open) $('#directory button').focus({ preventScroll: true });
  else if (started) $('#world').focus({ preventScroll: true });
}
function enterWorld() {
  if (!island || failed) return;
  started = true;
  document.body.classList.add('exploring');
  $('#intro').hidden = true; $('#world-caption').hidden = true;
  $('#exploration').hidden = false; $('#movement-hint').hidden = false; $('#touch-controls').hidden = false;
  island.enter();
}
function syncPause() {
  const paused = detail.open || help.open;
  island?.setPaused(paused);
  if (paused) resetStick();
}
function chooseDestination(id) {
  if (!Object.hasOwn(panels, id)) return;
  toggleDirectory(false);
  if (failed) return readSection(id);
  if (!island?.hasFrame) { pendingDestination = id; toast('Your route will start when the coast is ready.'); return; }
  enterWorld();
  island.navigate(id);
  toast(`Following the path to ${destinations.find(item => item.id === id).place.toLowerCase()}. Move manually or press Escape to stop.`);
}
function readSection(id) {
  lastFocus = document.activeElement;
  $('#detail-kicker').textContent = 'READ THE PORTFOLIO / NO 3D REQUIRED';
  $('#detail-content').innerHTML = panels[id]();
  if (!detail.open) detail.showModal();
  detail.scrollTop = 0; syncPause();
}
for (const point of [...destinations, { id: 'hub', title: 'Back to the coast', number: '00' }]) {
  const label = document.createElement('span');
  label.className = 'landmark';
  label.innerHTML = `<span>${point.number}</span>${point.title}`;
  label.hidden = true; $('#landmarks').append(label); labels.set(point.id, label);
}
$('#map-gates').innerHTML = destinations.map(point => `<circle data-gate="${point.id}" cx="${80 + point.approach[0] * 2.2}" cy="${55 + point.approach[1] * 1.85}" r="3"/>`).join('');
document.addEventListener('click', event => {
  const section = event.target.closest('[data-section]');
  if (section) chooseDestination(section.dataset.section);
});
enterButton.addEventListener('click', () => { if (failed) location.reload(); else enterWorld(); });
$('#directory-toggle').addEventListener('click', () => toggleDirectory());
$('#map-toggle').addEventListener('click', () => toggleDirectory());
$('#camera-reset').addEventListener('click', () => { island?.resetCamera(); if (started) $('#world').focus({ preventScroll: true }); });
$('#close-detail').addEventListener('click', () => detail.close());
$('#back-to-world').addEventListener('click', () => detail.close());
$('#help-button').addEventListener('click', () => { lastFocus = document.activeElement; help.showModal(); syncPause(); });
$('#close-help').addEventListener('click', () => help.close());
for (const modal of [detail, help]) {
  modal.addEventListener('close', () => {
    syncPause();
    if (started && !detail.open && !help.open) $('#world').focus({ preventScroll: true });
    else lastFocus?.focus({ preventScroll: true });
  });
  modal.addEventListener('click', event => {
    const rect = modal.getBoundingClientRect();
    if (event.target === modal && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) modal.close();
  });
}
document.addEventListener('keydown', event => {
  if (event.code === 'Escape') { toggleDirectory(false); if (!detail.open && !help.open && !$('#exhibit').hidden) dismissExhibit(); }
});
$('#touch-action').addEventListener('click', () => { if (island?.nearest) island.walkThrough(island.nearest); });
$('#leave-room').addEventListener('click', () => { if (island && currentZone !== 'hub') island.walkThrough(island.portals[0]); $('#world').focus({ preventScroll: true }); });
$('#quality').addEventListener('click', () => {
  if (!island || failed) return toast('Graphics controls become available once the coast loads.');
  const next = island.quality === 'high' ? 'eco' : 'high';
  island.setQuality(next); $('#quality').textContent = `Quality: ${next}`;
  toast(next === 'eco' ? 'Eco: lighter resolution, with shadows preserved.' : 'High: sharper rendering, soft shadows, and luminous gates.');
});
function showExhibit(data) {
  activeExhibit = data;
  if (!data) {
    dismissedExhibit = null;
    $('#exhibit').hidden = true;
    document.body.classList.remove('has-exhibit');
    return;
  }
  if (dismissedExhibit === data.id) return;
  $('#exhibit-kicker').textContent = data.subtitle;
  $('#exhibit-content').innerHTML = `${data.image ? `<img src="${data.image}" alt="${data.title}" loading="lazy">` : ''}<h2 id="exhibit-title">${data.title}</h2><p>${data.description}</p>${data.tags ? `<div class="tags">${data.tags.map(tag => `<span>${tag}</span>`).join('')}</div>` : ''}${data.links ? `<div class="exhibit-links">${data.links.map(link => `<a href="${link.href}" target="_blank" rel="noopener noreferrer">${link.title} ↗</a>`).join('')}</div>` : ''}`;
  $('#exhibit').hidden = false;
  $('#exhibit').scrollTop = 0;
  document.body.classList.add('has-exhibit');
}
function dismissExhibit() {
  dismissedExhibit = activeExhibit?.id;
  $('#exhibit').hidden = true;
  document.body.classList.remove('has-exhibit');
  if (started) $('#world').focus({ preventScroll: true });
}
$('#close-exhibit').addEventListener('click', dismissExhibit);
function changeZone(id, info) {
  currentZone = id;
  const inside = id !== 'hub';
  document.body.classList.toggle('in-room', inside);
  document.body.dataset.zone = id;
  $('#location-kicker').textContent = inside ? `${info.number} / BEYOND THE GATE` : 'THE COAST / ARRIVAL';
  $('#location-name').textContent = inside ? info.place : 'Follow the light.';
  $('#room-guide').hidden = !inside;
  document.documentElement.style.setProperty('--mint', inside ? info.color : '#83dcc5');
  if (inside) {
    visited.add(id); labels.get(id)?.classList.add('visited');
    $('#discovery-count').textContent = `${visited.size} / 5 worlds discovered`;
    $('#room-instruction').textContent = id === 'projects' ? 'Three real projects. Walk up to any screen to see what I built.' : 'Walk up to a display. Its story appears as you get closer.';
  }
  lastNear = '';
  resetStick();
}
function transition(progress, id) {
  const overlay = $('#portal-transition');
  overlay.hidden = id === null;
  overlay.style.setProperty('--progress', progress.toFixed(3));
  document.body.classList.toggle('travelling', id !== null);
  if (id !== null && overlay.dataset.destination !== id) {
    overlay.dataset.destination = id;
    const info = destinations.find(item => item.id === id);
    $('#transition-title').textContent = info?.place || 'Back to the coast';
    $('#transition-number').textContent = `${info?.number || '00'} / ENTERING`;
    showExhibit(null); resetStick(); toggleDirectory(false);
  }
}
const joystick = $('#joystick');
function updateStick(event) {
  if (!island || failed || island.travel || island.paused) return;
  event.preventDefault();
  const rect = joystick.getBoundingClientRect();
  const x = (event.clientX - rect.left - rect.width / 2) / 35;
  const y = (event.clientY - rect.top - rect.height / 2) / 35;
  const length = Math.max(1, Math.hypot(x, y));
  island.stick.set(x / length, y / length);
  $('#joystick-knob').style.transform = `translate(${x / length * 29}px, ${y / length * 29}px)`;
}
function resetStick() {
  stickPointer = null; island?.stick.set(0, 0);
  $('#joystick-knob').style.transform = '';
}
joystick.addEventListener('pointerdown', event => {
  if (stickPointer !== null) return;
  stickPointer = event.pointerId; joystick.setPointerCapture(event.pointerId); updateStick(event);
});
joystick.addEventListener('pointermove', event => { if (event.pointerId === stickPointer) updateStick(event); });
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) joystick.addEventListener(name, event => { if (event.pointerId === stickPointer) resetStick(); });
addEventListener('blur', resetStick);
async function toggleSound() {
  try {
    if (!audio) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return toast('Audio is not supported in this browser.');
      audio = new Context();
      const gain = audio.createGain(); gain.gain.value = .016; gain.connect(audio.destination);
      for (const frequency of [130.81, 196, 261.63]) {
        const tone = audio.createOscillator(); tone.type = 'sine'; tone.frequency.value = frequency;
        tone.connect(gain); tone.start();
      }
    }
    if (audioEnabled) await audio.suspend(); else await audio.resume();
    audioEnabled = !audioEnabled;
    $('#sound').textContent = audioEnabled ? 'Sound on' : 'Sound off';
    $('#sound').setAttribute('aria-pressed', String(audioEnabled));
    $('#sound').setAttribute('aria-label', audioEnabled ? 'Disable ambient sound' : 'Enable ambient sound');
  } catch { toast('Audio could not start. You can explore without sound.'); }
}
$('#sound').addEventListener('click', toggleSound);
document.addEventListener('visibilitychange', () => {
  if (!audio || !audioEnabled) return;
  (document.hidden ? audio.suspend() : audio.resume()).catch(() => {});
});
function worldFailure() {
  failed = true; clearTimeout(loadTimer);
  enterButton.disabled = false; enterButton.textContent = 'Retry 3D world ↗';
  $('#loading-note').textContent = '3D is unavailable. Use Worlds below to read each section, or open the classic portfolio.';
  $('#intro').hidden = false;
  for (const id of ['exploration', 'touch-controls', 'interact', 'movement-hint', 'exhibit', 'portal-transition', 'room-guide']) $(`#${id}`).hidden = true;
  document.body.classList.remove('exploring', 'in-room', 'travelling', 'has-exhibit');
  for (const label of labels.values()) label.hidden = true;
  resetStick();
  if (started) toast('The 3D view stopped. Every portfolio section is still available from Worlds.');
}
function frame({ points, near, player, active, zone, travelling, walking }) {
  if (failed) return;
  for (const label of labels.values()) label.hidden = true;
  for (const point of points) {
    const label = labels.get(point.id);
    label.hidden = !active || !point.visible;
    label.style.left = `${point.x.toFixed(1)}px`; label.style.top = `${point.y.toFixed(1)}px`;
    label.classList.toggle('near', near?.id === point.id);
  }
  const nearId = near?.id || '';
  if (nearId !== lastNear) {
    lastNear = nearId;
    if (zone === 'hub') $('#location-name').textContent = near ? near.title : 'Follow the light.';
    $('#interact-label').textContent = near?.id === 'hub' ? 'The coast is just through here.' : near ? `${near.title} is on the other side.` : 'A gateway is waking up.';
  }
  $('#interact').hidden = !active || !near || travelling || detail.open || help.open || !$('#exhibit').hidden;
  $('#touch-action').disabled = !near || travelling;
  $('#map-player').setAttribute('cx', String(80 + player.x * (zone === 'hub' ? 2.2 : 3.5)));
  $('#map-player').setAttribute('cy', String(55 + player.z * (zone === 'hub' ? 1.85 : 2.3)));
  document.body.classList.toggle('auto-walking', walking);
}
try {
  const { Island } = await import('./world.js');
  island = new Island($('#world'), {
    frame, exhibit: showExhibit, transition, zone: changeZone, lost: worldFailure,
    quality: quality => { $('#quality').textContent = `Quality: ${quality}`; toast('Adjusted resolution for smoother movement. Shadows are preserved.'); },
    ready: () => {
      clearTimeout(loadTimer);
      enterButton.disabled = false; enterButton.innerHTML = 'Enter the coast <span>↗</span>';
      $('#loading-note').textContent = matchMedia('(any-pointer: coarse)').matches ? 'Drag to look. Pinch to zoom. Step through the light.' : 'Drag to look. WASD to walk. Step through the light.';
      syncPause();
      if (pendingDestination) { const id = pendingDestination; pendingDestination = null; chooseDestination(id); }
    }
  });
} catch (error) { console.error('The 3D coast could not initialize:', error); worldFailure(); }
