// Streak, passport stamps and levels. The browser's copy is always the one being played. account.js can keep a second copy.
// Days are whole numbers made from the player's own calendar date, so a new day starts at their midnight.
window.Waymark = (() => {
const KEY = 'waymark-me', TOTAL = 33, FIRST = Date.UTC(2026, 11, 29) / 864e5; // FIRST is Daily Drive number 1
const LEVELS = [[0, 'Learner'], [5, 'Local'], [15, 'Explorer'], [TOTAL, 'Navigator']];
const today = (d = new Date()) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const whole = v => Number.isInteger(v) && v > 0 ? v : 0;
let memory; // used when the browser won't save anything
const NAME = /^[\p{L} .'’-]{1,40}$/u, named = o => o && typeof o === 'object' ? Object.entries(o).filter(([c]) => NAME.test(c)) : [];
// Every finished day is kept, as "3|Brazil|Japan|...": how many were right, then the answers. Empty for days from before answers were kept.
// The streak, longest streak and spare tire are worked out from the days, so two devices can be joined by putting their days together
const tidyDays = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([d, v]) => whole(+d) && typeof v === 'string' && v.length < 300 && !/[<>&"]/.test(v)));
const tidySeen = o => Object.fromEntries(named(o).filter(([, s]) => Array.isArray(s?.r)).map(([c, s]) => [c, {r: s.r.map(x => x ? 1 : 0).slice(-10), x: Object.fromEntries(named(s.x).map(([k, n]) => [k, whole(n)])), t: whole(s.t)}]));
function count(days){
  const r = {last: 0, streak: 0, best: 0, spare: 0};
  for (const day of Object.keys(days).map(Number).sort((a, b) => a - b)) {
    if (day > today() + 1) break; // from when the clock was wrong
    const gap = day - r.last, spare = r.last && gap === 2 && spareFor(r, day - 1); if (spare) r.spare = day - 1;
    r.streak = r.last && (gap === 1 || spare) ? r.streak + 1 : 1; r.best = Math.max(r.best, r.streak); r.last = day;
  }
  return r;
}
function load(){
  let m; try { m = JSON.parse(localStorage.getItem(KEY)) } catch {} m = m && typeof m === 'object' ? m : memory || {};
  const days = tidyDays(m.days); if (!m.days) { for (const d of Array.isArray(m.log) ? m.log : []) if (whole(d)) days[d] = ''; if (days[m.drive?.day] === '' && Array.isArray(m.drive.picks)) days[m.drive.day] = [m.drive.right, ...m.drive.picks].join('|') }
  const c = count(days); return {...c, best: Math.max(c.best, whole(m.best)), days, stamps: Object.fromEntries(named(m.stamps).filter(([, d]) => whole(d))), drive: m.drive && Array.isArray(m.drive.picks) ? m.drive : null, seen: tidySeen(m.seen)};
}
function save(m){ memory = m; try { localStorage.setItem(KEY, JSON.stringify(m)) } catch {} dispatchEvent(new Event('waymark')) }
// one spare tire a week: it covers a single missed day
const spareFor = (m, missed) => !m.spare || missed - m.spare >= 7;
const answers = (m, day) => m.days[day] ? m.days[day].split('|') : null;
function status(){
  const m = load(), t = today(), gap = t - m.last, alive = m.last && (gap <= 1 || (gap === 2 && spareFor(m, t - 1))), a = answers(m, t);
  return {streak: alive ? m.streak : 0, best: m.best, done: t in m.days, onSpare: !!alive && gap === 2, spareUsed: m.spare, started: m.drive?.day === t && !!m.drive.picks.length, right: a ? +a[0] : m.drive?.day === t ? m.drive.right : 0, stamps: m.stamps, count: Object.keys(m.stamps).length};
}
const picks = day => { const m = load(), a = answers(m, day); return a ? a.slice(1) : m.drive?.day === day ? m.drive.picks : [] };
// saves each answer right away, so nobody gets a second try by reloading. The last one counts the day
function pick(day, answer, ok, of){
  const m = load(); if (day in m.days) return; if (m.drive?.day !== day) m.drive = {day, picks: [], right: 0}; if (m.drive.picks.length >= of) return;
  m.drive.picks.push(answer); m.drive.right += ok ? 1 : 0;
  if (m.drive.picks.length === of) { m.days[day] = [m.drive.right, ...m.drive.picks].join('|'); const c = count(m.days); Object.assign(m, c, {best: Math.max(m.best, c.best)}) }
  save(m);
}

// ---- everything that can follow a player between devices: finished days, stamps, weak spots and best scores. account.js uses these
const SCORES = {easy: 'waymark-practice-easy', hard: 'waymark-practice-hard', rush: 'waymark-rush', quiz: 'waymark-best'};
const score = k => { try { return whole(+localStorage.getItem(SCORES[k])) } catch { return 0 } };
const clean = p => ({days: tidyDays(p?.days), stamps: Object.fromEntries(named(p?.stamps).filter(([, d]) => whole(d))), seen: tidySeen(p?.seen), top: Object.fromEntries([...Object.keys(SCORES), 'streak'].map(k => [k, whole(p?.top?.[k])]))});
const all = () => { const m = load(); return clean({...m, top: {easy: score('easy'), hard: score('hard'), rush: score('rush'), quiz: score('quiz'), streak: m.best}}) };
function put(p){ // a drive that isn't finished stays on this device
  p = clean(p); for (const k in SCORES) try { p.top[k] ? localStorage.setItem(SCORES[k], p.top[k]) : localStorage.removeItem(SCORES[k]) } catch {}
  const c = count(p.days), d = load().drive; save({...c, best: Math.max(c.best, p.top.streak), days: p.days, stamps: p.stamps, seen: p.seen, drive: d && !(d.day in p.days) && d.picks.length < 5 ? d : null});
}
// Two copies together. Days: a's copy wins. Stamps: the earliest date. Weak spots: the newest. Scores: the highest
function join(a, b){
  a = clean(a); b = clean(b); const o = {days: {...b.days}, stamps: {...b.stamps}, seen: {...b.seen}, top: {}};
  for (const d in a.days) if (a.days[d] || !o.days[d]) o.days[d] = a.days[d]; for (const c in a.stamps) o.stamps[c] = Math.min(a.stamps[c], o.stamps[c] || Infinity);
  for (const c in a.seen) if (!o.seen[c] || a.seen[c].t >= o.seen[c].t) o.seen[c] = a.seen[c]; for (const k in a.top) o.top[k] = Math.max(a.top[k], b.top[k]); return o;
}
// What a has that b doesn't
function minus(a, b){
  a = clean(a); b = clean(b); const not = (x, f) => Object.fromEntries(Object.entries(x).filter(([k, v]) => f(k, v)));
  return {days: not(a.days, d => !(d in b.days)), stamps: not(a.stamps, c => !b.stamps[c]), seen: not(a.seen, (c, s) => !b.seen[c] || s.t > b.seen[c].t), top: Object.fromEntries(Object.entries(a.top).map(([k, v]) => [k, v > b.top[k] ? v : 0]))};
}
const any = p => !!(Object.keys(p.days).length || Object.keys(p.stamps).length || Object.keys(p.seen).length || Object.values(p.top).some(Boolean));
const flat = p => { const s = o => o && typeof o === 'object' && !Array.isArray(o) ? Object.keys(o).sort().map(k => [k, s(o[k])]) : o; return JSON.stringify(s(clean(p))) };
// Deleting progress keeps today's finished drive, so nobody can play a day twice
const wiped = () => { const m = load(), t = today(); return clean({days: t in m.days ? {[t]: m.days[t]} : {}}) };

// Weak spots: the last 10 answers for each country, and what was picked instead. Three right in a row clears one
function learn(country, ok, picked){
  const m = load(), s = m.seen[country] ||= {r: [], x: {}}; s.t = Date.now(); s.r = [...s.r, ok ? 1 : 0].slice(-10); if (!ok && picked && picked !== country) { const n = (s.x[picked] || 0) + 1; delete s.x[picked]; s.x[picked] = n } save(m);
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
  const m = load(), t = today(), days = Array.from({length: 7}, (_, i) => t - 6 + i), kind = d => d in m.days ? 'on' : d === m.spare && d + 1 in m.days ? 'spare' : d === t ? 'now' : 'off';
  return `<span class="week" role="img" aria-label="${days.filter(d => kind(d) === 'on').length} of the last 7 days driven">${days.map(d => `<span data-s="${kind(d)}"><i></i>${date(d, {weekday: 'narrow'})}</span>`).join('')}</span>`;
}
const until = () => { const n = new Date(), m = Math.ceil((new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1) - n) / 6e4), h = Math.round(m / 60); return m < 60 ? `${m} minute${m === 1 ? '' : 's'}` : `${h} hour${h === 1 ? '' : 's'}` };
const days = n => `${n} day streak`;
return {all, put, join, minus, any, flat, wiped, TOTAL, today, status, picks, pick, learn, tried, weak, stamp, level, date, week, until, days, number: day => day - FIRST + 1};
})();
