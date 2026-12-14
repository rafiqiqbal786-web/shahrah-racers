// Leaderboards kept on this device: the player's best results on each map, ranked against the twelve rivals' set marks.
import { CARS, RIVALS, TRACKS, byId } from './data.js';
import { save, persist } from './save.js';

const KEEP = 5, ROWS = 10;
// lower: a smaller value ranks higher. mark(track, share): a rival's result, share running from 0 (best rival) to 1 (worst).
export const BOARDS = [
  { id: 'lap', name: 'Best lap', lower: true, mark: (track, share) => (lapLength(track) / (30 + track.width * 2.2)) * (1 + share * 0.35) },
  { id: 'speed', name: 'Top speed (km/h)', mark: (track, share, rival) => Math.round(byId(CARS, rival.car).top * (0.98 - share * 0.1)) },
  { id: 'rush', name: 'Highway rush score', mark: (track, share) => Math.round(160000 * (1 - share) ** 2 + 18000) },
  { id: 'drift', name: 'Drift score', mark: (track, share) => Math.round(6500 * (1 - share) ** 2 + 600) },
];

// Rough length of a lap in metres, from the map's radius and how much its outline wanders.
const lapLength = (track) => 2 * Math.PI * track.radius * (1 + track.wobble.reduce((sum, [waves, depth]) => sum + (waves * depth) ** 2 / 4, 0));
const key = (board, track) => `${board}-${track}`;
const ranked = (board, rows) => rows.sort((a, b) => (board.lower ? a.value - b.value : b.value - a.value));

// The best rivals lead: the board's marks follow each rival's skill.
function rivalRows(board, track) {
  const order = [...RIVALS].sort((a, b) => b.skill - a.skill);
  return order.map((rival, k) => ({ name: rival.name, car: byId(CARS, rival.car).name, value: board.mark(byId(TRACKS, track), k / (order.length - 1), rival) }));
}

// The top of a board: [{ place, name, car, value, me }].
export function table(boardId, track) {
  const board = byId(BOARDS, boardId), mine = (save.boards[key(boardId, track)] ?? []).map((entry) => ({ ...entry, name: 'You', me: true }));
  return ranked(board, [...rivalRows(board, track), ...mine]).slice(0, ROWS).map((row, k) => ({ ...row, place: k + 1 }));
}

// Enters a result and returns the place it took on the board, or 0 when it is not among the player's best or misses the top of the board.
export function record(boardId, track, value, car) {
  const board = byId(BOARDS, boardId), id = key(boardId, track), entry = { value, car };
  const mine = ranked(board, [...(save.boards[id] ?? []), entry]).slice(0, KEEP);
  if (!mine.includes(entry)) return 0;
  save.boards[id] = mine;
  persist();
  const place = ranked(board, [...rivalRows(board, track), ...mine]).indexOf(entry) + 1;
  return place <= ROWS ? place : 0;
}
