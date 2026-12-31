// Road Trip (called Practice before Dec 30, 2026): stand in a real place and guess where it is. Easy = four countries, Hard = a pin on the map.
// Places are in places.json (made by scripts/practice/build.py), the map is map.json (Natural Earth, public domain).
window.Practice = async (root, clues) => {
const [PLACES, MAP] = await Promise.all(['places.json', 'map.json'].map(f => fetch(f).then(r => { if (!r.ok) throw Error(f); return r.json() })));
const WHY = await fetch('why.json').then(r => r.ok ? r.json() : {}).catch(() => ({})); // clues for each photo, by its Panoramax id: name, why it helps, where it is in the photo
const ROUNDS = 5, MAX = {easy: 1000, hard: 5000}, ME = window.Waymark;
// wrong answers for Easy: countries that really look alike
const LIKE = {'France': 'Belgium,Switzerland,Italy,Spain,Portugal', 'Germany': 'Austria,Netherlands,Czechia,Poland,Denmark', 'Spain': 'Portugal,Italy,Greece,France,Mexico', 'Italy': 'Spain,Greece,Croatia,France,Portugal',
'United Kingdom': 'Ireland,Australia,New Zealand,Belgium,Netherlands', 'Ireland': 'United Kingdom,New Zealand,Australia,Norway,Netherlands', 'Norway': 'Sweden,Finland,Iceland,Switzerland,Canada', 'Sweden': 'Norway,Finland,Denmark,Estonia,Poland',
'Finland': 'Sweden,Norway,Estonia,Latvia,Canada', 'Poland': 'Czechia,Slovakia,Lithuania,Germany,Ukraine', 'Romania': 'Bulgaria,Hungary,Serbia,Moldova,Ukraine', 'Serbia': 'Romania,Bulgaria,Croatia,Hungary,North Macedonia',
'Hungary': 'Romania,Slovakia,Austria,Serbia,Czechia', 'Czechia': 'Slovakia,Poland,Austria,Hungary,Germany', 'Switzerland': 'Austria,Germany,France,Italy,Slovenia', 'Netherlands': 'Belgium,Denmark,Germany,United Kingdom,Sweden',
'Belgium': 'Netherlands,France,Luxembourg,Germany,Switzerland', 'Portugal': 'Spain,Brazil,Italy,France,Greece', 'Greece': 'Turkey,Albania,Italy,Bulgaria,Spain', 'Turkey': 'Greece,Bulgaria,Romania,Israel,Albania',
'Ukraine': 'Poland,Romania,Russia,Lithuania,Bulgaria', 'Iceland': 'Norway,Faroe Islands,Greenland,Chile,New Zealand', 'United States': 'Canada,Australia,Mexico,Argentina,New Zealand', 'Canada': 'United States,Australia,Sweden,New Zealand,Norway',
'Mexico': 'Guatemala,Colombia,Peru,Spain,Brazil', 'Brazil': 'Colombia,Argentina,Uruguay,Portugal,Mexico', 'Argentina': 'Uruguay,Chile,Brazil,Spain,South Africa', 'Peru': 'Bolivia,Ecuador,Colombia,Mexico,Guatemala',
'Japan': 'South Korea,Taiwan,Thailand,Malaysia,Singapore', 'Taiwan': 'Japan,South Korea,Malaysia,Thailand,Philippines', 'Philippines': 'Indonesia,Malaysia,Thailand,Taiwan,Vietnam', 'India': 'Sri Lanka,Bangladesh,Thailand,Philippines,Malaysia',
'Australia': 'New Zealand,South Africa,United Kingdom,United States,Ireland', 'New Zealand': 'Australia,United Kingdom,Ireland,South Africa,Canada', 'South Africa': 'Australia,Botswana,Spain,Argentina,Portugal', 'Morocco': 'Tunisia,Spain,Turkey,Jordan,Senegal'};
const shuffle = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = n => Math.round(n).toLocaleString('en-US');
const $ = s => root.querySelector(s), store = {get: m => { try { return +localStorage.getItem('waymark-practice-' + m) || 0 } catch { return 0 } }, set: (m, v) => { try { localStorage.setItem('waymark-practice-' + m, v) } catch {} }};
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- look around: a 360° photo drawn with WebGL
function viewer(box){
  const cv = box.querySelector('canvas'), gl = cv.getContext('webgl', {antialias: false}), msg = box.querySelector('.wait'); let yaw = 0, pitch = 0, fov = 85, img, prog, U, raf, turn = 0, dead, go = 0, mark = null; const ring = box.querySelector('.ring');
  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  const FS = 'precision highp float;varying vec2 v;uniform sampler2D t;uniform vec4 c;void main(){vec3 d=normalize(vec3(v.x*c.z*c.w,v.y*c.z,1.));float s=sin(c.y),k=cos(c.y);d=vec3(d.x,d.y*k+d.z*s,d.z*k-d.y*s);float l=atan(d.x,d.z)+c.x;gl_FragColor=texture2D(t,vec2(fract(l/6.2831853+.5),.5-asin(clamp(d.y,-1.,1.))/3.1415927));}';
  function init(){
    prog = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(prog, o) }
    gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); U = gl.getUniformLocation(prog, 'c');
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  }
  function upload(){
    let src = img; const m = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    if (img.naturalWidth > m) { src = document.createElement('canvas'); src.width = m; src.height = m / 2; src.getContext('2d').drawImage(img, 0, 0, m, m / 2) }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
  }
  function draw(){
    raf = 0; if (!img || dead || !gl) return; const r = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r); if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h }
    gl.viewport(0, 0, w, h); const rad = Math.PI / 180, asp = w / h, tall = Math.tan(fov * rad / 2) / Math.max(asp, 1); gl.uniform4f(U, yaw * rad, pitch * rad, tall, asp); gl.drawArrays(gl.TRIANGLES, 0, 3);
    ring.hidden = !mark; if (mark) { const a = (mark[0] - .5) * 2 * Math.PI - yaw * rad, b = (.5 - mark[1]) * Math.PI, s = Math.sin(pitch * rad), k = Math.cos(pitch * rad), Z = Math.cos(b) * Math.cos(a), z = Z * k + Math.sin(b) * s, x = Math.cos(b) * Math.sin(a) / z / (tall * asp), y = (Math.sin(b) * k - Z * s) / z / tall; if (z <= 0) ring.hidden = true; else ring.style.transform = `translate(${(x + 1) / 2 * cv.clientWidth}px,${(1 - y) / 2 * cv.clientHeight}px)` }
    if (turn) { yaw += .06; ask() }
    if (go) { const t = clamp((performance.now() - go.at) / 700, 0, 1), e = 1 - (1 - t) ** 3; yaw = go.yaw + go.dy * e; pitch = go.pitch + go.dp * e; fov = go.fov + (62 - go.fov) * e; if (t === 1) go = 0; ask() }
  }
  const ask = () => { if (!raf) raf = requestAnimationFrame(draw) }, look = (dy, dp) => { turn = go = 0; yaw += dy; pitch = clamp(pitch + dp, -50, 85); ask() }, zoom = f => { turn = go = 0; fov = clamp(fov * f, 30, 110); ask() };
  if (gl) { init(); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = 1 }); cv.addEventListener('webglcontextrestored', () => { dead = 0; init(); if (img) upload(); ask() }) }
  drag(cv, (dx, dy) => { const k = fov / Math.max(cv.clientWidth, cv.clientHeight); look(-dx * k, dy * k) }, f => zoom(1 / f));
  cv.addEventListener('keydown', e => { const k = {ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 6], ArrowDown: [0, -6]}[e.key]; if (k) look(...k); else if (e.key === '+' || e.key === '=') zoom(.85); else if (e.key === '-') zoom(1.18); else return; e.preventDefault() });
  new ResizeObserver(ask).observe(cv); let want;
  return {zoom, show(pl){
    want = pl.f; img = mark = null; go = 0; ring.hidden = true; yaw = pl.y || 0; pitch = 0; fov = 85; box.classList.add('loading'); msg.textContent = gl ? 'Loading the place…' : 'This browser can’t show 360° photos. Try another one.'; if (!gl) return;
    const i = new Image(); i.onload = () => { if (want !== pl.f) return; img = i; upload(); turn = !still && !mark; if (go) go.at = performance.now(); box.classList.remove('loading'); ask() }; i.onerror = () => { if (want === pl.f) msg.innerHTML = 'That photo didn’t load. <button data-p="reload">Try again</button>' }; i.src = 'practice/' + pl.f;
  }, pause(){ turn = 0 }, face(x, y){ // turn to a clue and circle it
    turn = 0; mark = [x, y]; const to = (x - .5) * 360; go = {at: performance.now() - (still ? 1e4 : 0), yaw, pitch, fov, dy: ((to - yaw) % 360 + 540) % 360 - 180, dp: clamp((.5 - y) * 180, -50, 85) - pitch}; ask();
  }, get state(){ return {yaw, pitch, fov, ready: !!img} }};
}

