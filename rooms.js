// Live games: rooms for two, on Firebase's Realtime Database. No screens in here, only the connection. Loaded by practice.js when someone starts or joins a game.
// Nobody signs up: each player is a Firebase guest, deleted once they have no rooms left.
// rooms/<code> = {v, t, m: 'a' against or 't' together, g: five photo numbers, p0, p1: {u: guest, a: road name, on}, at: {0..5: when each place started, 5 is the end}, k0, k1: {place: {o: choice, t}}, next: the next game's code}
window.WaymarkRooms = (() => {
const FB = window.WaymarkFirebase, LIB = 'https://www.gstatic.com/firebasejs/12.7.0/', V = 1, L = 'BCDFGHJKMNPQRSTVWXYZ23456789'; // no vowels, so a code never spells a word, and no lookalikes
const COLORS = ['Red', 'Blue', 'Green', 'Yellow', 'Orange', 'White', 'Silver', 'Golden'], RIDES = ['Van', 'Camper', 'Truck', 'Bus', 'Jeep', 'Scooter', 'Tractor', 'Taxi'], name = a => `${COLORS[a >> 3] || 'Red'} ${RIDES[a & 7]}`;
const fail = code => Object.assign(Error(code), {code}), denied = e => /permission/i.test(e.code + e.message), slow = (p, ms = 10000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(fail('offline')), ms))]);
const store = FB.test ? sessionStorage : localStorage, mine = () => { try { return JSON.parse(store.getItem('waymark-rooms')) || [] } catch { return [] } }, list = v => { try { v.length ? store.setItem('waymark-rooms', JSON.stringify(v)) : store.removeItem('waymark-rooms') } catch {} };
let F, db, au, me, loading, skew = 0, room = null, off = [];
const load = () => loading ||= Promise.all(['app', 'auth', 'database'].map(m => import(`${LIB}firebase-${m}.js`))).then(([a, b, c]) => {
  F = {...a, ...b, ...c}; const app = F.initializeApp({apiKey: FB.key, authDomain: FB.project + '.firebaseapp.com', projectId: FB.project, databaseURL: FB.db + (FB.test ? '/?' + FB.ns.slice(1) : '')}, 'rooms');
  au = F.initializeAuth(app, {persistence: FB.test ? F.browserSessionPersistence : F.browserLocalPersistence}); if (FB.test) F.connectAuthEmulator(au, 'http://127.0.0.1:9099', {disableWarnings: true});
  db = F.getDatabase(app); F.goOffline(db); F.onValue(F.ref(db, '.info/serverTimeOffset'), s => skew = s.val() || 0);
}).catch(e => { loading = null; throw fail('offline') });
async function signIn(){ await load(); await au.authStateReady(); if (!au.currentUser) await slow(F.signInAnonymously(au)); me = au.currentUser.uid; F.goOnline(db) }
const at = p => F.ref(db, p), R = c => 'rooms/' + c, now = () => Date.now() + skew;
const read = async c => { try { return (await slow(F.get(at(R(c))))).val() } catch (e) { throw denied(e) ? fail('full') : fail('offline') } };
const code = () => { let o = ''; while (o.length < 5) for (const v of crypto.getRandomValues(new Uint8Array(8))) if (v < 252 && o.length < 5) o += L[v % 28]; return o };
const seat = r => r?.p0?.u === me ? 0 : r?.p1?.u === me ? 1 : -1;
// Deletes this guest's older rooms. keep: codes still in use
async function tidy(...keep){ for (const c of mine()) if (!keep.includes(c)) { try { await slow(F.remove(at(R(c)))) } catch (e) { if (!denied(e)) continue } list(mine().filter(x => x !== c)) } }
async function create(m, g, a, from){
  await signIn(); tidy(from).catch(() => {});
  for (let i = 0; ; i++) { const c = code(); try { await slow(F.set(at(R(c)), {v: V, t: F.serverTimestamp(), m, g, p0: {u: me, a, on: true}})); list([...mine(), c]); return c } catch (e) { if (i > 2 || !denied(e)) throw denied(e) ? e : fail('offline') } }
}
// Takes the second seat, or goes back to your own
async function join(c, a){
  await signIn(); const r = await read(c); if (!r) throw fail('missing'); if (r.v !== V) throw fail('version'); if (seat(r) >= 0) return r; if (r.p1 || r.at) throw fail('full');
  try { await slow(F.set(at(R(c) + '/p1'), {u: me, a, on: true})) } catch (e) { throw denied(e) ? fail('full') : fail('offline') } list([...mine(), c]); return read(c);
}
// tell gets the room each time it changes, with me: your seat and up: connected. {gone: true} once it's deleted
function follow(c, tell){
  stop(); const my = {c, up: false, last: null, seat: -1}; room = my; const on = () => at(`${R(c)}/p${my.seat}/on`);
  const claim = async () => { if (room !== my || my.seat < 0 || !my.up) return; try { await (my.last?.at?.[5] ? F.onDisconnect(at(R(c))).remove() : F.onDisconnect(on()).set(false)); if (room === my && my.last && !my.last['p' + my.seat].on) await F.set(on(), true) } catch (e) { console.warn('Seat:', e.message) } };
  off.push(F.onValue(at('.info/connected'), s => { my.up = s.val() === true; if (my.up) claim(); if (my.last) tell({...my.last, me: my.seat, up: my.up}) }));
  off.push(F.onValue(at(R(c)), s => {
    const r = s.val(); if (room !== my) return; if (!r || seat(r) < 0) { stop(); return tell({gone: true}) }
    const first = my.seat < 0, end = r.at?.[5] && !my.last?.at?.[5]; my.last = r; my.seat = seat(r); if (first || end || !r['p' + my.seat].on) claim(); tell({...r, me: my.seat, up: my.up});
  }, () => { if (room === my) { stop(); tell({gone: true}) } }));
}
function stop(){ off.splice(0).forEach(f => f()); room = null }
// Going away. Deletes the room, which tells the other player. next: a new game follows, so the old room stays until its link has been read
async function leave(next){
  const c = room?.c; stop(); if (!c || next) return;
  try { await slow(F.onDisconnect(at(R(c))).cancel(), 2000).catch(() => {}); await slow(F.remove(at(R(c)))); list(mine().filter(x => x !== c)) } catch (e) { console.warn('Leave:', e.message) }
  if (!room) await vanish().catch(e => console.warn('Guest:', e.message));
}
async function vanish(){ await tidy(); if (room || mine().length) return; if (au?.currentUser) await F.deleteUser(au.currentUser); me = null; if (!room) F.goOffline(db) }
// For Delete account: takes this device's guest out of every room
async function forget(){ if (!mine().length) return; await signIn(); stop(); await vanish() }
// Opening place i for both. Refused if the other player just did, which is fine
const go = (c, i) => F.set(at(`${R(c)}/at/${i}`), F.serverTimestamp()).catch(e => { if (!denied(e)) throw e });
const pick = (c, n, i, o) => F.set(at(`${R(c)}/k${n}/${i}`), {o, t: F.serverTimestamp()});
const after = async (c, n) => { try { await F.set(at(R(c) + '/next'), n); return n } catch (e) { return (await read(c))?.next || n } };
return {name, names: COLORS.length * RIDES.length, create, join, follow, leave, go, pick, after, now, forget, valid: c => new RegExp(`^[${L}]{5}$`).test(c)};
})();
