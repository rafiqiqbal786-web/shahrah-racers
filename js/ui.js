import { CARS, COLORS, DRIVERS, TRACKS, STAGES, DIFFICULTY, stagePrize, byId } from './data.js';
import { save, persist } from './save.js';

const $ = (id) => document.getElementById(id);
const MEDALS = ['1st', '2nd', '3rd'];
const STATS = [['Top speed', 'top', 420, ' km/h'], ['Acceleration', 'accel', 13, ''], ['Handling', 'grip', 32, ''], ['Nitro', 'nitro', 4, ' s']];

let hooks, viewed = Math.max(0, CARS.findIndex((car) => car.id === save.car)), mode = 'career', map;

export const paintOf = (car) => COLORS[save.paint[car.id] ?? CARS.indexOf(car) % COLORS.length].hex;

export function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60), rest = (seconds - minutes * 60).toFixed(2).padStart(5, '0');
  return `${minutes}:${rest}`;
}

export function show(id) {
  for (const el of document.querySelectorAll('.screen, #hud')) el.hidden = el.id !== id;
  for (const el of document.querySelectorAll('[data-credits]')) el.textContent = save.credits.toLocaleString();
  if (id === 'driver') renderDrivers();
  if (id === 'garage') renderGarage();
  if (id === 'event') renderEvent();
}

function renderDrivers() {
  $('driverList').innerHTML = DRIVERS.map((d) => `
    <button class="card ${d.id === save.driver ? 'on' : ''}" data-driver="${d.id}">
      <div class="avatar" style="background:${d.color}">${d.name[0]}</div>
      <h3>${d.name}</h3><p>${d.city} · ${d.bio}</p><p class="perk">${d.perk}</p>
    </button>`).join('');
}

function renderGarage() {
  const car = CARS[viewed], owned = save.owned.includes(car.id), paint = paintOf(car);
  $('carName').textContent = car.name;
  $('carBlurb').textContent = car.blurb;
  $('carStats').innerHTML = STATS.map(([label, key, max, unit]) =>
    `<span>${label}</span><div class="bar"><i style="width:${(car[key] / max) * 100}%"></i></div><span>${car[key]}${unit}</span>`).join('');
  $('carColors').innerHTML = COLORS.map((c, k) =>
    `<button data-paint="${k}" class="${c.hex === paint ? 'on' : ''}" style="background:#${c.hex.toString(16).padStart(6, '0')}" aria-label="${c.name}"></button>`).join('');
  const action = $('carAction');
  action.textContent = owned ? 'Next: race' : `Buy for ${car.price.toLocaleString()}`;
  action.disabled = !owned && save.credits < car.price;
  hooks.showCar(car, paint);
}

function renderEvent() {
  for (const tab of $('modeTabs').children) tab.classList.toggle('on', tab.dataset.mode === mode);
  $('stageList').hidden = mode !== 'career';
  $('quickForm').hidden = mode === 'career';
  for (const label of document.querySelectorAll('[data-quick]')) label.hidden = mode !== 'quick';
  $('stageList').innerHTML = STAGES.map((stage, k) => {
    const locked = k > save.stage, medal = save.medals[k];
    return `<button class="card ${locked ? 'locked' : ''}" data-stage="${k}" ${locked ? 'disabled' : ''}>
      <span class="tag">${locked ? 'Locked' : medal ? MEDALS[medal - 1] : ''}</span>
      <h3>Stage ${k + 1}</h3><p>${byId(TRACKS, stage.track).name} · ${stage.night ? 'Night' : 'Day'}</p>
      <p>${stage.laps} laps · ${stage.rivals} rivals · ${DIFFICULTY[stage.difficulty].name}</p>
      <p class="perk">Prize ${stagePrize(k).toLocaleString()}</p>
    </button>`;
  }).join('');
}

