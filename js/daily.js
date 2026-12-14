// Daily tasks: three small goals picked from the date, paid in credits, with a streak for clearing all three day after day.
import { save } from './save.js';

// [text, what is counted (a key of the day's tally), target, credits]. peak: the best single result counts instead of the day's total.
const TASKS = [
  ['Thread 15 near misses', 'nearMisses', 15, 1500], ['Score 4,000 drift points', 'drift', 4000, 1500], ['Drive 20 km', 'distance', 20, 1200],
  ['Take down 3 cars', 'takedowns', 3, 1500], ['Lose the police once', 'escapes', 1, 2000], ['Finish 3 events', 'events', 3, 1200],
  ['Win a race', 'wins', 1, 1800], ['Make 2 perfect starts', 'perfectStarts', 2, 1200], ['Reach 380 km/h', 'topSpeed', 380, 1500, true],
  ['Score 40,000 in one event', 'score', 40000, 2000, true],
].map(([text, count, target, reward, peak = false], id) => ({ id, text, count, target, reward, peak }));
const PICKS = 3, DAY = 86400000;

// The day's tasks, the same all day for everybody.
export function dailyTasks(date) {
  let seed = [...date].reduce((sum, char) => sum * 33 + char.charCodeAt(0), 5) % 2147483647;
  const pool = [...TASKS];
  return Array.from({ length: PICKS }, () => pool.splice((seed = (seed * 48271) % 2147483647) % pool.length, 1)[0]);
}

// Today's record in the save, started afresh when the date changes.
function today(date) {
  if (save.tasks.date !== date) save.tasks = { ...save.tasks, date, tally: {}, paid: [] };
  return save.tasks;
}

// Each task with how far the player has got today: [{ text, reward, done (0..1), paid }].
export function taskProgress(date) {
  const day = today(date);
  return dailyTasks(date).map((task) => ({ text: task.text, reward: task.reward, done: Math.min(1, (day.tally[task.count] ?? 0) / task.target), paid: day.paid.includes(task.id) }));
}

// Adds one event's results ({ key: amount }) to today's tally, pays every task it completes and returns a line for each.
export function bankTasks(date, results) {
  const day = today(date), lines = [];
  for (const task of dailyTasks(date)) {
    const before = day.tally[task.count] ?? 0, amount = results[task.count] ?? 0;
    day.tally[task.count] = task.peak ? Math.max(before, amount) : before + amount;
    if (day.paid.includes(task.id) || day.tally[task.count] < task.target) continue;
    day.paid.push(task.id);
    save.credits += task.reward;
    lines.push(`Daily task done: ${task.text} +${task.reward.toLocaleString()}`);
  }
  if (day.paid.length === PICKS && save.tasks.cleared !== date) {
    const yesterday = new Date(new Date(date).getTime() - DAY).toISOString().slice(0, 10);
    save.tasks.streak = save.tasks.cleared === yesterday ? save.tasks.streak + 1 : 1;
    save.tasks.cleared = date;
    save.stats.bestStreak = Math.max(save.stats.bestStreak, save.tasks.streak);
    lines.push(`All daily tasks done: ${save.tasks.streak} day streak`);
  }
  return lines;
}
