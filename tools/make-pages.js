// Builds the static route pages in r/ (one per popular trip) and sitemap.xml, for Google.
// Run after changing PLACES or CITIES in app.js, or the rates in pricing.js:  node tools/make-pages.js
// Prices are the same starting estimates the app uses (standard class, normal traffic), shown as a range (±8% for apps fitted to several trips, ±15–22% for the rest; apps with no real fares are left out)
// and marked approximate; the button opens the app with the trip filled in, where live corrections apply.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), SITE = 'https://clooopert466-ctrl.github.io/waffer/';
const src = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const grab = (start, end) => { const i = src.indexOf(start); const j = src.indexOf(end, i); if (i < 0 || j < 0) throw new Error('not found: ' + start); return src.slice(i + start.length, j + end.replace(/;$/, '').length); };
// Rates come from pricing.js (it sets window.WAFFER_PRICING).
const win = {}; Function('window', fs.readFileSync(path.join(ROOT, 'pricing.js'), 'utf8'))(win);
const BASE = win.WAFFER_PRICING.apps;
const PLACES = Function('return ' + grab('const PLACES = ', '\n]'))().map(([name, sub, lat, lon, ic]) => ({name, sub, lat, lon, ic}));
const CITIES = Function('return ' + grab('const CITIES = ', '\n];'))();
const CN = {riyadh:'الرياض', jeddah:'جدة', makkah:'مكة المكرمة', madinah:'المدينة المنورة', dammam:'الدمام والخبر والظهران', abha:'أبها وخميس مشيط'};
const CS = {riyadh:'الرياض', jeddah:'جدة', makkah:'مكة', madinah:'المدينة', dammam:'الدمام', abha:'أبها'};
// Trips between cities that many people take (both directions), by place name.
const EXTRA = [['مطار الملك عبدالعزيز الدولي', 'المسجد الحرام'], ['مطار الملك عبدالعزيز الدولي', 'أبراج الساعة'],
  ['جدة التاريخية (البلد)', 'المسجد الحرام'], ['محطة قطار الحرمين، السليمانية', 'المسجد الحرام']];