// one finger or mouse drags, two fingers or the wheel zoom. tap(x, y) fires when nothing was dragged
function drag(el, move, zoom, tap){
  const P = new Map(); let gone = 0, multi = 0; const at = e => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }, gap = () => { const [a, b] = [...P.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) };
  el.addEventListener('pointerdown', e => { if (e.button) return; if (!P.size) { gone = 0; multi = 0 } P.set(e.pointerId, at(e)); if (P.size > 1) multi = 1; try { el.setPointerCapture(e.pointerId) } catch {} });
  el.addEventListener('pointermove', e => {
    const o = P.get(e.pointerId); if (!o) return; const n = at(e), dx = n[0] - o[0], dy = n[1] - o[1];
    if (P.size === 2) { const g = gap(); P.set(e.pointerId, n); const [a, b] = [...P.values()]; zoom(gap() / (g || 1), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); move(dx / 2, dy / 2) }
    else { P.set(e.pointerId, n); gone += Math.hypot(dx, dy); if (!tap || gone > 6) move(dx, dy) }
  });
  const end = e => { const o = P.get(e.pointerId); P.delete(e.pointerId); if (o && tap && e.type === 'pointerup' && !P.size && !multi && gone <= 6) tap(...o) };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), ...at(e)) }, {passive: false});
}

