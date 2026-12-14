import { CARS, CLASSES, DRIVERS, RIVALS, TRACKS, TIMES, WEATHERS, CHAPTERS, EVENTS, MODES, DIFFICULTY, BUILD_OPTIONS, BUILD_TABS, ACHIEVEMENTS, CAMERAS, ENGINES, DAILY_BONUS, VERSION,
  tunedStats, rating, eventPrize, customEvent, dailyEvent, weatherChoices, levelOf, byId } from './data.js';
import { save, persist, buildOf } from './save.js';
import { BOARDS, table } from './boards.js';
import { taskProgress } from './daily.js';

const $ = (id) => document.getElementById(id);
const STATS = [['Top speed', 'top', 520, ' km/h'], ['Acceleration', 'accel', 19, ''], ['Handling', 'grip', 43, ''], ['Nitro', 'nitro', 6.2, ' s']];
const QUICK_MODES = ['race', 'duel', 'drag', 'elimination', 'drift', 'pursuit', 'checkpoint', 'overtake', 'speedtrap', 'rush'];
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
  if (id === 'boards') renderBoards();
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

function renderBoards() {
  const form = $('boardForm').elements, board = BOARDS.find((b) => b.id === form.board.value);
  $('boardTable').innerHTML = table(board.id, form.track.value).map((row) =>
    `<tr class="${row.me ? 'me' : ''}"><td>${row.place}</td><td>${row.name}</td><td>${row.car}</td><td>${board.lower ? formatTime(row.value) : row.value.toLocaleString()}</td></tr>`).join('');
}