export function initUI(callbacks) {
  hooks = callbacks;
  $('quickForm').elements.track.innerHTML = TRACKS.map((t) => `<option value="${t.id}">${t.name}</option>`).join('');
  $('volume').value = save.volume;
  $('quality').value = save.quality;
  $('steering').value = save.steering;
  $('tiltInvert').checked = save.tiltInvert;

  document.addEventListener('click', (event) => {
    const el = event.target.closest('button');
    if (!el) return;
    hooks.click();
    const { go, driver, paint, stage, mode: tab } = el.dataset;
    if (go) show(go);
    if (driver) { save.driver = driver; persist(); renderDrivers(); }
    if (paint) { save.paint[CARS[viewed].id] = Number(paint); persist(); renderGarage(); }
    if (tab) { mode = tab; renderEvent(); }
    if (stage) hooks.start({ mode: 'career', stage: Number(stage), traffic: true, ...STAGES[stage] });
  });
  $('carPrev').onclick = () => { viewed = (viewed + CARS.length - 1) % CARS.length; renderGarage(); };
  $('carNext').onclick = () => { viewed = (viewed + 1) % CARS.length; renderGarage(); };
  $('carAction').onclick = () => {
    const car = CARS[viewed], owned = save.owned.includes(car.id);
    if (!owned) {
      save.credits -= car.price;
      save.owned.push(car.id);
    }
    save.car = car.id;
    persist();
    show(owned ? 'event' : 'garage');
  };
  $('quickForm').onsubmit = (event) => {
    event.preventDefault();
    const f = event.target.elements, quick = mode === 'quick';
    hooks.start({
      mode, track: f.track.value, night: f.night.value === '1', difficulty: Number(f.difficulty.value), traffic: mode !== 'trial',
      laps: quick ? Number(f.laps.value) : mode === 'trial' ? 3 : 0, rivals: quick ? Number(f.rivals.value) : 0,
    });
  };
  $('volume').oninput = (event) => { save.volume = Number(event.target.value); persist(); hooks.settings(); };
  $('quality').onchange = (event) => { save.quality = event.target.value; persist(); hooks.settings(); };
  $('steering').onchange = (event) => { save.steering = event.target.value; persist(); };
  $('tiltInvert').onchange = (event) => { save.tiltInvert = event.target.checked; persist(); };
  $('pauseBtn').onclick = () => hooks.pause();
  $('resumeBtn').onclick = () => hooks.pause();
  $('restartBtn').onclick = $('resRetry').onclick = () => hooks.restart();
  $('quitBtn').onclick = $('resMenu').onclick = () => hooks.quit();
  $('resNext').onclick = () => hooks.next();
  show('home');
}

export function setMinimap(track) {
  const xs = track.pos.map((p) => p.x), zs = track.pos.map((p) => p.z);
  const minX = Math.min(...xs), minZ = Math.min(...zs), scale = 148 / Math.max(Math.max(...xs) - minX, Math.max(...zs) - minZ);
  map = { points: track.pos.filter((_, i) => i % 4 === 0), toX: (x) => 6 + (x - minX) * scale, toY: (z) => 6 + (z - minZ) * scale };
}

function drawMinimap(racers) {
  const g = $('minimap').getContext('2d');
  g.clearRect(0, 0, 160, 160);
  g.beginPath();
  for (const p of map.points) g.lineTo(map.toX(p.x), map.toY(p.z));
  g.closePath();
  g.lineWidth = 5;
  g.strokeStyle = 'rgba(10,11,14,0.75)';
  g.stroke();
  g.lineWidth = 2;
  g.strokeStyle = '#f4efe4';
  g.stroke();
  for (const r of racers) {
    g.fillStyle = r.isPlayer ? '#f2b705' : '#d8243c';
    g.beginPath();
    g.arc(map.toX(r.mesh.position.x), map.toY(r.mesh.position.z), r.isPlayer ? 5 : 3.5, 0, 7);
    g.fill();
  }
}

export function drawHud(h, racers, hint) {
  $('hudPos').textContent = h.total > 1 ? `${h.position}/${h.total}` : '';
  $('hudLap').textContent = h.laps ? `Lap ${h.lap}/${h.laps}` : `Lap ${h.lap}`;
  $('hudHint').textContent = hint;
  $('hudTime').textContent = formatTime(h.time);
  $('hudBest').textContent = `Lap ${formatTime(h.lapTime)}${h.best ? ` · Best ${formatTime(h.best)}` : ''}`;
  $('hudSpeed').textContent = h.kmh;
  $('hudGear').textContent = h.gear;
  $('hudRpm').style.width = `${Math.min(1, h.rpm) * 100}%`;
  $('hudNitro').style.width = `${h.nitro * 100}%`;
  $('hudMsg').textContent = h.message;
  $('hudMsg').classList.toggle('warn', h.warn);
  drawMinimap(racers);
}

// rows: [{ place, name, car, time, me }]
export function showResults({ title, rows, reward, canNext }) {
  $('resTitle').textContent = title;
  $('resTable').innerHTML = rows.map((r) =>
    `<tr class="${r.me ? 'me' : ''}"><td>${r.place}</td><td>${r.name}</td><td>${r.car}</td><td>${r.time}</td></tr>`).join('');
  $('resReward').textContent = reward;
  $('resNext').hidden = !canNext;
  show('results');
}