// ---- the world map, drawn from map.json. Positions are 0..1 on a Mercator square
const toXY = ([lon, lat]) => [(lon + 180) / 360, .5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / (2 * Math.PI)];
const toLL = ([x, y]) => [x * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI];
const km = (a, b) => { const r = Math.PI / 180, s = Math.sin((b[1] - a[1]) * r / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin((b[0] - a[0]) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(s))) };
let LAND; const land = () => LAND ||= MAP.c.map(([name, x, y, rank, rings]) => { const p = new Path2D(); for (const r of rings) { let a = r[0], b = r[1]; p.moveTo(a / MAP.n, b / MAP.n); for (let i = 2; i < r.length; i += 2) p.lineTo((a += r[i]) / MAP.n, (b += r[i + 1]) / MAP.n); p.closePath() } return {name, x: x / MAP.n, y: y / MAP.n, rank, p} });
function chart(cv, onpin, busy){
  const c = cv.getContext('2d'); let S = 0, cx = .5, cy = .4, raf, pin, goal, lock = 0, W = 0;
  // the same part of the world stays in view when the map grows or shrinks
  const size = () => { const w = cv.clientWidth; if (w && w !== W) { if (W) S *= w / W; W = w } return [w, cv.clientHeight] }, min = () => size()[0];
  const fix = () => { const [w, h] = size(); S = clamp(S, min(), 60000); cx = clamp(cx, w / 2 / S, 1 - w / 2 / S); cy = clamp(cy, Math.min(.5, .02 + h / 2 / S), Math.max(.5, .86 - h / 2 / S)) };
  const px = p => { const [w, h] = size(); return [(p[0] - cx) * S + w / 2, (p[1] - cy) * S + h / 2] };
  const ask = () => { if (!raf) raf = requestAnimationFrame(draw) };
  function dot(p, color){ const [x, y] = px(p); c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x - 5, y - 11, x - 13, y - 15, x - 13, y - 25); c.arc(x, y - 25, 13, Math.PI, 0); c.bezierCurveTo(x + 13, y - 15, x + 5, y - 11, x, y); c.fillStyle = color; c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.stroke(); c.beginPath(); c.arc(x, y - 25, 4.5, 0, 7); c.fillStyle = '#fff'; c.fill() }
  function draw(){
    raf = 0; const [w, h] = size(); if (!w || !h) return; const r = Math.min(devicePixelRatio || 1, 2); if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r) }
    fix(); c.setTransform(r, 0, 0, r, 0, 0); c.fillStyle = '#a9d3ea'; c.fillRect(0, 0, w, h); c.setTransform(r * S, 0, 0, r * S, r * (w / 2 - cx * S), r * (h / 2 - cy * S)); c.fillStyle = '#f3f1e4'; c.strokeStyle = '#7f9a89'; c.lineWidth = 1 / S; c.lineJoin = 'round';
    for (const l of land()) { c.fill(l.p, 'evenodd'); c.stroke(l.p) }
    c.setTransform(r, 0, 0, r, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 13px Overpass,system-ui,sans-serif'; c.lineWidth = 3; c.strokeStyle = '#f3f1e4'; c.fillStyle = '#33463c'; const used = [], z = Math.log2(S / 700);
    if (w > 300) for (const l of [...land()].sort((a, b) => a.rank - b.rank)) { if (l.rank > Math.max(2, 2.4 + z * 1.5)) continue; const [x, y] = px([l.x, l.y]); if (x < -40 || y < 0 || x > w + 40 || y > h) continue; const t = c.measureText(l.name).width / 2 + 5; if (used.some(u => Math.abs(u[0] - x) < u[2] + t && Math.abs(u[1] - y) < 17)) continue; used.push([x, y, t]); c.strokeText(l.name, x, y); c.fillText(l.name, x, y) }
    if (pin && goal) { const a = px(pin), b = px(goal); c.setLineDash([7, 6]); c.lineWidth = 3; c.strokeStyle = '#14211b'; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.setLineDash([]) }
    if (pin) dot(pin, '#e8452a'); if (goal) dot(goal, '#0e5a3d');
    if (document.activeElement === cv && cv.matches(':focus-visible') && !lock) { c.lineWidth = 2; c.strokeStyle = '#14211b'; c.beginPath(); c.moveTo(w / 2 - 12, h / 2); c.lineTo(w / 2 + 12, h / 2); c.moveTo(w / 2, h / 2 - 12); c.lineTo(w / 2, h / 2 + 12); c.stroke() }
  }
  const move = (dx, dy) => { cx -= dx / S; cy -= dy / S; ask() }, zoom = (f, x, y) => { const [w, h] = size(), ox = (x ?? w / 2) - w / 2, oy = (y ?? h / 2) - h / 2, o = S; S = clamp(S * f, min(), 60000); cx += ox / o - ox / S; cy += oy / o - oy / S; ask() };
  const put = (x, y) => { if (lock || busy()) return; const [w, h] = size(); fix(); pin = [clamp(cx + (x - w / 2) / S, 0, 1), clamp(cy + (y - h / 2) / S, .02, .86)]; ask(); onpin(toLL(pin)) };
  drag(cv, move, zoom, put);
  cv.addEventListener('keydown', e => { const k = {ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40]}[e.key], [w, h] = size(); if (k) move(...k); else if (e.key === '+' || e.key === '=') zoom(1.4); else if (e.key === '-') zoom(1 / 1.4); else if (e.key === 'Enter' || e.key === ' ') put(w / 2, h / 2); else return; e.preventDefault() });
  cv.addEventListener('focus', ask); cv.addEventListener('blur', ask); new ResizeObserver(ask).observe(cv); document.fonts?.ready.then(ask); ask();
  return {zoom, reset(){ pin = goal = null; lock = 0; S = 0; cx = .5; cy = .4; ask() }, reveal(ll){
    goal = toXY(ll); lock = 1; const [w, h] = size(), dx = Math.abs(goal[0] - pin[0]), dy = Math.abs(goal[1] - pin[1]); S = clamp(Math.min((w - 90) / Math.max(dx, 1e-6), (h - 120) / Math.max(dy, 1e-6)), min(), 9000); cx = (goal[0] + pin[0]) / 2; cy = (goal[1] + pin[1]) / 2 - 12 / S; ask();
  }, px: ll => px(toXY(ll))};
}