const hav = (a, b) => { const R = 6371, d = x => x * Math.PI / 180, dl = d(b.lat - a.lat), dp = d(b.lon - a.lon);
  const h = Math.sin(dl / 2) ** 2 + Math.cos(d(a.lat)) * Math.cos(d(b.lat)) * Math.sin(dp / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
const cityOf = p => (CITIES.find(c => hav(c, p) < c.r) || {id:'other'}).id;
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const slug = t => t.replace(/[()،,]/g, ' ').trim().replace(/\s+/g, '-');
// Hubs: each city's pages go to and from these (airports, and the two holy mosques).
const isAir = p => p.ic === '✈' || p.name === 'المسجد الحرام' || p.name === 'المسجد النبوي';

// Same as the app: an app's own rates in that city (cities in pricing.js), and zone factors (airports) when the
// trip starts or ends in one.
const ZONES = win.WAFFER_PRICING.zones || [];
function prices(km, mins, city, from, to) {
  const out = [];
  const zf = (id, name) => ZONES.reduce((f, z) => f * (hav(z, from) < z.r || hav(z, to) < z.r ? ((z.apps && (z.apps[id + '|' + name] || z.apps[id])) || z.f) : 1), 1);
  for (const a0 of BASE) {
    if (a0.q === 'none') continue;   // no real fares for this app yet: no number shown (same as the app)
    const a = a0.cities && a0.cities[city] ? Object.assign({}, a0, a0.cities[city]) : a0;
    const r = a.r, raw = Math.max(r.min, r.b + r.k * km + r.m * mins);
    const s = a.q === 'fit' ? 0.08 : km > 30 ? 0.22 : 0.15;
    out.push({app:a.n, name:a.p[0], p:raw * zf(a.id, a.p[0]), s});
    for (const [n, f, add = 0] of a.sv || []) out.push({app:a.n, name:n, p:Math.max(r.min * f, raw * f + add) * zf(a.id, n), s});
  }
  return out.sort((x, y) => x.p - y.p);
}

const pages = [];
for (const c of CITIES) {
  const ps = PLACES.filter(p => cityOf(p) === c.id), air = ps.filter(isAir);
  for (const a of air) for (const b of ps) if (b !== a) for (const [f, t] of [[a, b], [b, a]])
    if (!pages.some(x => x.f === f && x.t === t)) pages.push({city:c.id, f, t, file:`${slug(CS[c.id])}-من-${slug(f.name)}-إلى-${slug(t.name)}.html`});
}
const byName = n => { const p = PLACES.find(x => x.name === n); if (!p) throw new Error('no place ' + n); return p; };
for (const [x, y] of EXTRA) for (const [f, t] of [[byName(x), byName(y)], [byName(y), byName(x)]]) {
  const c = cityOf(f);
  pages.push({city:c, f, t, file:`${slug(CS[c])}-من-${slug(f.name)}-إلى-${slug(t.name)}.html`});
}

const css = `body{margin:0;font:17px/1.7 Cairo,system-ui,sans-serif;color:#111114;background:#fff}main{max-width:640px;margin:0 auto;padding:20px}
a{color:#230064}h1{font-size:24px;line-height:1.4;margin:8px 0}.top{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:800}
.facts{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.facts span{background:#eff1f5;border-radius:10px;padding:4px 12px}
table{width:100%;border-collapse:collapse;margin:12px 0}td{padding:10px 6px;border-bottom:1px solid #e5e5ea}td:last-child{text-align:left;font-weight:800;direction:ltr}
small,.note{color:#8a8a8f}.cta{display:block;text-align:center;background:#230064;color:#fff;border-radius:14px;padding:14px;font-weight:800;text-decoration:none;margin:18px 0}
ul{padding-inline-start:20px}li{margin:4px 0}`;
const head = (title, desc, url) => `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE}og.png">
<meta property="og:url" content="${url}"><meta property="og:locale" content="ar_SA"><link rel="icon" href="../icon.svg" type="image/svg+xml">
<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;800&display=swap" rel="stylesheet"><style>${css}</style></head>
<body><main><a class="top" href="../"><img src="../icon-180.png" alt="" width="36" height="36">وفِّر</a>`;
const foot = `<p class="note">الأسعار تقديرية تقريباً، مو من شركات التوصيل، والسعر النهائي داخل التطبيق. وفِّر غير تابع لأي تطبيق توصيل.</p></main></body></html>\n`;

const outDir = path.join(ROOT, 'r');
fs.rmSync(outDir, {recursive:true, force:true}); fs.mkdirSync(outDir);
const url = f => SITE + 'r/' + encodeURIComponent(f);
for (const pg of pages) {
  const {f, t} = pg, km = hav(f, t) * 1.3, mins = km < 8 ? km / 30 * 60 : 16 + (km - 8) / 60 * 60,  // city streets ~30 km/h, then highways ~60 km/h
    list = prices(km, mins, cityOf(f), f, t);
  const lo = Math.round(list[0].p * (1 - list[0].s)), hi = Math.round(Math.max(...list.map(x => x.p * (1 + x.s))));
  const tc = cityOf(t), where = tc === pg.city || !CN[tc] ? `في ${CN[pg.city]}` : `بين ${CN[pg.city]} و${CN[tc]}`;
  const title = `كم سعر مشوار من ${f.name} إلى ${t.name}؟ | وفِّر`;
  const desc = `سعر مشوار من ${f.name} إلى ${t.name} ${where} تقريباً بين ${lo} و ${hi} ريال. قارن أوبر وكريم وبولت وجيني وكيان وسما وإيكو رايد، بدون حساب.`;
  const go = `../?from=${f.lat},${f.lon}&fn=${encodeURIComponent(f.name)}&to=${t.lat},${t.lon}&tn=${encodeURIComponent(t.name)}&src=seo`;
  const rel = pages.filter(x => x !== pg && (x.f === f || x.t === t || x.f === t)).slice(0, 8);
  // FAQ structured data, so Google can show the answer under the result.
  const ld = {'@context':'https://schema.org', '@type':'FAQPage', mainEntity:[{'@type':'Question',
    name:`كم سعر مشوار من ${f.name} إلى ${t.name}؟`,
    acceptedAnswer:{'@type':'Answer', text:`تقريباً بين ${lo} و ${hi} ريال للمشوار العادي حسب التطبيق والوقت، والمسافة حوالي ${km.toFixed(0)} كم.`}}]};
  fs.writeFileSync(path.join(outDir, pg.file), head(title, desc, url(pg.file)).replace('</head>', `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script></head>`) +
    `<h1>كم سعر مشوار من ${esc(f.name)} إلى ${esc(t.name)}؟</h1>
<p>${where}، سعر المشوار العادي تقريباً بين <b>${lo}</b> و <b>${hi}</b> ريال حسب التطبيق والوقت.</p>
<div class="facts"><span>حوالي <b>${km.toFixed(0)}</b> كم</span><span>حوالي <b>${Math.round(mins)}</b> دقيقة بدون زحمة</span></div>
<table>${list.map(x => `<tr><td>${esc(x.name)} <small>${esc(x.app)}</small></td><td>${Math.round(x.p * (1 - x.s))}–${Math.round(x.p * (1 + x.s))} ﷼</td></tr>`).join('')}</table>
<a class="cta" href="${go}">شوف السعر المحدّث الحين في وفِّر</a>
<p>وقت الذروة (الصبح من ٧ إلى ٩، والعصر من ٤ إلى ٧) يرفع السعر. وفِّر يحسب الزحمة حسب الوقت اللي تختاره، ويصحح الأسعار من اللي يرسلها الناس.</p>
${rel.length ? `<h2>مشاوير قريبة</h2><ul>${rel.map(x => `<li><a href="${encodeURIComponent(x.file)}">من ${esc(x.f.name)} إلى ${esc(x.t.name)}</a></li>`).join('')}</ul>` : ''}
<p><a href="./">كل المشاوير المشهورة</a></p>` + foot);
}
fs.writeFileSync(path.join(outDir, 'index.html'), head('أسعار مشاوير مشهورة في الرياض وجدة ومكة والمدينة والدمام وأبها | وفِّر',
  'كم سعر مشوار المطار أو الحرم؟ أسعار تقريبية لمشاوير مشهورة في الرياض وجدة ومكة والمدينة والدمام وأبها، بين أوبر وكريم وبولت وجيني.', SITE + 'r/') +
  `<h1>أسعار مشاوير مشهورة</h1><p>أسعار تقريبية من وإلى المطار (وفي مكة والمدينة من وإلى الحرم) في كل مدينة. اضغط أي مشوار عشان تشوف التفاصيل.</p>` +
  CITIES.map(c => `<h2>${CN[c.id]}</h2><ul>${pages.filter(p => p.city === c.id).map(p => `<li><a href="${encodeURIComponent(p.file)}">من ${esc(p.f.name)} إلى ${esc(p.t.name)}</a></li>`).join('')}</ul>`).join('') + foot);
const day = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  [SITE, SITE + 'r/', ...pages.map(p => url(p.file))].map(u => `<url><loc>${u}</loc><lastmod>${day}</lastmod></url>`).join('\n') + '\n</urlset>\n');
console.log(pages.length, 'route pages');
