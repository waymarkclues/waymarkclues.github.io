// Optional accounts, so progress follows a player between devices. Built like Snugdle's: the browser's copy is always the one being played, and the account is a second copy.
// Only the sign-in window uses Firebase's library, and nothing from Google loads before the age question or a tap on Sign in. Only the email is asked for, never the name or photo.
// saves/<id> = {r: times saved, w: times wiped, p: progress}. Only its owner can open it. The rules refuse a save unless r goes up by one, so two devices can't overwrite each other.
window.WaymarkAccount = (() => {
const FB = window.WaymarkFirebase, ME = window.Waymark, LIB = 'https://www.gstatic.com/firebasejs/12.7.0/';
const get = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } }, set = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k) } catch {} };
let me = get('waymark-account'), syn = get('waymark-sync'), aside = get('waymark-aside'), token = '', until = 0, joining = false, state = '', syncAt = 0, line = Promise.resolve();
// syn = {id, w, p}: what this device knows is in the account. aside = {p, ask}: this device's progress from before signing in, until the player says what to do with it
const mark = v => set('waymark-sync', syn = v), keep = v => set('waymark-aside', aside = v), who = v => { me = v; token = ''; set('waymark-account', v) };
const fail = code => Object.assign(Error(code), {code}), tell = () => dispatchEvent(new Event('waymark-account'));
async function call(url, o = {}){ const r = await fetch(url, {...o, signal: AbortSignal.timeout(10000)}), j = await r.json().catch(() => null); if (!r.ok) throw Object.assign(Error(j?.error?.message || j?.error || 'HTTP ' + r.status), {status: r.status}); return j }
const post = o => ({method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(o)});

// ---- signing in
let google, loading;
// Loaded ahead of the tap: browsers block the Google window if it opens too long after one. OAuthProvider, because GoogleAuthProvider also asks for the name and photo
const ready = () => FB.test ? Promise.resolve() : loading ||= Promise.all([import(LIB + 'firebase-app.js'), import(LIB + 'firebase-auth.js')]).then(([{initializeApp}, f]) => {
  const au = f.initializeAuth(initializeApp({apiKey: FB.key, authDomain: FB.project + '.firebaseapp.com', projectId: FB.project}, 'account'), {persistence: f.inMemoryPersistence, popupRedirectResolver: f.browserPopupRedirectResolver}), p = new f.OAuthProvider('google.com'); p.addScope('email'); p.setCustomParameters({prompt: 'select_account'});
  google = async () => { const {user} = await f.signInWithPopup(au, p), t = await user.getIdTokenResult(); return {id: user.uid, r: user.refreshToken, token: t.token, until: Date.parse(t.expirationTime) - 120000} };
}).catch(e => { loading = null; throw e });
async function pretend(){ const j = await call(`${FB.ids}accounts:signInWithIdp?key=local`, post({postBody: 'providerId=google.com&id_token=' + encodeURIComponent(JSON.stringify({sub: FB.test, email: FB.test + '@example.com', email_verified: true})), requestUri: 'http://localhost', returnSecureToken: true})); return {id: j.localId, r: j.refreshToken, token: j.idToken, until: Date.now() + 3e6} }
const signIn = async () => { if (FB.test) return pretend(); if (!google) await ready(); return google() };
async function auth(){
  if (!me) throw fail('signed-out'); if (token && Date.now() < until) return token;
  try { const id = me.id, j = await call(`${FB.tokens}token?key=${FB.key}`, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(me.r)}); if (me?.id !== id) throw fail('signed-out'); who({id, r: j.refresh_token}); token = j.id_token; until = Date.now() + (j.expires_in - 120) * 1000; return token }
  catch (e) { if (e.status !== 400) throw e; lost() }
}
// The account is gone. What's on this device stays
function lost(){ who(null); mark(null); set('waymark-age', null); back(); throw fail('signed-out') }
const at = async (id, o) => call(`${FB.db}/saves/${id}.json?auth=${await auth()}${FB.ns}`, o);
const write = (id, old, w, p) => at(id, {method: 'PUT', body: JSON.stringify({r: (old?.r || 0) + 1, w, p: JSON.stringify(p)})});
const unpack = s => { try { return JSON.parse(s.p) } catch { return {} } };
const erase = async t => call(`${FB.ids}accounts:delete?key=${FB.key}`, post({idToken: t}));
// If another device saved in the meantime, the write is refused: read again and try once more
const twice = async go => { try { return await go() } catch (e) { if (e.status !== 401 || !me) throw e; return go() } };