// ---- Daily Drive: the same five places for everyone. Every photo comes up once before any comes back
const dice = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
function dailyList(day){
  const pool = PLACES.filter(p => !p.from || day >= p.from); // new photos join on their from day, so no drive changes halfway through a day
  const n = Math.floor(pool.length / ROUNDS), r = dice(Math.floor(day / n)), all = shuffle([...pool].sort((a, b) => a.f < b.f ? -1 : 1), r), sets = Array.from({length: n}, () => []), fits = (s, p) => s.length < ROUNDS && !s.some(q => q.c === p.c);
  for (const p of all) sets.find(s => fits(s, p))?.push(p);
  const s = sets[day % n]; for (const p of all) if (fits(s, p)) s.push(p); return s;
}
// is the pin inside the country?
const pen = document.createElement('canvas').getContext('2d'), inside = (name, ll) => { const l = land().find(l => l.name === name), [x, y] = toXY(ll); return !!l && pen.isPointInPath(l.p, x, y, 'evenodd') };
function stamped(country){
  const before = ME.level().name; if (!ME.stamp(country)) return ''; const now = ME.level().name;
  $('.spot').insertAdjacentHTML('beforeend', `<div class="thump" aria-hidden="true"><span class="stamp">${ME.art(country)}<b>${country}</b>${ME.date(ME.today())}</span></div>`);
  return ` New stamp!${now !== before ? ` You’re now ${now === 'Explorer' ? 'an' : 'a'} ${now}.` : ''}`;
}

