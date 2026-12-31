// Streak, passport stamps and levels. Everything is saved in this browser only.
// Days are whole numbers made from the player's own calendar date, so a new day starts at their midnight.
window.Waymark = (() => {
const KEY = 'waymark-me', TOTAL = 33, FIRST = Date.UTC(2026, 11, 29) / 864e5; // FIRST is Daily Drive number 1
const LEVELS = [[0, 'Learner'], [5, 'Local'], [15, 'Explorer'], [TOTAL, 'Navigator']];
const today = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const whole = v => Number.isInteger(v) && v > 0 ? v : 0;
let memory; // used when the browser won't save anything
function load(){
  let m; try { m = JSON.parse(localStorage.getItem(KEY)) } catch {} m = m && typeof m === 'object' ? m : memory || {};
  m = {last: whole(m.last), streak: whole(m.streak), best: whole(m.best), spare: whole(m.spare), log: Array.isArray(m.log) ? m.log.map(whole).filter(Boolean) : [], stamps: m.stamps && typeof m.stamps === 'object' ? m.stamps : {}, drive: m.drive && Array.isArray(m.drive.picks) ? m.drive : null, seen: m.seen && typeof m.seen === 'object' ? m.seen : {}};
  if (m.last > today() + 1) m.last = today() - 1; // the clock was wrong before, so don't lock anyone out
  return m;
}
function save(m){ memory = m; try { localStorage.setItem(KEY, JSON.stringify(m)) } catch {} dispatchEvent(new Event('waymark')) }
// one spare tire a week: it covers a single missed day
const spareFor = (m, missed) => !m.spare || missed - m.spare >= 7;
function status(){
  const m = load(), t = today(), gap = t - m.last, alive = m.last && (gap <= 1 || (gap === 2 && spareFor(m, t - 1)));
  return {streak: alive ? m.streak : 0, best: m.best, done: m.last >= t, onSpare: !!alive && gap === 2, spareUsed: m.spare, started: m.drive?.day === t && !!m.drive.picks.length, right: m.drive?.day === t ? m.drive.right : 0, stamps: m.stamps, count: Object.keys(m.stamps).length};
}
const picks = day => { const d = load().drive; return d?.day === day ? d.picks : [] };
// saves each answer right away, so nobody gets a second try by reloading. The last one counts the day
function pick(day, answer, ok, of){
  const m = load(); if (m.drive?.day !== day) m.drive = {day, picks: [], right: 0}; if (m.drive.picks.length >= of) return;
  m.drive.picks.push(answer); m.drive.right += ok ? 1 : 0;
  if (m.drive.picks.length === of && day > m.last) {
    const gap = day - m.last, spare = m.last && gap === 2 && spareFor(m, day - 1); if (spare) m.spare = day - 1;
    m.streak = m.last && (gap === 1 || spare) ? m.streak + 1 : 1; m.best = Math.max(m.best, m.streak); m.last = day; m.log = [...new Set([...m.log, day])]; // every day is kept, so the streak can be worked out again later
  }
  save(m);
}
// Weak spots: the last 10 answers for each country, and what was picked instead. Three right in a row clears one
function learn(country, ok, picked){
  const m = load(), s = m.seen[country] ||= {r: [], x: {}}; s.r = [...s.r, ok ? 1 : 0].slice(-10); if (!ok && picked && picked !== country) { const n = (s.x[picked] || 0) + 1; delete s.x[picked]; s.x[picked] = n } save(m);
}
const tried = () => Object.entries(load().seen).filter(([, s]) => Array.isArray(s?.r) && s.r.length).map(([c, s]) => {
  const mixed = Object.entries(s.x || {}).reverse().sort((a, b) => b[1] - a[1]), run = s.r.length - 1 - s.r.lastIndexOf(0);
  return {c, right: s.r.filter(Boolean).length, of: s.r.length, run, weak: s.r.includes(0) && run < 3, mixed: mixed.map(x => x[0]), times: mixed[0]?.[1] || 0};
});
const weak = () => tried().filter(s => s.weak).sort((a, b) => a.right / a.of - b.right / b.of || b.of - a.of);
function stamp(country){ const m = load(); if (m.stamps[country]) return false; m.stamps[country] = today(); save(m); return true }
function level(n = status().count){ const i = LEVELS.findLastIndex(l => n >= l[0]), next = LEVELS[i + 1]; return {name: LEVELS[i][1], from: LEVELS[i][0], next: next?.[1], left: next ? next[0] - n : 0, to: next?.[0]} }
const date = (day, o = {month: 'short', day: 'numeric'}) => new Date(day * 864e5).toLocaleDateString('en-US', {...o, timeZone: 'UTC'});
// the last seven days, drawn as the dashes on a road
function week(){
  const m = load(), t = today(), days = Array.from({length: 7}, (_, i) => t - 6 + i), kind = d => m.log.includes(d) ? 'on' : d === m.spare && m.log.includes(d + 1) ? 'spare' : d === t ? 'now' : 'off';
  return `<span class="week" role="img" aria-label="${days.filter(d => kind(d) === 'on').length} of the last 7 days driven">${days.map(d => `<span data-s="${kind(d)}"><i></i>${date(d, {weekday: 'narrow'})}</span>`).join('')}</span>`;
}
const until = () => { const n = new Date(), m = Math.ceil((new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n) / 6e4), h = Math.round(m / 60); return m < 60 ? `${m} minute${m === 1 ? '' : 's'}` : `${h} hour${h === 1 ? '' : 's'}` };
const days = n => `${n} day streak`;
return {TOTAL, today, status, picks, pick, learn, tried, weak, stamp, level, date, week, until, days, number: day => day - FIRST + 1};
})();