// ---- joining this device's progress with the account's
// Progress this device knew was in the account, but was deleted on another device or belongs to someone else's account, is dropped first
const local = (id, w) => syn && (syn.id !== id || syn.w !== w) ? ME.minus(ME.all(), syn.p) : ME.all();
const joinUp = () => twice(async () => {
  const id = me.id, s = await at(id); if (!s && syn?.id === id) lost(); // deleted on another device, so don't make it again
  const w = s?.w || 0, theirs = s ? unpack(s) : {}, p = ME.join(theirs, local(id, w));
  if (me?.id !== id) throw fail('signed-out'); if (!s || ME.flat(p) !== ME.flat(theirs)) await write(id, s, w, p); if (me?.id !== id) throw fail('signed-out');
  const now = ME.join(p, local(id, w)); mark({id, w, p}); if (ME.flat(now) !== ME.flat(ME.all())) ME.put(now); // includes anything played while this was saving
});
function sync(){
  if (!FB.on || !me || may() !== 1 || joining) return line; syncAt = Date.now();
  return line = line.then(async () => { if (!me) return; try { await joinUp(); state = 'saved' } catch (e) { console.warn('Account:', e.message); state = me ? 'offline' : '' } tell() });
}
function back(){ if (!aside) return false; const p = aside.p; keep(null); ME.put(ME.join(ME.all(), p)); return true }
// What this device had that the account doesn't
const extra = () => { if (!aside) return null; const p = ME.minus(aside.p, ME.all()); return ME.any(p) ? p : null };

// Accounts are for 13 and up. The birth date is never kept or sent. 1: may have an account. 0: too young, remembered for a day so the answer can't just be changed. null: not asked yet
const may = () => { const v = get('waymark-age'); return v === 1 ? 1 : v && Date.now() < v ? 0 : null };
const born = (month, year) => { const n = new Date(), ok = (n.getFullYear() - year) * 12 + n.getMonth() - month > 156; set('waymark-age', ok ? 1 : Date.now() + 864e5); return ok };

// make: sign up. Without it, only accounts that already exist open, and a Google login without one is deleted again
async function enter(make){
  joining = true; let made = false;
  try {
    const u = await signIn(), s = await call(`${FB.db}/saves/${u.id}.json?auth=${u.token}${FB.ns}`);
    if (!s && !make) { await erase(u.token).catch(e => console.warn('Unused sign-in:', e.message)); throw fail('no-account') }
    await line; const had = ME.all(); who({id: u.id, r: u.r}); token = u.token; until = u.until; made = !s; set('waymark-age', 1);
    if (ME.any(had)) { keep({p: had, ask: 1}); ME.put({}) }
  } finally { joining = false }
  await sync(); return made;
}
const add = async () => { if (!aside) return; ME.put(ME.join(ME.all(), aside.p)); keep(null); await sync(); };
const apart = () => { if (aside) keep({p: aside.p}) };
// Saves first, then clears the account's progress from this device. Anything that couldn't be saved stays here
async function signOut(){
  await sync(); await line; const left = me ? ME.minus(ME.all(), syn?.id === me.id ? syn.p : {}) : ME.all(), some = ME.any(left);
  who(null); mark(null); set('waymark-age', null); ME.put(left); const was = back(); state = ''; tell(); return {left: some, back: was};
}
// Deletes progress on every device. The others see the new w and drop theirs
async function wipe(){
  const p = ME.wiped(); if (!me) return ME.put(p); await line;
  await twice(async () => { const id = me.id, s = await at(id); if (!s) lost(); const w = (s?.w || 0) + 1; await write(id, s, w, p); mark({id, w, p}); ME.put(p) });
}
// Always confirmed with a fresh Google sign-in, which Firebase asks for too. The copy on this device stays
async function remove(){
  const u = await signIn(); if (u.id !== me?.id) throw fail('other-account'); await line; joining = true;
  try { who({id: u.id, r: u.r}); token = u.token; until = u.until; await at(u.id, {method: 'DELETE'}); await erase(u.token) } finally { joining = false }
  who(null); mark(null); set('waymark-age', null); back(); state = ''; tell();
}
let soon; addEventListener('waymark', () => { if (!me) return; clearTimeout(soon); soon = setTimeout(() => { if (me && (syn?.id !== me.id || ME.flat(ME.all()) !== ME.flat(syn.p))) sync() }, 3000) });
addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - syncAt > 6e4) sync() });
return {on: FB.on, ready, may, born, enter, sync, add, apart, extra, signOut, wipe, remove, get in(){ return !!me }, get state(){ return state }, get ask(){ return !!aside?.ask && !!extra() }, get kept(){ return !!aside }};
})();
