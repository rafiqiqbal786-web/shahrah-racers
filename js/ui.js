import { CARS, CLASSES, DRIVERS, RIVALS, TRACKS, TIMES, WEATHERS, CHAPTERS, EVENTS, MODES, DIFFICULTY, BUILD_OPTIONS, BUILD_TABS, ACHIEVEMENTS, CAMERAS, DAILY_BONUS,
  tunedStats, rating, eventPrize, customEvent, dailyEvent, weatherChoices, levelOf, byId } from './data.js';
import { save, persist, buildOf } from './save.js';

const $ = (id) => document.getElementById(id);
const STATS = [['Top speed', 'top', 520, ' km/h'], ['Acceleration', 'accel', 19, ''], ['Handling', 'grip', 43, ''], ['Nitro', 'nitro', 6.2, ' s']];
const QUICK_MODES = ['race', 'duel', 'drag', 'elimination', 'drift', 'pursuit', 'checkpoint', 'overtake', 'speedtrap'];
const MPH = 0.621371;
const css = (hex) => `#${hex.toString(16).padStart(6, '0')}`;
const stars = (count) => '★'.repeat(count) + '☆'.repeat(3 - count);

let hooks, viewed = CARS.findIndex((car) => car.id === save.car), buildTab = BUILD_TABS[0], mode = 'career', map;

// Today's date in the player's own time zone, as YYYY-MM-DD.
export const today = () => new Date().toLocaleDateString('en-CA');

export function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60), rest = (seconds - minutes * 60).toFixed(2).padStart(5, '0');
  return `${minutes}:${rest}`;
}

export function show(id) {
  for (const el of document.querySelectorAll('.screen, #hud')) el.hidden = el.id !== id;
  for (const el of document.querySelectorAll('[data-credits]')) el.textContent = save.credits.toLocaleString();
  for (const el of document.querySelectorAll('[data-level]')) el.textContent = levelOf(save.xp);
  document.body.classList.toggle('manual-gas', !save.autoGas);
  if (id === 'driver') renderDrivers();
  if (id === 'garage') renderGarage();
  if (id === 'event') renderEvent();
  if (id === 'rivals') renderRivals();
  if (id === 'profile') renderProfile();
}

function renderDrivers() {
  $('driverList').innerHTML = DRIVERS.map((d) => `
    <button class="card ${d.id === save.driver ? 'on' : ''}" data-driver="${d.id}">
      <div class="avatar" style="background:${d.color}">${d.name[0]}</div>
      <h3>${d.name}</h3><p>${d.city} · ${d.bio}</p><p class="perk">${d.perk}</p>
    </button>`).join('');
}

function renderRivals() {
  $('rivalList').innerHTML = RIVALS.map((r) => `
    <div class="card">
      <h3>${r.name}</h3><p>${r.city} · ${r.line}</p><p class="perk">Drives the ${byId(CARS, r.car).name}</p>
    </div>`).join('');
}

function renderProfile() {
  const s = save.stats, level = levelOf(save.xp);
  const rows = [['Driver level', level], ['XP', save.xp.toLocaleString()], ['Credits earned', save.credits.toLocaleString()], ['Career stars', `${s.stars} / ${EVENTS.length * 3}`],
    ['Events finished', s.events], ['Wins', s.wins], ['Distance', `${s.distance.toFixed(1)} km`], ['Top speed', `${Math.round(s.topSpeed)} km/h`],
    ['Near misses', s.nearMisses], ['Drift points', Math.round(s.drift).toLocaleString()], ['Takedowns', s.takedowns], ['Police escapes', s.escapes]];
  $('profileStats').innerHTML = rows.map(([label, value]) => `<label>${label}<b>${value}</b></label>`).join('');
  $('awardList').innerHTML = ACHIEVEMENTS.map((a) => `<div class="card ${a.test(s) ? 'on' : 'dull'}"><span class="tag">${a.test(s) ? '✓' : ''}</span><h3>${a.name}</h3><p>${a.text}</p></div>`).join('');
}