// ---- the game
let G, V, M;
const credit = p => `Photo: ${p.w}, <a href="${p.lu}">${p.l}</a>, <a href="https://api.panoramax.xyz/#focus=pic&pic=${p.id}">Panoramax</a> (edited)`;
const why = p => WHY[p.id] ? `<div class="why"><b>Why?</b>${WHY[p.id].map(([t], i) => `<button data-w="${i}" aria-pressed="false">${t}</button>`).join('')}</div><p id="p-w">Tap a clue to see it in the photo.</p>` : '';
function show(i){
  const [, text, x, y] = WHY[G.list[G.at].id][i]; $('#p-w').textContent = text; root.querySelectorAll('[data-w]').forEach((b, j) => { b.setAttribute('aria-pressed', i === j); if (i === j) b.parentNode.scrollTo({left: i ? b.offsetLeft - b.parentNode.offsetLeft - 60 : 0, behavior: still ? 'auto' : 'smooth'}) }); $('.map')?.classList.remove('big'); $('.tip')?.remove(); V.face(x, y);
}
const hint = p => { if (WHY[p.id]) return why(p); const c = clues.find(c => c[3] === p.c || c[3].split(' or ').includes(p.c)); return c ? `<p>From the cheat sheet: ${c[2]}. Think ${c[3]}.</p>` : '' };
// Weak spots: Easy, but with the countries this player gets wrong and the ones they pick instead
function weakRow(){
  const w = ME.weak().filter(s => PLACES.some(p => p.c === s.c)), a = w[0], many = w.length === 1 ? 'One country to work on.' : `${w.length} countries to work on.`;
  const say = !ME.tried().length ? 'Play a few places first. The countries you get wrong show up here.' : !a ? 'Nothing to fix right now. Keep playing.' : a.mixed[0] ? `You ${a.times > 1 ? 'keep picking' : 'picked'} ${a.mixed[0]} when it’s ${a.c}. ${many}` : `${a.c} is a tricky one for you. ${many}`;
  return `<button class="drive weak" data-p="weak" ${a ? '' : 'disabled'}><span><b>Weak Spots</b>${say}</span>${a ? '<span class="btn go">Fix them</span>' : ''}</button>`;
}
const lastPhoto = {};
function weakList(){
  const w = ME.weak(), want = [...new Set([...w.map(s => s.c), ...w.flatMap(s => s.mixed.slice(0, 1)), ...shuffle(PLACES).map(p => p.c)])];
  const one = c => { const all = shuffle(PLACES.filter(p => p.c === c)), p = all.find(p => p.f !== lastPhoto[c]) || all[0]; if (p) lastPhoto[c] = p.f; return p };
  const list = []; for (const c of want) { if (list.length === ROUNDS) break; const p = one(c); if (p) list.push(p) } return shuffle(list);
}
// what they mix this country up with goes first, so they have to tell the two apart
const rivals = c => { const all = ME.tried(); return [...new Set([...(all.find(s => s.c === c)?.mixed.slice(0, 2) || []), ...all.filter(s => s.weak && s.mixed[0] === c).map(s => s.c)])].filter(x => x !== c).slice(0, 3) };
function menu(){
  G = V = M = null; const b = m => store.get(m) ? `Your best: ${num(store.get(m))}` : 'No score yet';
  const d = ME.status(), say = d.done ? `Done today: ${d.right} out of ${ROUNDS}. Next one in ${ME.until()}.` : d.started ? 'You’re partway through. Finish today’s drive.' : d.onSpare ? `Drive today and your spare tire saves your ${ME.days(d.streak)}.` : d.streak ? `Drive today to keep your ${ME.days(d.streak)}.` : 'Same 5 places for everyone today. One try each.';
  root.innerHTML = `<div class="modes"><button class="drive" data-p="daily"><span><b>Daily Drive</b>${say}</span>${ME.week()}<span class="btn go">${d.done ? 'See result' : d.started ? 'Keep going' : 'Start'}</span></button><button class="sign" data-p="easy"><svg viewBox="0 0 240 130" aria-hidden="true">${[[6, 8], [124, 8], [6, 70], [124, 70]].map(([x, y], i) => `<g ${i === 1 ? 'class="hop"' : ''}><rect x="${x}" y="${y}" width="110" height="52" rx="9" fill="${i === 1 ? '#ffc53d' : '#fff'}" ${i === 1 ? '' : 'opacity=".22"'}/>${i === 1 ? '<path d="m164 34 11 11 20-22" fill="none" stroke="#14211b" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>' : ''}</g>`).join('')}</svg><b>Easy</b><span>Pick from four countries</span><small>${b('easy')}</small></button><button class="sign" data-p="hard"><svg viewBox="0 0 240 130" aria-hidden="true"><path d="m8 34 72-22 80 22 72-22v84l-72 22-80-22-72 22Z" fill="#fff" opacity=".22"/><path d="M80 12v84m80-62v84" stroke="#fff" stroke-width="3" opacity=".45"/><path class="hop" d="M122 92c-6-14-26-26-26-46a26 26 0 0 1 52 0c0 20-20 32-26 46Zm0-37a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z" fill="#ffc53d"/></svg><b>Hard</b><span>Drop a pin on the map. Closer is better.</span><small>${b('hard')}</small></button>${weakRow()}</div>`;
}
function begin(kind){
  const day = kind === 'daily' ? ME.today() : 0, weak = kind === 'weak', mode = day || weak ? 'easy' : kind, seen = new Set(), list = shuffle(PLACES).filter(p => !seen.has(p.c) && seen.add(p.c)).slice(0, ROUNDS);
  G = {mode, day, at: 0, score: 0, log: [], list: day ? dailyList(day) : weak ? weakList() : list, weak: weak && ME.weak().map(s => s.c)};
  if (day) for (const a of ME.picks(day)) { const p = G.list[G.at++], points = +(a === p.c); G.score += points; G.log.push({p, points}) } // carry on where they left off
  if (history.state?.game) history.replaceState({game: 1}, ''); else history.pushState({game: 1}, ''); was = location.hash;
  if (G.at >= ROUNDS) return finish();
  root.innerHTML = `<div class="bar"><button data-p="back">Back</button><p class="count"><span id="p-n" tabindex="-1"></span><span id="p-s"></span></p></div><div class="track"><i id="p-t"></i></div>
    <div class="spot ${mode}"><div class="pano loading"><canvas tabindex="0" role="img" aria-label="A real place. Drag or use the arrow keys to look around."></canvas><p class="wait"></p><i class="ring" hidden></i><div class="zoom"><button data-p="in" aria-label="Zoom in">+</button><button data-p="out" aria-label="Zoom out">−</button></div><p class="tip">Drag to look around</p></div>
    ${mode === 'hard' ? '<div class="map"><div class="chart"><canvas tabindex="0" role="application" aria-label="World map. Tap to drop your pin. With a keyboard, use the arrow keys to move, plus and minus to zoom, and Enter to drop the pin."></canvas><div class="zoom"><button data-p="min" aria-label="Zoom map in">+</button><button data-p="mout" aria-label="Zoom map out">−</button><button data-p="small" class="less" aria-label="Make the map smaller">↘</button></div></div><div id="p-a"></div></div>' : ''}</div>${mode === 'easy' ? '<div id="p-a"></div>' : ''}<div class="result"><div class="say" id="p-r" role="status"></div><div id="p-x"></div></div>`;
  V = viewer($('.pano')); $('.pano canvas').addEventListener('pointerdown', () => $('.tip')?.remove(), {once: true});
  if (mode === 'hard') M = chart($('.chart canvas'), ll => { G.pin = ll; const b = $('[data-p=guess]'); b.disabled = false; b.textContent = 'Guess' }, corner($('.map')));
  round(1);
}
// Hard's map sits small in the photo's corner. It grows when you point at it, tap it or tab to it, and shrinks when you go back to the photo
function corner(el){
  let t, first = 0; const grow = () => { clearTimeout(t); el.classList.add('big') }, shrink = () => { clearTimeout(t); el.classList.remove('big') };
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') grow() }); el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !G?.done) { clearTimeout(t); t = setTimeout(() => { if (!G?.done) shrink() }, 400) } });
  el.addEventListener('pointerdown', e => { if (!e.target.closest('.chart') || !e.isPrimary) return; first = !el.classList.contains('big'); grow() }, true);
  $('.chart canvas').addEventListener('focus', grow); $('.chart canvas').addEventListener('keydown', () => { first = 0 }, true); $('.pano canvas').addEventListener('pointerdown', shrink); $('.pano canvas').addEventListener('focus', () => { if (!G?.done) shrink() });
  return () => first; // the tap that opens the map doesn't drop a pin
}
const tally = () => G.day || G.weak ? `${G.score} right` : `Score ${num(G.score)}`;
function round(focus){
  const p = G.list[G.at]; G.done = 0; G.pin = null; $('.thump')?.remove(); $('#p-n').textContent = `Place ${G.at + 1} of ${ROUNDS}`; $('#p-s').textContent = tally(); $('#p-t').style.width = G.at / ROUNDS * 100 + '%'; $('#p-r').innerHTML = $('#p-x').innerHTML = '';
  if (G.mode === 'easy') { const r = G.day ? dice(G.day * 10 + G.at + 1e6) : Math.random; const like = shuffle(LIKE[p.c].split(','), r); G.opts = shuffle([p.c, ...(G.weak ? [...new Set([...rivals(p.c), ...like])] : like).slice(0, 3)], r); $('#p-a').innerHTML = `<div class="opts">${G.opts.map((o, i) => `<button data-o="${i}">${o}</button>`).join('')}</div>` }
  else { $('.map').classList.remove('big'); M.reset(); $('#p-a').innerHTML = '<button data-p="guess" class="go" disabled>Drop a pin</button>' }
  V.show(p); if (focus) { $('#p-n').focus({preventScroll: true}); root.scrollIntoView() }
}
function settle(points, line){
  const p = G.list[G.at]; G.done = 1; G.score += points; G.log.push({p, points}); V.pause(); $('#p-s').textContent = tally(); $('#p-t').style.width = (G.at + 1) / ROUNDS * 100 + '%';
  $('#p-r').innerHTML = `<p><strong>${line}</strong></p>${hint(p)}<p class="but">${credit(p)}</p>`; $('#p-x').innerHTML = `<div class="row"><button data-p="next" class="go">${G.at + 1 < ROUNDS ? 'Next place' : G.day ? 'See your result' : 'See your score'}</button></div>`; $('[data-p=next]').focus({preventScroll: true}); if (WHY[p.id] && G.mode === 'easy') show(0);
}
function pick(i){
  if (G.done) return; const p = G.list[G.at], ok = G.opts[i] === p.c;
  root.querySelectorAll('[data-o]').forEach((b, j) => { b.disabled = true; if (G.opts[j] === p.c) { b.className = 'yes'; b.textContent += ' ✓' } else if (j === i) { b.className = 'no'; b.textContent += ' ✗' } });
  if (G.day) ME.pick(G.day, G.opts[i], ok, ROUNDS);
  ME.learn(p.c, ok, G.opts[i]); settle(ok ? G.day || G.weak ? 1 : MAX.easy : 0, ok ? `Right! It’s ${p.c}.${stamped(p.c)}` : `Not quite. It’s ${p.c}.`);
}
function guess(){
  if (G.done || !G.pin) return; const p = G.list[G.at], d = km(G.pin, p.ll), s = d < 25 ? MAX.hard : Math.round(MAX.hard * Math.exp(-d / 2000)); G.done = 1; $('.map').classList.add('big'); $('#p-a').innerHTML = ''; M.reveal(p.ll);
  const ok = d < 25 || inside(p.c, G.pin); ME.learn(p.c, ok, ok ? '' : land().find(l => inside(l.name, G.pin))?.name);
  settle(s, `${p.c}. You were ${d < 1 ? 'less than 1' : num(d)} km (${num(Math.max(d * .6214, 1))} mi) away: ${num(s)} point${s === 1 ? '' : 's'}.${ok ? stamped(p.c) : ''}`);
}
let shown; // the day on the result page, which can be yesterday just after midnight
const share = () => { const d = ME.status(), day = shown, right = dailyList(day).filter((p, i) => ME.picks(day)[i] === p.c).length; return `Waymark Daily Drive ${ME.number(day)}\n${dailyList(day).map((p, i) => ME.picks(day)[i] === p.c ? '🟩' : '⬜').join('')} ${right} out of ${ROUNDS}\n${d.streak > 1 ? ME.days(d.streak) + '\n' : ''}https://waymarkclues.github.io/#daily` };
async function send(b){
  const text = share(); try { if (matchMedia('(pointer:coarse)').matches && navigator.share) return await navigator.share({text}); await navigator.clipboard.writeText(text); b.textContent = 'Copied' }
  catch (e) { if (e.name !== 'AbortError') $('#p-copy').innerHTML = `<label>Copy this:<textarea rows="4" readonly>${text}</textarea></label>`, $('#p-copy textarea').select() }
}
function result(){
  shown = G.day; const d = ME.status(), line = d.streak > 1 ? `${ME.days(d.streak)}.${d.spareUsed === G.day - 1 ? ' Your spare tire saved it.' : ''} Come back tomorrow to keep it going.` : 'Your streak starts today. Come back tomorrow to keep it going.';
  root.innerHTML = `<div class="done daily"><h2 tabindex="-1">${G.score} out of ${ROUNDS}</h2><p>${line}</p><div class="drive">${ME.week()}</div><div class="row"><a class="btn" href="#passport">Passport</a><button data-p="share" class="go">Share result</button></div><div id="p-copy" role="status"></div><p class="but">${G.day < ME.today() ? 'A new drive is ready.' : `Next drive in ${ME.until()}.`}</p><ul>${G.log.map(({p, points}) => `<li><span><strong>${p.c}</strong><br>${credit(p)}</span><b aria-label="${points ? 'Right' : 'Wrong'}">${points ? '✓' : '✗'}</b></li>`).join('')}</ul><div class="row"><button data-p="back">Back</button></div></div>`;
  G = V = M = null; $('h2').focus({preventScroll: true}); root.scrollIntoView();
}
function fixed(){
  const all = ME.tried(), rows = G.weak.filter(c => G.log.some(l => l.p.c === c)).map(c => all.find(s => s.c === c)), done = rows.filter(s => !s.weak).length, left = ME.weak().length;
  root.innerHTML = `<div class="done"><h2 tabindex="-1">${G.score} out of ${ROUNDS}</h2><p>${done ? `You fixed ${done} weak spot${done === 1 ? '' : 's'}.` : 'Get a country right three times in a row to fix it.'}</p><ul>${rows.map(s => `<li><span><strong>${s.c}</strong><br>${s.weak ? `${3 - s.run} more in a row to fix it` : 'Fixed'}</span><b>${s.right} of ${s.of}</b></li>`).join('')}</ul><div class="row"><button data-p="back" ${left ? '' : 'class="go"'}>Back</button>${left ? '<button data-p="weak" class="go">Keep going</button>' : ''}</div><p class="but">Photos: ${G.log.map(({p}) => `<a href="https://api.panoramax.xyz/#focus=pic&pic=${p.id}">${p.w}</a>`).join(', ')}</p></div>`;
  G = V = M = null; $('h2').focus({preventScroll: true}); root.scrollIntoView();
}
function finish(){
  if (G.day) return result(); if (G.weak) return fixed();
  const best = store.get(G.mode), top = G.score > best; if (top) store.set(G.mode, G.score); const mode = G.mode, all = ROUNDS * MAX[mode];
  root.innerHTML = `<div class="done"><h2 tabindex="-1">${num(G.score)} out of ${num(all)}</h2><p>${top ? 'That’s your best score yet.' : `Your best is ${num(best)}.`}</p><ul>${G.log.map(({p, points}) => `<li><span><strong>${p.c}</strong><br>${credit(p)}</span><b>${num(points)}</b></li>`).join('')}</ul><div class="row"><button data-p="back">Back</button><button data-p="${mode}" class="go">Play again</button></div></div>`;
  G = V = M = null; $('h2').focus({preventScroll: true}); root.scrollIntoView();
}
root.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.o) return pick(+b.dataset.o); if (b.dataset.w) return show(+b.dataset.w);
  ({daily: () => begin('daily'), share: () => send(b), easy: () => begin('easy'), hard: () => begin('hard'), weak: () => begin('weak'), back: () => history.state?.game ? history.back() : leave(), in: () => V.zoom(.8), out: () => V.zoom(1.25), min: () => M.zoom(1.6), mout: () => M.zoom(1 / 1.6), small: () => $('.map').classList.remove('big'), guess, reload: () => V.show(G.list[G.at]), next: () => { G.at++; G.at < ROUNDS ? round(1) : finish() }})[b.dataset.p]?.();
});
// the browser's own back button also leaves a game for the mode menu. Switching tabs keeps the game going
const leave = () => { menu(); $('[data-p=easy]').focus({preventScroll: true}); scrollTo(0, 0) }; let was = location.hash;
addEventListener('popstate', () => { if (was === '#practice' && location.hash === was && !history.state?.game && !$('.modes')) leave(); was = location.hash });
addEventListener('visibilitychange', () => { if (!document.hidden && $('.modes')) menu() });
menu(); return {daily: () => { if (!G?.day || G.day !== ME.today()) begin('daily') }, menu: () => { if ($('.modes')) menu() }, dailyList, inside, get g(){ return G }, get v(){ return V }, get m(){ return M }, PLACES, LIKE, km};
};
