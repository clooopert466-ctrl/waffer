// Compares every real quote we have for the Eastern Province with what the site shows (normal traffic).
// Run after changing pricing.js:  node tools/check-prices.js
const fs = require('fs'), path = require('path'), win = {};
Function('window', fs.readFileSync(path.join(__dirname, '../pricing.js'), 'utf8'))(win);
const P = win.WAFFER_PRICING, DMM = P.zones.find(z => z.id === 'dmm').apps;
// app: [[place, km, {product: real price}]]. Class number = mu index, text = sv name. Quotes: 22 Dec 2026, Khobar.
const W = 'Uber Wait & Save', S = 'UberX Saver', G = 'كريم Go توفير', B = 'Bolt انتظر ووفر', L = 'سما ليدي';
const Q = {
  uber: [['near', 1, {0:12.95, [S]:9.91, [W]:8.13, 2:16.99, 3:27.98}], ['rashid', 15.1, {0:25.96, [S]:20.92, [W]:19.61, 2:32.97}],
    ['dhahran', 17.8, {0:25.96, [S]:19.91, [W]:19.38, 4:31.97, 2:32.97}], ['airport', 60.2, {0:116.96, [S]:98.91, [W]:79.21, 4:163.97}]],
  careem: [['near', 1.3, {0:12.94, [G]:9.95, 2:14.98}], ['rashid', 15.1, {0:29.93, [G]:21.95, 2:31.98}],
    ['dhahran', 17.8, {0:32.95, [G]:23.95, 2:34.98}], ['airport', 60.2, {0:140.96, [G]:75.95, 2:147.97}]],
  bolt: [['near', 1, {0:11, 1:17, 2:13, [B]:11, 3:17}], ['rashid', 15.1, {0:25, 1:39, 2:29, [B]:22, 3:39}],
    ['dhahran', 17.8, {0:29, 1:45, 2:29, [B]:25, 3:69}], ['airport', 60.2, {0:99, 1:159, 2:119, [B]:89, 3:159}]],
  jeeny: [['near', 2, {0:7.94, 1:10.17}], ['town', 16, {0:19.82, 1:26.56}], ['dhahran', 17.8, {0:22.46, 1:30.11}], ['airport', 60.2, {0:77.75, 1:100.78}]],
  kaiian: [['town', 8.7, {0:15, 2:19, 4:21}], ['rashid', 15.1, {0:24, 2:30, 4:34}], ['dammam', 33.1, {0:44, 2:55, 4:67}],
    ['matar', 39.5, {0:56, 2:69, 4:86}], ['airport', 60.2, {0:96, 2:117, 4:134}]],
  sama: [['near', 1.2, {0:8.14, [L]:14.10, 2:10.75, 3:15.40}], ['rashid', 15.1, {0:21.04, [L]:28.73, 2:28.90, 3:37.07}],
    ['dammam', 33.1, {0:39.03, [L]:49.36, 2:54.40, 3:67.45, 4:62.83}], ['airport', 60.2, {0:60.66, [L]:74.89, 2:85.64, 3:104.39}]]
};
let n = 0, inside = 0, sum = 0;
for (const id in Q) {
  const a0 = P.apps.find(a => a.id === id), a = Object.assign({}, a0, (a0.cities || {}).dammam), r = a.r;
  let an = 0, ai = 0;
  for (const [place, km, q] of Q[id]) for (const k in q) {
    const sv = (a.sv || []).find(s => s[0] === k), name = sv ? k : a.p[k], base = r.b + r.k * km, raw = Math.max(r.min, base);
    let p = sv ? Math.max(r.min * sv[1], raw * sv[1] + (sv[2] || 0)) : Math.max(r.min * a.mu[k][0], base * a.mu[k][0] + a.mu[k][1]);
    if (place === 'airport') p *= DMM[id + '|' + name] || DMM[id] || 1;
    const lo = Math.round(p * .92), hi = Math.max(Math.round(p * 1.08), lo + 1), ok = q[k] >= lo - .5 && q[k] <= hi + .5, e = (p / q[k] - 1) * 100;
    n++; an++; sum += Math.abs(e); if (ok) { inside++; ai++; }
    else console.log(`MISS ${place.padEnd(8)} ${name}: real ${q[k]}, site ${lo}-${hi} (${e > 0 ? '+' : ''}${e.toFixed(0)}%)`);
  }
  console.log(`== ${id}: ${ai}/${an} inside the shown range`);
}
console.log(`TOTAL ${inside}/${n}, average error ${(sum / n).toFixed(1)}%`);