function renderGarage() {
  const car = CARS[viewed], build = buildOf(car), stats = tunedStats(car, build);
  $('carClasses').innerHTML = CLASSES.map((name) => `<button data-class="${name}" class="${name === car.class ? 'on' : ''}">${name}</button>`).join('');
  $('carName').textContent = car.name;
  $('carBlurb').textContent = `${car.class} · Rating ${rating(stats)} · ${car.blurb}`;
  $('carStats').innerHTML = STATS.map(([label, key, max, unit]) =>
    `<span>${label}</span><div class="bar"><i style="width:${(stats[key] / max) * 100}%"></i></div><span>${Math.round(stats[key] * 10) / 10}${unit}</span>`).join('');
  $('buildTabs').innerHTML = BUILD_TABS.map((tab) => `<button data-tab="${tab}" class="${tab === buildTab ? 'on' : ''}">${tab}</button>`).join('');
  $('buildOptions').innerHTML = BUILD_OPTIONS.filter((option) => option.tab === buildTab).map((option) => `
    <div><span>${option.label}</span><div class="${option.colors ? 'swatches' : 'chips'}">${(option.colors ?? option.choices).map((choice, k) => option.colors
      ? `<button data-opt="${option.key}" data-val="${k}" class="${build[option.key] === k ? 'on' : ''}" style="background:${k || choice.hex ? css(choice.hex) : 'none'}" aria-label="${choice.name}" title="${choice.name}"></button>`
      : `<button data-opt="${option.key}" data-val="${k}" class="${build[option.key] === k ? 'on' : ''}">${choice}</button>`).join('')}</div></div>`).join('');
  hooks.showCar(car, build);
}

const eventLine = (e) => [byId(TRACKS, e.track).name, TIMES[e.light].name, e.weather === 'clear' ? '' : WEATHERS[e.weather].name, e.laps ? `${e.laps} laps` : e.time ? `${e.time} s` : '', e.boss === undefined ? (e.rivals ? `${e.rivals} rivals` : '') : `vs ${RIVALS[e.boss].name}`, DIFFICULTY[e.difficulty].name].filter(Boolean).join(' · ');

function renderEvent() {
  const quick = mode === 'quick', form = $('quickForm').elements, kind = form.kind.value, choices = weatherChoices(form.track.value);
  const daily = dailyEvent(today()), played = save.daily.date === daily.daily;
  if (form.weather.options.length !== choices.length) form.weather.innerHTML = choices.map((id) => `<option value="${id}">${WEATHERS[id].name}</option>`).join('');
  for (const tab of $('modeTabs').children) tab.classList.toggle('on', tab.dataset.mode === mode);
  $('stageList').hidden = mode !== 'career';
  $('quickForm').hidden = mode === 'career';
  for (const label of document.querySelectorAll('[data-quick]')) {
    const field = label.firstElementChild.name;
    label.hidden = !quick || (field === 'laps' && !MODES[kind].lapped) || (field === 'rivals' && !MODES[kind].grid);
  }
  $('quickGoal').textContent = mode === 'career' ? '' : MODES[quick ? kind : mode].goal;
  let index = 0;
  const challenge = `<h3>Daily challenge</h3><div class="cards"><button class="card on" data-daily>
      <span class="tag">${played ? stars(save.daily.stars) : 'NEW'}</span>
      <h3>${MODES[daily.mode].name}</h3><p>${eventLine(daily)}</p><p>${MODES[daily.mode].goal}</p>
      <p class="perk">${DAILY_BONUS}x prize today</p>
    </button></div>`;
  $('stageList').innerHTML = challenge + CHAPTERS.map((chapter) => `<h3>${chapter.name}</h3><div class="cards">${chapter.events.map((e) => {
    const k = index++;
    return `<button class="card" data-event="${k}">
      <span class="tag">${stars(save.stars[k] ?? 0)}</span>
      <h3>${MODES[e.mode].name}</h3><p>${eventLine(e)}</p><p>${MODES[e.mode].goal}</p>
      <p class="perk">Prize up to ${eventPrize(k, 3).toLocaleString()}</p>
    </button>`;
  }).join('')}</div>`).join('');
}

export const careerEvent = (index) => ({ ...EVENTS[index], event: index });

