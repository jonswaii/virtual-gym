// Progress lives on this device only (localStorage). No accounts, no fake members.
const KEY = 'vg.progress.v1';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
function save(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode */ } }

const day = d => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`; };

export function logRound() {
  const p = load();
  const today = day(Date.now());
  p.rounds = (p.rounds || 0) + 1;
  p.days = p.days || [];
  if (!p.days.includes(today)) { p.days.push(today); p.sessions = (p.sessions || 0) + 1; }
  p.last = Date.now();
  save(p);
}

export function stats() {
  const p = load();
  const days = new Set(p.days || []);
  let streak = 0;
  const d = new Date();
  if (!days.has(day(d))) d.setDate(d.getDate() - 1); // streak still alive until tonight
  while (days.has(day(d))) { streak++; d.setDate(d.getDate() - 1); }
  return { rounds: p.rounds || 0, sessions: p.sessions || 0, streak, last: p.last || null };
}

export function resetProgress() { save({}); }