function renderGarage() {
  const car = CARS[viewed], build = buildOf(car), stats = tunedStats(car, build);
  $('carClasses').innerHTML = CLASSES.map((name) => `<button data-class="${name}" class="${name === car.class ? 'on' : ''}">${name}</button>`).join('');
  $('carName').textContent = car.name;
  $('carBlurb').textContent = `${car.class} · ${ENGINES[car.engine].name} · Rating ${rating(stats)} · ${car.blurb}`;
  $('carStats').innerHTML = STATS.map(([label, key, max, unit]) =>
    `<span>${label}</span><div class="bar"><i style="width:${(stats[key] / max) * 100}%"></i></div><span>${Math.round(stats[key] * 10) / 10}${unit}</span>`).join('');
  $('buildTabs').innerHTML = BUILD_TABS.map((tab) => `<button data-tab="${tab}" class="${tab === buildTab ? 'on' : ''}">${tab}</button>`).join('');
  $('buildOptions').innerHTML = BUILD_OPTIONS.filter((option) => option.tab === buildTab && !(option.fitted && car.model)).map((option) => `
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
  const tasks = `<h3>Daily tasks${save.tasks.streak && save.tasks.cleared ? ` · ${save.tasks.streak} day streak` : ''}</h3><div class="cards">${taskProgress(today()).map((task) => `<div class="card ${task.paid ? 'on' : ''}">
      <span class="tag">${task.paid ? '✓' : `${Math.floor(task.done * 100)}%`}</span>
      <h3>${task.text}</h3><div class="bar"><i style="width:${task.done * 100}%"></i></div>
      <p class="perk">${task.reward.toLocaleString()} credits</p>
    </div>`).join('')}</div>`;
  $('stageList').innerHTML = challenge + tasks + CHAPTERS.map((chapter) => `<h3>${chapter.name}</h3><div class="cards">${chapter.events.map((e) => {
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
  const boards = $('boardForm').elements;
  boards.track.innerHTML = form.track.innerHTML;
  boards.board.innerHTML = BOARDS.map((board) => `<option value="${board.id}">${board.name}</option>`).join('');
  boards.track.onchange = boards.board.onchange = renderBoards;
  $('view').innerHTML = CAMERAS.map((name, k) => `<option value="${k}">${name}</option>`).join('');
  for (const id of ['volume', 'music', 'quality', 'units', 'view', 'steering', 'tilt']) $(id).value = save[id];
  for (const id of ['autoGas', 'assist', 'vibrate', 'mirror']) $(id).value = save[id] ? '1' : '0';
  $('version').textContent = VERSION;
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
  for (const id of ['autoGas', 'assist', 'vibrate', 'mirror']) setting(id, (value) => value === '1');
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

// The gauge is drawn at twice its screen size to stay sharp. Angles: the scale sweeps three quarters of a turn,
// open at the bottom, where the trip meter sits.
const DIAL = 600, MID = DIAL / 2, FROM = Math.PI * 0.75, SWEEP = Math.PI * 1.5, REV_MAX = 9, REDLINE = 7.5, NITRO_CELLS = 24, SHIFT_LAMPS = 7;
const onArc = (share) => FROM + SWEEP * share;

// The parts of the gauge that never change, drawn once: face, bezel, rev scale with numbers and the red zone.
const dialFace = (() => {
  const face = document.createElement('canvas'), g = face.getContext('2d'), glass = g.createRadialGradient(MID, MID * 0.7, 20, MID, MID, 290);
  face.width = face.height = DIAL;
  glass.addColorStop(0, 'rgba(34,38,48,0.86)');
  glass.addColorStop(1, 'rgba(6,7,10,0.9)');
  g.fillStyle = glass;
  g.beginPath();
  g.arc(MID, MID, 290, 0, 7);
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(244,239,228,0.28)';
  g.stroke();
  g.lineCap = 'butt';
  g.lineWidth = 9;
  g.strokeStyle = '#d8243c';
  g.beginPath();
  g.arc(MID, MID, 262, onArc(REDLINE / REV_MAX), onArc(1));
  g.stroke();
  g.font = '600 40px Teko, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let k = 0; k <= REV_MAX * 5; k++) {
    const a = onArc(k / (REV_MAX * 5)), major = k % 5 === 0, red = k / 5 >= REDLINE, cos = Math.cos(a), sin = Math.sin(a), inner = major ? 226 : 244;
    g.lineWidth = major ? 5 : 2;
    g.strokeStyle = red ? '#ff4d5e' : major ? '#f4efe4' : 'rgba(244,239,228,0.5)';
    g.beginPath();
    g.moveTo(MID + cos * inner, MID + sin * inner);
    g.lineTo(MID + cos * 258, MID + sin * 258);
    g.stroke();
    if (!major) continue;
    g.fillStyle = red ? '#ff4d5e' : 'rgba(244,239,228,0.85)';
    g.fillText(k / 5, MID + cos * 198, MID + sin * 198 + 3);
  }
  g.font = '500 22px Rajdhani, sans-serif';
  g.fillStyle = 'rgba(169,163,148,0.9)';
  g.fillText('RPM x1000', MID, MID - 132);
  return face;
})();

// Gauge cluster: rev scale with a needle and shift lamps, the nitro level as a ring of cells round the rim and the trip
// meter in the gap at the bottom. zone: [from, to] rev band of a perfect drag-race shift, marked in green.
function drawDial(rpm, nitro, boost, zone, trip) {
  const g = $('hudDial').getContext('2d'), revs = Math.min(1, rpm), a = onArc(revs), hot = revs > REDLINE / REV_MAX;
  g.clearRect(0, 0, DIAL, DIAL);
  g.drawImage(dialFace, 0, 0);
  g.lineCap = 'butt';
  for (let k = 0; k < NITRO_CELLS; k++) {
    g.beginPath();
    g.arc(MID, MID, 280, onArc(k / NITRO_CELLS) + 0.012, onArc((k + 1) / NITRO_CELLS) - 0.012);
    g.lineWidth = 10;
    g.strokeStyle = (k + 0.5) / NITRO_CELLS > nitro ? 'rgba(55,200,255,0.16)' : boost ? '#ffffff' : '#37c8ff';
    g.stroke();
  }
  // Rev band: a glowing sweep from idle to the needle.
  const sweep = g.createConicGradient(FROM, MID, MID);
  sweep.addColorStop(0, 'rgba(242,183,5,0.05)');
  sweep.addColorStop(0.55 * 0.75, 'rgba(242,183,5,0.55)');
  sweep.addColorStop(0.75, 'rgba(255,77,94,0.8)');
  g.shadowColor = hot ? '#ff4d5e' : '#f2b705';
  g.shadowBlur = 24;
  g.beginPath();
  g.arc(MID, MID, 240, FROM, a);
  g.lineWidth = 26;
  g.strokeStyle = sweep;
  g.stroke();
  if (zone) {
    g.shadowColor = '#2bd66a';
    g.beginPath();
    g.arc(MID, MID, 262, onArc(zone[0]), onArc(zone[1]));
    g.lineWidth = 9;
    g.strokeStyle = '#2bd66a';
    g.stroke();
  }
  g.shadowColor = '#ff6a3c';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(MID + Math.cos(a) * 150, MID + Math.sin(a) * 150);
  g.lineTo(MID + Math.cos(a) * 256, MID + Math.sin(a) * 256);
  g.lineWidth = 7;
  g.strokeStyle = '#ff6a3c';
  g.stroke();
  // Shift lamps come on one by one over the top third of the revs; at the limit they all flash.
  const flash = revs > 0.96 && Math.floor(performance.now() / 70) % 2 === 0;
  for (let k = 0; k < SHIFT_LAMPS; k++) {
    const on = !flash && revs > 0.66 + (k / SHIFT_LAMPS) * 0.3, color = k < 3 ? '#2bd66a' : k < 5 ? '#f2b705' : '#ff4d5e';
    g.shadowColor = color;
    g.shadowBlur = on ? 16 : 0;
    g.fillStyle = on ? color : 'rgba(244,239,228,0.14)';
    g.beginPath();
    g.arc(MID + (k - (SHIFT_LAMPS - 1) / 2) * 26, MID - 96, 8, 0, 7);
    g.fill();
  }
  g.shadowBlur = 0;
  g.font = '500 30px Rajdhani, sans-serif';
  g.textAlign = 'center';
  g.fillStyle = 'rgba(244,239,228,0.75)';
  g.fillText(`TRIP ${trip.toFixed(1).padStart(5, '0')}`, MID, DIAL - 44);
  g.fillStyle = boost ? '#ffffff' : '#37c8ff';
  g.fillText(`N₂O ${Math.round(nitro * 100)}%`, MID, DIAL - 78);
}

// Shows each new stunt as a line that floats up and fades: "+1,058 NEAR MISS".
function popUp({ label, points }) {
  const line = document.createElement('p');
  line.innerHTML = `<b>+${points.toLocaleString()}</b> ${label}`;
  line.onanimationend = () => line.remove();
  $('hudPops').prepend(line);
}

export function drawHud(h, dots, hint) {
  const mph = save.units === 'mph', distance = h.trip * (mph ? MPH : 1);
  $('hudScore').textContent = h.score.toLocaleString();
  $('hudCombo').hidden = h.combo < 2;
  $('hudComboX').textContent = `x${h.combo}`;
  $('hudComboLeft').style.width = `${h.comboLeft * 100}%`;
  h.popups.forEach(popUp);
  $('hudPlace').textContent = h.place;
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
  $('hudHealth').style.width = `${h.health * 100}%`;
  $('hudBustedLabel').hidden = $('hudBustedBar').hidden = h.busted <= 0;
  $('hudBusted').style.width = `${h.busted * 100}%`;
  $('hudMsg').textContent = h.message;
  $('hudMsg').className = h.warn ? 'warn' : h.big ? '' : 'note';
  $('hud').classList.toggle('boost', h.boost);
  $('hud').classList.toggle('draft', h.draft);
  $('hud').classList.toggle('bend', h.bend);
  if (h.flash) $('hudFlash').animate([{ opacity: 0.85 }, { opacity: 0 }], 450);
  drawDial(h.rpm, h.nitro, h.boost, h.zone, distance);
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