export function initUI(callbacks) {
  hooks = callbacks;
  const form = $('quickForm').elements;
  form.track.innerHTML = TRACKS.map((t) => `<option value="${t.id}">${t.name}</option>`).join('');
  form.kind.innerHTML = QUICK_MODES.map((id) => `<option value="${id}">${MODES[id].name}</option>`).join('');
  form.light.innerHTML = Object.entries(TIMES).map(([id, time]) => `<option value="${id}">${time.name}</option>`).join('');
  form.kind.onchange = form.track.onchange = renderEvent;
  $('view').innerHTML = CAMERAS.map((name, k) => `<option value="${k}">${name}</option>`).join('');
  for (const id of ['volume', 'music', 'quality', 'units', 'view', 'steering', 'tilt']) $(id).value = save[id];
  for (const id of ['autoGas', 'vibrate', 'mirror']) $(id).value = save[id] ? '1' : '0';
  $('plateText').value = save.plate;
  $('plateText').oninput = (event) => { save.plate = event.target.value.toUpperCase(); persist(); renderGarage(); };
  $('photoZoom').oninput = (event) => hooks.photoZoom(Number(event.target.value));

  document.addEventListener('click', (event) => {
    const el = event.target.closest('button');
    if (!el) return;
    hooks.click();
    const { go, driver, opt, val, tab, class: group, event: career, mode: picked } = el.dataset;
    if (go) show(go);
    if (driver) { save.driver = driver; persist(); renderDrivers(); }
    if (opt) {
      const id = CARS[viewed].id;
      save.builds[id] = { ...save.builds[id], [opt]: Number(val) };
      persist();
      renderGarage();
    }
    if (tab) { buildTab = tab; renderGarage(); }
    if (group) { viewed = CARS.findIndex((car) => car.class === group); renderGarage(); }
    if (picked) { mode = picked; renderEvent(); }
    if (career) hooks.start(careerEvent(Number(career)));
    if ('daily' in el.dataset) hooks.start(dailyEvent(today()));
  });
  $('carPrev').onclick = () => { viewed = (viewed + CARS.length - 1) % CARS.length; renderGarage(); };
  $('carNext').onclick = () => { viewed = (viewed + 1) % CARS.length; renderGarage(); };
  $('carReset').onclick = () => { delete save.builds[CARS[viewed].id]; persist(); renderGarage(); };
  $('carAction').onclick = () => { save.car = CARS[viewed].id; persist(); show('event'); };
  $('quickForm').onsubmit = (event) => {
    event.preventDefault();
    hooks.start(customEvent(mode === 'quick' ? form.kind.value : mode, form.track.value, form.light.value, form.weather.value, Number(form.difficulty.value), Number(form.laps.value), Number(form.rivals.value)));
  };
  const setting = (id, read) => { $(id).onchange = $(id).oninput = (event) => { save[id] = read(event.target.value); persist(); hooks.settings(); }; };
  for (const id of ['volume', 'music', 'view', 'tilt']) setting(id, Number);
  for (const id of ['quality', 'units', 'steering']) setting(id, String);
  for (const id of ['autoGas', 'vibrate', 'mirror']) setting(id, (value) => value === '1');
  $('pauseBtn').onclick = () => hooks.pause();
  $('resumeBtn').onclick = () => hooks.pause();
  $('restartBtn').onclick = $('resRetry').onclick = () => hooks.restart();
  $('quitBtn').onclick = $('resMenu').onclick = () => hooks.quit();
  $('resNext').onclick = () => hooks.next();
  $('resReplay').onclick = () => hooks.replay(true);
  $('replayBack').onclick = () => hooks.replay(false);
  $('photoBtn').onclick = () => hooks.photo(true);
  $('photoBack').onclick = () => hooks.photo(false);
  $('photoSave').onclick = () => hooks.snap();
  $('photoLook').onclick = () => { $('photoLook').textContent = `Look: ${hooks.photoLook()}`; };
  show('home');
}

export function setMinimap(track) {
  const xs = track.pos.map((p) => p.x), zs = track.pos.map((p) => p.z);
  const minX = Math.min(...xs), minZ = Math.min(...zs), scale = 148 / Math.max(Math.max(...xs) - minX, Math.max(...zs) - minZ);
  map = { points: track.pos.filter((_, i) => i % 4 === 0), toX: (x) => 6 + (x - minX) * scale, toY: (z) => 6 + (z - minZ) * scale };
}

