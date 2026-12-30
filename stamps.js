// One picture for each country's passport stamp, drawn on a 64 by 48 grid in the stamp's own ink.
// Each is [solid shapes, ink lines, lines cut out of the solid shapes]. A new country in places.json needs one here too.
Waymark.art = (() => {
const o = (x, y, r, s = r) => `M${x - r} ${y}a${r} ${s} 0 1 0 ${2 * r} 0a${r} ${s} 0 1 0 ${-2 * r} 0z`, b = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`, many = (n, f) => Array.from({length: n}, (_, i) => f(i)).join(''), round = (n, x, y, r, R, t = 0) => many(n, i => { const a = (i / n + t) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return `M${(x + r * c).toFixed(1)} ${(y + r * s).toFixed(1)}L${(x + R * c).toFixed(1)} ${(y + R * s).toFixed(1)}` });
const spruce = (x, y, s) => `M${x} ${y - 24 * s}l${5 * s} ${9 * s}h${-2.5 * s}l${5 * s} ${8 * s}h${-15 * s}l${5 * s} ${-8 * s}h${-2.5 * s}z` + b(x - s, y - 7 * s, 2 * s, 7 * s);
const ART = {
Argentina: [o(32, 24, 10), round(16, 32, 24, 14, 21), 'M28 22v.1M36 22v.1M28 27q4 3 8 0'], // the sun on the flag
Australia: ['M6 38q1-15 13-20q6 9 4 20zM21 38q0-20 16-29q8 14 2 29zM40 38q3-14 15-18q4 9 1 18z' + b(4, 40, 56, 4), '', 'M13 37q1-9 6-14M29 37q0-14 8-23M47 37q1-8 7-13'], // Sydney Opera House
Belgium: ['M18 21h28l-9 24h-10z', 'M22 19l-3-12M27 19l-1-15M32 19v-13M37 19l2-15M42 19l4-11', 'M22 27h20'], // fries
Brazil: ['M4 44q6-16 13-15q6 1 9 9q3-31 13-31q11 0 15 37z' + o(13, 10, 5), 'M4 25L36 9M17 19v5', ''].map((s, i) => i ? s : s + b(13, 23, 8, 4)), // Sugarloaf Mountain
Canada: ['M32 3l4 8 5-2-2 11 6-6 1 4 7-1-3 7 3 2-11 9 1 4-10-2v9h-2v-9l-10 2 1-4-11-9 3-2-3-7 7 1 1-4 6 6-2-11 5 2z', '', ''], // maple leaf
Czechia: ['M12 45v-24l5-15 5 15v24zM42 45v-24l5-15 5 15v24zM22 45v-15l10-10 10 10v15z', 'M17 7v-4M47 7v-4M12 21l-1-6M22 21l1-6M42 21l-1-6M52 21l1-6', 'M17 25v5M47 25v5M32 45v-8'], // Týn Church in Prague
Finland: [spruce(11, 40, 1.2) + spruce(54, 40, 1.1) + 'M19 27l13-11 13 11v13h-26z' + b(37, 13, 4, 8), 'M8 45q4-3 8 0t8 0 8 0 8 0 8 0 8 0', 'M32 39v-7M25 31v.1M39 31v.1'], // cabin by a lake
France: ['M31 3h2l3 19 9 23h-7q-1-9-6-9t-6 9h-7l9-23z', '', 'M25.5 22h13M21 33h22'], // Eiffel Tower
Germany: ['M32 4l20 15h-40z', 'M15 20v24h34v-24M15 32h34M32 20v24M15 32l8-12M49 32l-8-12M15 44l9-12M49 44l-9-12', 'M32 11v4'], // timber frame house
Greece: ['M32 5l25 12h-50z' + b(8, 19, 48, 3) + many(6, i => b(10 + i * 8, 24, 4, 14)) + b(8, 39, 48, 2.5) + b(5, 42.5, 54, 2.5), '', 'M27 13h10'], // temple
Iceland: ['M29 38q2-14-6-22q-4-1-3-5t6-3q2-5 7-4t5 4q6-1 7 3t-4 6q-7 7-6 21z', 'M6 42q6-4 13-3M45 39q8 0 13 3M14 45h36M14 22v3M50 22v3M18 30v2M46 30v2', ''], // geyser
India: ['M22 43v-20h4q-5-4-2-9q3-4 8-8q5 4 8 8q3 5-2 9h4v20z' + b(14, 30, 7, 13) + b(43, 30, 7, 13) + b(6, 18, 3, 25) + b(55, 18, 3, 25) + o(7.5, 16, 2.5) + o(56.5, 16, 2.5) + o(17.5, 28, 3) + o(46.5, 28, 3) + b(4, 43, 56, 2.5), 'M32 6v-3', 'M28.500 42v-9q0-3 3.500-5q3.500 2 3.500 5v9'], // Taj Mahal
Ireland: ['M31 24q-9 2-12-3t2-9q0-6 6-7t8 5q2-6 8-5t6 7q5 4 2 9t-12 3z', '', ''], // redrawn below
Italy: ['', '', ''],
Japan: ['M5 8q27 6 54 0l-2 7q-25 4-50 0z' + b(11, 21, 42, 4) + 'M17 15h5l-1 30h-6zM42 15h5l2 30h-6z' + b(30, 15, 4, 6), '', ''], // torii gate
Mexico: [many(5, i => b(8 + i * 4.500, 39 - i * 6, 48 - i * 9, 5)) + b(26, 6, 12, 8), '', 'M29 44v-27M35 44v-27M32 14v-4'], // pyramid
Netherlands: ['M26 22h12l5 23h-22z' + 'M25 21q7-9 14 0z', 'M32 18L15 4M32 18L48 3M32 18L16 33M32 18L49 32M11 8l8-7M44 0l8 6M12 29l8 7M45 36l8-7', 'M32 45v-7M32 28v2'], // windmill
'New Zealand': ['M22 30q-3-17 14-18q19 0 19 15q-1 10-13 11q-12 1-17-6q-3 3-7 0q-5-5-1-10q4-3 8 1z', 'M15 27L4 40M35 37l-3 7h-5M43 37l1 7h-5', 'M19 24.500v.1'], // kiwi
Norway: ['M4 26q-1-8 5-10l1 4q-2 3 1 8q3 4 21 4t21-4q3-5 1-8l1-4q6 2 5 10q-2 13-14 13h-28q-12 0-14-13z' + b(19, 7, 26, 17), 'M32 3v30M7 45q4-3 8 0t8 0 8 0 8 0 8 0 8 0', 'M25.500 7v17M32 7v17M38.500 7v17M17 35v.1M24.500 35.500v.1M32 35.500v.1M39.500 35.500v.1M47 35v.1'], // longship
Philippines: ['M6 32h48l-7 7h-34zM33 4q15 8 18 24h-18zM30 9q-10 8-12 19h12z', 'M31.500 4v28M16 33l-5 9M44 33l5 9M4 43h54', ''], // bangka boat
Poland: ['M23 19q5-7 15-4q10 3 17 10q-9 5-20 3q-9-1-12-9z' + 'M14 38h36l-4 7h-28z', 'M25 21q-3-6 0-10q1-4-3-4M21 8L8 13M33 27v11M38 28v10M11 38h42', 'M38 21q7 0 12 4M23.500 8.500v.1'], // stork on its nest
Portugal: ['M16 10h32q4 0 4 5v24h-40v-24q0-5 4-5z' + b(17, 39, 7, 5) + b(40, 39, 7, 5) + b(26, 5, 12, 4), 'M32 5l-7-4M8 46h48', 'M17 16h7v10h-7zM28.500 16h7v10h-7zM40 16h7v10h-7zM32 33v.1M13 30h38'], // Lisbon tram
Romania: ['M8 45v-24l6-13 6 13v6h7v-13l6-12 6 12v13h6v-8l5-9 6 9v26z', '', 'M14 25v4M33 18v4M50 24v4M33 45v-8M25 32v.1M41 32v.1'], // castle
Serbia: ['M20 24q0-11 12-13q12 2 12 13zM18 25h28v20h-28zM8 34q0-6 5-7q5 1 5 7v11h-10zM46 34q0-6 5-7q5 1 5 7v11h-10z', 'M32 11v-8M29 5.500h6M13 27v-5M11 24h4M51 27v-5M49 24h4', 'M32 45v-8M24 30v3M32 30v.1M40 30v3M21 24.500h22'], // Church of Saint Sava
'South Africa': ['M3 44l9-14 4-14h33l4 14 8 14z', 'M14 11q3-5 8-2q4-6 10-2q6-4 9 2q6-2 8 3', 'M23 18l-2 10M32 18v14M41 18l2 9M15 34q17-6 34 1'], // Table Mountain
Spain: ['M32 43L5 25q9-19 27-19t27 19z', 'M32 43v3', 'M32 40L13 21M32 40L22 13M32 40V9M32 40L42 13M32 40L51 21M18 31q14-15 28 0'], // hand fan
Sweden: ['M14 45v-20q-1-4 1-9l-6 3-3-5 9-8 2-4 3 3q7 2 8 11q2 4 9 4h12q8 1 8 10v15h-8v-10q-1-4-6-4h-13q-6 0-6 5v9z', '', 'M18 25q6 2 10-3M36 21v9M43 21v9M14.500 10v.1'], // Dala horse
Switzerland: ['M3 45l14-15 6-3 9-20q3-5 6-1l6 17 5 5 12 17z', '', 'M24 29l5-2 4 5 5-7 5 3M33 11l2 8'], // Matterhorn
Taiwan: [many(5, i => `M23 ${36 - i * 5.500}l-2-5h22l-2 5z`) + b(24, 36, 16, 9) + b(27, 6, 10, 3) + b(17, 41, 30, 4), 'M32 6v-4', 'M32 45v-4'], // Taipei 101
Turkey: ['M32 3q16 1 16 16q-1 9-12 16h-8q-11-7-12-16q0-15 16-16z' + b(28, 40, 8, 6) + 'M2 46l7-16 7 16zM48 46l6-11 7 11z', 'M29 35v5M35 35v5', 'M32 4v30M29 4q-10 14 0 30M35 4q10 14 0 30'], // hot air balloon
Ukraine: ['', '', ''],
'United Kingdom': ['M25 15h14v30h-14zM23 13l9-11 9 11z' + b(23, 13, 18, 3) + b(21, 42, 22, 3), '', o(32, 21.500, 4) + 'M32 19.500v2h1.500M29 30v9M35 30v9'], // Big Ben
'United States': [b(16, 5, 4, 40) + b(44, 5, 4, 40) + b(3, 33, 58, 3.500), 'M3 24Q13 22 18 7Q32 45 46 7Q51 22 61 24M8 23v10M13 18v15M23 20v13M28 25v8M36 25v8M41 20v13M51 18v15M56 23v10', 'M16.500 14h3M44.500 14h3M16.500 23h3M44.500 23h3'], // Golden Gate Bridge
};
// shapes that are easier to work out than to write down
const leaf = t => { const a = t * Math.PI / 180, p = (x, y) => `${(32 + x * Math.cos(a) - y * Math.sin(a)).toFixed(1)} ${(23 + x * Math.sin(a) + y * Math.cos(a)).toFixed(1)}`; return `M${p(0, 0)}C${p(-15, -9)} ${p(-10, -23)} ${p(0, -16)}C${p(10, -23)} ${p(15, -9)} ${p(0, 0)}z` };
ART.Ireland = [leaf(0) + leaf(118) + leaf(242), 'M32 23q0 13 6 22', '']; // shamrock
const lean = (x, y) => `${(x + (45 - y) * .13).toFixed(1)} ${y}`, slab = (x, y, w, h) => `M${lean(x, y)}L${lean(x + w, y)}L${lean(x + w, y + h)}L${lean(x, y + h)}z`;
ART.Italy = [slab(20, 36, 19, 9) + many(4, i => slab(20, 29.5 - i * 6.5, 19, 5)) + slab(23, 4, 13, 5), 'M12 45.5h40', many(4, i => many(3, j => `M${lean(25 + j * 4.5, 34 - i * 6.5)}L${lean(25 + j * 4.5, 32 - i * 6.5)}`)) + `M${lean(29.5, 45)}L${lean(29.5, 40)}`]; // Leaning Tower of Pisa
const petal = i => { const a = i / 14 * 2 * Math.PI, p = (r, d) => `${(32 + r * Math.cos(a + d)).toFixed(1)} ${(19 + r * Math.sin(a + d)).toFixed(1)}`; return `M${p(8, -.16)}Q${p(14, -.24)} ${p(17.5, 0)}Q${p(14, .24)} ${p(8, .16)}z` };
ART.Ukraine = [many(14, petal) + o(32, 19, 6.5) + 'M32 42q-3-8-13-7q3 8 13 7zM32 42q3-8 13-7q-3 8-13 7z', 'M32 36v10', 'M30 17v.1M34 17v.1M32 21v.1']; // sunflower
const art = c => ART[c] ? `<svg viewBox="0 0 64 48" aria-hidden="true">${ART[c].map((d, i) => d && `<path class="${['', 'l', 'k'][i]}" d="${d}"/>`).join('')}</svg>` : '';
art.all = Object.keys(ART); return art;
})();