// dots: [{ mesh, color, size }]
function drawMinimap(dots) {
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
  for (const { mesh, color, size } of dots) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(map.toX(mesh.position.x), map.toY(mesh.position.z), size, 0, 7);
    g.fill();
  }
}

// Rev counter ring with the nitro level inside it. zone: [from, to] rev band of a perfect drag-race shift, drawn in green.
function drawDial(rpm, nitro, boost, zone) {
  const g = $('hudDial').getContext('2d'), from = Math.PI * 0.75, sweep = Math.PI * 1.5;
  const arc = (radius, share, width, color) => {
    g.beginPath();
    g.arc(110, 110, radius, from, from + sweep * share);
    g.lineWidth = width;
    g.strokeStyle = color;
    g.stroke();
  };
  g.clearRect(0, 0, 220, 220);
  arc(96, 1, 14, 'rgba(10,11,14,0.55)');
  arc(96, Math.min(1, rpm), 14, rpm > 0.9 ? '#d8243c' : rpm > 0.75 ? '#f2b705' : '#f4efe4');
  if (zone) {
    g.beginPath();
    g.arc(110, 110, 106, from + sweep * zone[0], from + sweep * zone[1]);
    g.lineWidth = 5;
    g.strokeStyle = '#2bd66a';
    g.stroke();
  }
  arc(80, 1, 6, 'rgba(10,11,14,0.55)');
  arc(80, nitro, 6, boost ? '#ffffff' : '#37c8ff');
}

export function drawHud(h, dots, hint) {
  const mph = save.units === 'mph';
  $('hudPos').textContent = h.total > 1 ? `${h.position}/${h.total}` : '';
  $('hudLap').textContent = h.lap;
  $('hudTower').innerHTML = h.total > 1 ? h.tower.map((r) => `<li class="${r.me ? 'me' : ''}">${r.name}<span>${r.me ? '' : `${r.gap > 0 ? '+' : ''}${r.gap} m`}</span></li>`).join('') : '';
  $('hudHint').textContent = hint;
  $('hudTime').textContent = formatTime(h.time);
  $('hudBest').textContent = `Lap ${formatTime(h.lapTime)}${h.best ? ` · Best ${formatTime(h.best)}` : ''}`;
  $('hudGoal').textContent = h.goal;
  $('hudSpeed').textContent = Math.round(h.kmh * (mph ? MPH : 1));
  $('hudUnit').textContent = mph ? 'mph' : 'km/h';
  $('hudGear').textContent = h.gear;
  $('hudNitro').style.width = `${h.nitro * 100}%`;
  $('hudHealth').style.width = `${h.health * 100}%`;
  $('hudBustedLabel').hidden = $('hudBustedBar').hidden = h.busted <= 0;
  $('hudBusted').style.width = `${h.busted * 100}%`;
  $('hudStyle').textContent = h.style ? `STYLE ${h.style.toLocaleString()}` : '';
  $('hudMsg').textContent = h.message;
  $('hudMsg').className = h.warn ? 'warn' : h.big ? '' : 'note';
  $('hud').classList.toggle('boost', h.boost);
  $('hud').classList.toggle('draft', h.draft);
  $('hud').classList.toggle('bend', h.bend);
  drawDial(h.rpm, h.nitro, h.boost, h.zone);
  drawMinimap(dots);
}

// rows: [{ place, name, car, time, me }], lines: reward lines.
export function showResults({ title, starCount, rows, lines, canNext }) {
  $('resTitle').textContent = title;
  $('resStars').textContent = starCount === null ? '' : stars(starCount);
  $('resTable').innerHTML = rows.map((r) =>
    `<tr class="${r.me ? 'me' : ''}"><td>${r.place}</td><td>${r.name}</td><td>${r.car}</td><td>${r.time}</td></tr>`).join('');
  $('resReward').innerHTML = lines.map((line) => `<span>${line}</span>`).join('');
  $('resNext').hidden = !canNext;
  show('results');
}
