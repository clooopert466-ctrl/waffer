// وفِّر: مقارنة أسعار المشاوير التقريبية. كل البيانات تبقى في جهاز المستخدم.
{
// Rates, traffic and peak hours live in pricing.js (one place to tune them).
const PRICING = window.WAFFER_PRICING, BASE = PRICING.apps;
// Uber documents a link that opens a trip with the destination filled in; Bolt's old Taxify link does the same on iPhone.
// For the others there is no official link: we copy the destination and open the app's store page
// (it shows "Open" when the app is installed).
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const STORE = {
  // scheme: an iPhone link that opens the installed app (careem://, bolt://, jeeny:// checked on the owner's iPhone, Dec 2026; Kaiian and SAMA have none that works).
  careem:{ios:'https://apps.apple.com/sa/app/id592978487', android:'https://play.google.com/store/apps/details?id=com.careem.acma', pkg:'com.careem.acma', scheme:'careem://'},
  bolt:  {ios:'https://apps.apple.com/sa/app/id675033630', android:'https://play.google.com/store/apps/details?id=ee.mtakso.client', pkg:'ee.mtakso.client', scheme:'bolt://'},
  jeeny: {ios:'https://apps.apple.com/sa/app/id1178701124', android:'https://play.google.com/store/search?q=Jeeny&c=apps', scheme:'jeeny://'},
  kaiian:{ios:'https://apps.apple.com/sa/app/id1159653667', android:'https://play.google.com/store/search?q=Kaiian&c=apps'},
  sama:  {ios:'https://apps.apple.com/sa/app/id1605081866', android:'https://play.google.com/store/search?q=SAMA%20rides&c=apps'},
  ecoride:{ios:'https://apps.apple.com/sa/app/id6710196191', android:'https://play.google.com/store/search?q=Eco%20Ride&c=apps'}
};
const PAL = ['#7b61ff','#0099cc','#e0559b','#8a6d3b','#2e7d6b','#c2185b'];
// Classes: 0 standard, 1 priority (faster pickup), 2 comfort, 3 luxury (Black), 4 family (XL).
const CLS = ['عادي','أولوية','راحة','فاخرة','عائلية'], MULT = [[1,0],[1.2,0],[1.2,0],[1.8,0],[1.5,0]], SEATS = ['1-4','1-4','1-4','1-4','1-6'];
const SURGE = PRICING.traffic.surge, TRAFFIC = PRICING.traffic.labels, SLOW = PRICING.traffic.slow;
// How long until the car reaches you, in minutes [low, high]. Estimates only, until the user logs real waits.
const ETA = {0:[3,7], 1:[2,5], 2:[5,10], 3:[7,14], 4:[6,12], saver:[6,14]};
const NOM = 'https://nominatim.openstreetmap.org';
const ME = 'موقعي الحالي', ONMAP = 'نقطة على الخريطة';
// Well-known places in Riyadh, Jeddah, Makkah, Madinah, Dammam/Khobar/Dhahran, Abha and Khamis Mushait. Coordinates from OpenStreetMap (Nominatim), Dec 2026.
// Only the ones near the person show up as suggestions (see near()).
const PLACES = [
  ['مطار أبها الدولي','أبها',18.2416611,42.6537664,'✈'],
  ['الراشد مول','أبها، طريق الملك فهد',18.2371051,42.5799541,'🛍'],
  ['جامعة الملك خالد، المدينة الجامعية','أبها، الفرعاء',18.0884354,42.7132910,'🎓'],
  ['جامعة الملك خالد، طريق الملك فهد','أبها، الفلت',18.2500252,42.5592269,'🎓'],
  ['ممشى الضباب','أبها',18.1968254,42.5075814,'🌫'],
  ['قرية المفتاحة','أبها، طريق الملك خالد',18.2131377,42.4955574,'🎨'],
  ['قصر شدا','أبها، وسط المدينة',18.2165908,42.5009993,'🏛'],
  ['الجبل الأخضر','أبها',18.2044275,42.5065566,'⛰'],
  ['مستشفى عسير المركزي','أبها',18.1994872,42.5243292,'🏥'],
  ['فندق قصر أبها','أبها، الشفاء',18.2103424,42.4834027,'🏨'],
  ['مطل السودة','السودة',18.2704765,42.3636140,'⛰'],
  ['أصداف مول','خميس مشيط، طريق الملك فهد',18.3060178,42.7322336,'🛍'],
  ['وسط خميس مشيط','خميس مشيط',18.3000000,42.7333330,'📍'],
  ['مستشفى القوات المسلحة بالجنوب','خميس مشيط، الهرير',18.2370732,42.7798001,'🏥'],
  ['المستشفى السعودي الألماني عسير','خميس مشيط، طريق الملك فهد',18.2812178,42.6693431,'🏥'],
  ['حديقة المليون','خميس مشيط',18.3090320,42.6298744,'🌳'],
  ['مطار الملك خالد الدولي','الرياض',24.9586204,46.7110396,'✈'],
  ['مركز المملكة','الرياض، طريق الملك فهد',24.7113804,46.6743526,'🏙'],
  ['برج الفيصلية','الرياض، العليا',24.6900585,46.6851783,'🏙'],
  ['مركز الملك عبدالله المالي','الرياض',24.7656964,46.6407087,'🏙'],
  ['بوليفارد رياض سيتي','الرياض، حطين',24.7684171,46.6044742,'🎡'],
  ['الطريف، الدرعية','الدرعية',24.7329962,46.5733836,'🏛'],
  ['الرياض بارك','الرياض، العقيق',24.7569124,46.6300962,'🛍'],
  ['النخيل مول','الرياض، المغرزات',24.7667684,46.7157705,'🛍'],
  ['الرياض جاليري','الرياض، طريق الملك فهد',24.7431728,46.6587070,'🛍'],
  ['بانوراما مول','الرياض، المعذر الشمالي',24.6923438,46.6694738,'🛍'],
  ['غرناطة مول','الرياض، غرناطة',24.7818076,46.7312323,'🛍'],
  ['جامعة الملك سعود','الرياض، طريق الملك خالد',24.7241897,46.6231754,'🎓'],
  ['مستشفى الملك فيصل التخصصي','الرياض، المؤتمرات',24.6707344,46.6745034,'🏥'],
  ['محطة قطار الرياض','الرياض، الصناعية القديمة',24.6504685,46.7406568,'🚆'],
  ['مطار الملك عبدالعزيز الدولي','جدة',21.6839754,39.1634852,'✈'],
  ['جدة التاريخية (البلد)','جدة',21.4860371,39.1876960,'🏛'],
  ['نافورة الملك فهد','جدة، الكورنيش',21.5156595,39.1450461,'⛲'],
  ['الواجهة البحرية','جدة، الشاطئ',21.6230379,39.1081110,'🌊'],
  ['رد سي مول','جدة، طريق الملك عبدالعزيز',21.6277503,39.1113299,'🛍'],
  ['مول العرب','جدة، النزهة',21.6327088,39.1560708,'🛍'],
  ['الأندلس مول','جدة، الفيحاء',21.5069978,39.2176744,'🛍'],
  ['شارع التحلية','جدة',21.5612287,39.1970381,'🛍'],
  ['جامعة الملك عبدالعزيز','جدة',21.4934146,39.2485449,'🎓'],
  ['محطة قطار الحرمين، السليمانية','جدة',21.5167190,39.2462714,'🚆'],
  ['مستشفى الملك فيصل التخصصي','جدة، الروضة',21.5590946,39.1484778,'🏥'],
  ['المسجد الحرام','مكة المكرمة',21.4245589,39.8248709,'🕋'],
  ['أبراج الساعة','مكة المكرمة، أجياد',21.4188581,39.8253817,'🏙'],
  ['محطة قطار الحرمين، مكة','مكة المكرمة، الرصيفة',21.4176557,39.7885323,'🚆'],
  ['جبل النور','مكة المكرمة',21.4577836,39.8597322,'⛰'],
  ['منى','مكة المكرمة',21.4153556,39.8925058,'⛺'],
  ['جامعة أم القرى، العابدية','مكة المكرمة',21.3248320,39.9448821,'🎓'],
  ['مكة مول','مكة المكرمة، الجامعة',21.3909367,39.8845719,'🛍'],
  ['مستشفى الملك عبدالعزيز','مكة المكرمة، الزاهر',21.4417766,39.8072584,'🏥'],
  ['المسجد النبوي','المدينة المنورة',24.4686804,39.6111620,'🕌'],
  ['مطار الأمير محمد بن عبدالعزيز الدولي','المدينة المنورة',24.5554858,39.7060859,'✈'],
  ['مسجد قباء','المدينة المنورة',24.4394233,39.6174593,'🕌'],
  ['محطة قطار الحرمين، المدينة','المدينة المنورة، الهدراء',24.4722969,39.6996036,'🚆'],
  ['جبل أحد','المدينة المنورة',24.5227316,39.6182613,'⛰'],
  ['الجامعة الإسلامية','المدينة المنورة',24.4835411,39.5591049,'🎓'],
  ['مطار الملك فهد الدولي','الدمام',26.4673966,49.7988784,'✈'],
  ['كورنيش الدمام','الدمام',26.4628388,50.1130664,'🌊'],
  ['محطة قطار الدمام','الدمام',26.4097444,50.1263080,'🚆'],
  ['كورنيش الخبر','الخبر',26.2691670,50.2191834,'🌊'],
  ['الراشد مول','الخبر، العليا',26.2908764,50.1807165,'🛍'],
  ['الظهران مول','الظهران',26.3060245,50.1699902,'🛍'],
  ['إثراء','الظهران',26.3359398,50.1201194,'🎨'],
  ['جامعة الملك فهد للبترول والمعادن','الظهران',26.3056577,50.1513016,'🎓']
].map(([name, sub, lat, lon, ic]) => ({name, sub, lat, lon, ic}));
// Cities with their own shared corrections: fares differ from city to city, so reports are kept per city.
// A trip belongs to the city its pickup is in; anywhere else is 'other'. Starting rates are fitted to Abha fares.
const CITIES = [
  {id:'riyadh', lat:24.7136, lon:46.6753, r:75},
  {id:'jeddah', lat:21.5433, lon:39.1728, r:60},
  {id:'makkah', lat:21.4225, lon:39.8262, r:30},
  {id:'madinah', lat:24.4686, lon:39.6142, r:40},
  {id:'dammam', lat:26.3600, lon:50.1200, r:50},
  {id:'abha',   lat:18.2700, lon:42.6300, r:70}
];
const cityOf = p => (p && CITIES.find(c => hav(c, p) < c.r) || {id:'other'}).id;
const near = p => { const c = ui.me || {lat:map.getCenter().lat, lon:map.getCenter().lng}; return hav(c, p) < 80; };
const norm = s => s.replace(/[\u064B-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
// Shared prices (Supabase). Fill both to switch it on; the anon key is meant to be public.
// The database only accepts new reports and hands back medians (see supabase.sql).
const SB_URL = 'https://wocflbztikrythrattnz.supabase.co', SB_KEY = 'sb_publishable_8sOZwdrO6OcsjOpSMJiW0Q_GZ7N75FH';
// New-style publishable keys (sb_publishable_…) go in the apikey header only; they are not JWTs.
const sbH = () => ({apikey:SB_KEY});
let CROWD = {};
try { localStorage.removeItem('waffer-crowd'); const c = JSON.parse(localStorage.getItem('waffer-crowd2') || 'null'); if (c) CROWD = c.f || {}; } catch (e) {}
async function loadCrowd(force) {
  if (!SB_URL) return;
  try {
    const c = JSON.parse(localStorage.getItem('waffer-crowd2') || 'null');
    if (!force && c && Date.now() - c.at < 3 * 3600e3) return;
    const rows = await (await fetch(`${SB_URL}/rest/v1/fare_factors?select=city,app,product,t,f,n`, {headers:sbH()})).json();
    if (!Array.isArray(rows)) return;
    const f = {}; for (const r of rows) f[`${r.city ?? ''}|${r.app}|${r.product}|${r.t ?? ''}`] = Math.min(2.5, Math.max(0.4, r.f));
    CROWD = f; localStorage.setItem('waffer-crowd2', JSON.stringify({at:Date.now(), f}));
    if (ui.route && !force) drawResults();
  } catch (e) {}
}
// Correction: this phone's own reports in this city first, then everyone's reports in this city
// (this traffic level, then any time), then everyone's reports from all cities.
// How sure a price is, shown as a range instead of one number. Backed by reports: ±6%. Apps fitted to several
// real trips (q 'fit'): ±8%. Fitted to one short trip (q 'one'): ±15%, wider on long trips. No real fares at all
// (q 'none') and no reports: no number is shown, only "open the app to see the price".
function priceRange(x, km) {
  if (x.a.mine) return {lo:x.p, hi:x.p};
  if (!x.src && x.a.q === 'none') return null;
  const s = x.src ? 0.06 : x.a.q === 'fit' ? 0.08 : km > 30 ? 0.22 : 0.15;
  const lo = Math.round(x.p * (1 - s)), hi = Math.round(x.p * (1 + s));
  return {lo, hi:Math.max(hi, lo + 1)};
}
const rangeTxt = r => r ? (r.lo === r.hi ? `${r.lo}` : `${r.lo}–${r.hi}`) : '';
// Where a product's price comes from: 'mine' (this phone's reports), 'crowd' (people's reports in this city or
// overall) or '' (starting estimate only). Shown as a small badge so people know which prices are backed by reports.
const priceSrc = (id, name, t) => {
  const c = ui.city || 'other';
  if (st.pf && st.pf[`${c}|${id}|${name}`]) return 'mine';
  return CROWD[`${c}|${id}|${name}|${t}`] || CROWD[`${c}|${id}|${name}|`] || CROWD[`|${id}|${name}|${t}`] || CROWD[`|${id}|${name}|`] ? 'crowd' : '';
};
const crowdF = (id, name, t) => {
  const c = ui.city || 'other';
  return (st.pf && st.pf[`${c}|${id}|${name}`]) || CROWD[`${c}|${id}|${name}|${t}`] || CROWD[`${c}|${id}|${name}|`]
    || CROWD[`|${id}|${name}|${t}`] || CROWD[`|${id}|${name}|`] || 1;
};
// Visit counter, in the same Supabase database (see supabase.sql): one row per opening, with the day (Riyadh time),
// whether this phone is new today, and where the visit came from (?src= / utm_source, else the referring site's name).
// No cookies, no IP, no location, no device id. Read the numbers in Supabase → Table Editor → visits_daily / visits_sources.
(function countVisit() {
  if (!SB_URL || navigator.webdriver) return;
  try {
    const day = new Date().toLocaleDateString('en-CA', {timeZone:'Asia/Riyadh'});
    const isNew = localStorage.getItem('waffer-seen') !== day; localStorage.setItem('waffer-seen', day);
    const q = new URLSearchParams(location.search);
    let src = q.get('src') || q.get('utm_source') || '';
    if (!src && document.referrer) { try { const h = new URL(document.referrer).hostname; if (h !== location.hostname) src = h.replace(/^(www|m|l|lm|vm)\./, ''); } catch (e) {} }
    if (!src && matchMedia('(display-mode: standalone)').matches) src = 'app';
    src = (src || 'direct').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40) || 'direct';
    fetch(`${SB_URL}/rest/v1/visits`, {method:'POST', keepalive:true,
      headers:Object.assign({'Content-Type':'application/json', Prefer:'return=minimal'}, sbH()), body:JSON.stringify({new:isNew, src})}).catch(() => {});
  } catch (e) {}
})();

const $ = i => document.getElementById(i);
const $$ = s => document.querySelectorAll(s);
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// ---------- saved state (same key as the first version, so nothing is lost) ----------
let st = {rates:{}, mult:{}, cal:{}, custom:[], recent:[], home:null, work:null, off:[], maxP:null, seats:0};
try { Object.assign(st, JSON.parse(localStorage.getItem('waffer2') || '{}')); } catch (e) {}
for (const k of ['rates','mult','cal']) if (!st[k] || typeof st[k] !== 'object') st[k] = {};
for (const k of ['custom','recent','off']) if (!Array.isArray(st[k])) st[k] = [];
// Corrections saved before cities existed came from Abha trips (the only city with data then).
if (st.pf) for (const k of Object.keys(st.pf)) if (k.split('|').length === 2) { st.pf['abha|' + k] ??= st.pf[k]; delete st.pf[k]; }
const save = () => { try { localStorage.setItem('waffer2', JSON.stringify(st)); } catch (e) {} };

let APPS = [];
const build = () => { APPS = BASE.concat(st.custom.map((x,i) => ({id:x.id, n:esc(x.n), c:PAL[i % PAL.length], r:x.r, mine:1, p:CLS.map(c => esc(x.n) + ' ' + c)}))); };
build();
// An app as priced in one city: pricing.js can give an app its own rates per city (cities:{dammam:{r, mu, sv}}).
const appIn = (a, city = ui.city) => a && a.cities && a.cities[city] ? Object.assign({}, a, a.cities[city]) : a;
const rate = a => Object.assign({}, a.r, st.rates[a.id] || {});
const mult = (c, a) => (a && a.mu ? a.mu[c] : MULT[c]);
const cal = id => st.cal[id] || {f:1, n:0, w:null, wn:0};

let ui = {from:null, to:null, editing:'to', sort:'cheap', cls:'all', when:null, me:null, route:null, items:[], mapPick:false, saveAs:null};

// ---------- screens: home → search → route ----------
function screen(s) { document.body.className = 's-' + s; setTimeout(() => map.resize(), 260); }

// ---------- map ----------
// MapLibre drawing OpenFreeMap vector tiles (free, no key) with our own light style in map-style.json:
// beige land, blue-grey roads, grey labels. Arabic labels are joined by Mapbox's RTL text plugin.
maplibregl.setRTLTextPlugin('https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.3.0/dist/mapbox-gl-rtl-text.js', true).catch?.(() => {});
// Starting area: the Eastern Province (Dammam, Khobar, Dhahran), where prices are measured; then the last view.
const start = st.mv || [26.33, 50.15, 11];
const map = new maplibregl.Map({container:'map', style:'map-style.json', center:[start[1], start[0]], zoom:start[2],
  attributionControl:{compact:true}, pitchWithRotate:false, dragRotate:false, maxZoom:18});
map.touchZoomRotate.disableRotation();
const mapReady = new Promise(r => map.on('load', r));
// iOS and some browsers size the canvas before the layout settles: resize once things have loaded.
mapReady.then(() => map.resize()); addEventListener('load', () => map.resize());
mapReady.then(() => {
  map.addSource('route', {type:'geojson', data:{type:'FeatureCollection', features:[]}});
  map.addLayer({id:'route-case', type:'line', source:'route', filter:['!=', ['get', 'est'], 1], layout:{'line-cap':'round', 'line-join':'round'}, paint:{'line-color':'#ffffff', 'line-width':10}});
  map.addLayer({id:'route-line', type:'line', source:'route', filter:['!=', ['get', 'est'], 1], layout:{'line-cap':'round', 'line-join':'round'}, paint:{'line-color':'#230064', 'line-width':6}});
  map.addLayer({id:'route-est', type:'line', source:'route', filter:['==', ['get', 'est'], 1], paint:{'line-color':'#230064', 'line-width':4, 'line-dasharray':[1.5, 2]}});
});
map.on('moveend', () => { const c = map.getCenter(); st.mv = [+c.lat.toFixed(4), +c.lng.toFixed(4), +map.getZoom().toFixed(1)]; save(); });
const iconHtml = (cls, chip) => `<div class="${cls}"></div>${chip ? `<span class="chip">${chip}</span>` : ''}`;
// A marker with an optional chip above it; m.set(cls, chip) redraws it.
function marker(lat, lon, cls, chip) {
  const el = document.createElement('div'); el.className = 'mkw'; el.innerHTML = iconHtml(cls, chip);
  const m = new maplibregl.Marker({element:el}).setLngLat([lon, lat]).addTo(map);
  m.set = (c, ch) => { el.innerHTML = iconHtml(c, ch); };
  return m;
}
async function showRoute(geo, a, b) {
  await mapReady;
  const coords = geo ? geo.coordinates : [[a.lon, a.lat], [b.lon, b.lat]];
  map.getSource('route').setData({type:'Feature', properties:{est:geo ? 0 : 1}, geometry:{type:'LineString', coordinates:coords}});
  const bb = coords.reduce((bx, c) => bx.extend(c), new maplibregl.LngLatBounds(coords[0], coords[0]));
  map.fitBounds(bb, {padding:{top:190, bottom:Math.round(window.innerHeight * 0.54), left:70, right:70}, duration:500, maxZoom:16});
}
async function clearRoute() { await mapReady; map.getSource('route').setData({type:'FeatureCollection', features:[]}); }
let mFrom = null, mTo = null, mMe = null;

function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2600); }

// ---------- location ----------
function locate(center) {
  if (!navigator.geolocation) { toast('جهازك ما يدعم تحديد الموقع'); return; }
  navigator.geolocation.getCurrentPosition(p => {
    ui.me = {name:ME, lat:p.coords.latitude, lon:p.coords.longitude};
    if (mMe) mMe.setLngLat([ui.me.lon, ui.me.lat]); else mMe = marker(ui.me.lat, ui.me.lon, 'me');
    if (!ui.from || ui.from.name === ME) ui.from = ui.me;
    if (center && !ui.to) map.jumpTo({center:[ui.me.lon, ui.me.lat], zoom:14});
    if (!ui.route) drawSugg();
    if (ui.to) route();
  }, () => toast('ما قدرت أحدد موقعك. اسمح بالموقع أو اختر من وين'), {enableHighAccuracy:true, timeout:10000});
}

// ---------- search (Nominatim: one request a second at most, only after typing stops) ----------
let qTimer = null, lastQ = 0;
// Typing → Photon (komoot), which is built for search-as-you-type.
// Pressing search with no Photon results → one Nominatim request (its policy forbids autocomplete,
// allows at most 1 request a second for the whole app, and asks for caching).
const PHOTON = 'https://photon.komoot.io/api/';
const SA_BBOX = '34.5,16.0,55.7,32.2';
const nomCache = new Map();
let qSeq = 0;
function center() { const c = ui.me || {lat:map.getCenter().lat, lon:map.getCenter().lng}; return c; }
function distTxt(p) { const d = hav(center(), p); return d < 1 ? `${Math.round(d * 1000)} م` : `${d < 10 ? d.toFixed(1) : Math.round(d)} كم`; }
// Well-known places matching the text, nearest first (two cities can have a place with the same name).
function localMatches(q) { const c = center(); return PLACES.filter(p => norm(p.name + ' ' + p.sub).includes(norm(q.trim()))).sort((x, y) => hav(c, x) - hav(c, y)); }
function show(local, remote, title) {
  const seen = new Set(local.map(p => p.name));
  const items = local.concat(remote.filter(x => !seen.has(x.name) && (seen.add(x.name), true)));
  items.forEach(x => x.dist = distTxt(x));
  drawList(items, items.length ? title : 'ما لقيت شي. جرّب اسم ثاني أو حدد على الخريطة', true);
}
function search(q) {
  clearTimeout(qTimer);
  if (q.trim().length < 2) { drawSugg(); return; }
  const ask = ui.editing === 'to' && !ui.saveAs && parseAsk(q);
  if (ask) { ++qSeq; drawList([{name:askLabel(ask), sub:'اضغط، وأقارن لك الأسعار على طول', ic:'✨', ask}], 'فهمت عليك', false); return; }
  const local = localMatches(q);
  if (local.length) show(local, [], 'أماكن مشهورة');
  const seq = ++qSeq;
  qTimer = setTimeout(async () => {
    const c = center();
    try {
      const d = await (await fetch(`${PHOTON}?q=${encodeURIComponent(q)}&limit=10&lat=${c.lat}&lon=${c.lon}&bbox=${SA_BBOX}`)).json();
      if (seq !== qSeq) return;
      ui.lastPhoton = (d.features || []).map(f => {
        const p = f.properties || {};
        const sub = [p.street, p.district || p.locality, p.city || p.county].filter(Boolean).join('، ');
        return {name:p.name || p.street || sub, sub, lat:f.geometry.coordinates[1], lon:f.geometry.coordinates[0], ic:'📍'};
      }).filter(x => x.name);
      ui.lastPhotonQ = q.trim();
      show(local, ui.lastPhoton, 'نتائج البحث');
    } catch (e) { if (!local.length) toast('البحث ما اشتغل، تأكد من النت'); }
  }, 350);
}
async function searchNow(q) {
  q = q.trim(); if (q.length < 2) return;
  clearTimeout(qTimer);
  const ask = ui.editing === 'to' && !ui.saveAs && parseAsk(q);
  if (ask) { runAsk(ask); return; }
  const local = localMatches(q);
  if (ui.lastPhotonQ === q && ui.lastPhoton && ui.lastPhoton.length) { show(local, ui.lastPhoton, 'نتائج البحث'); return; }
  if (nomCache.has(q)) { show(local, nomCache.get(q), 'نتائج البحث'); return; }
  await new Promise(r => setTimeout(r, Math.max(0, 1100 - (Date.now() - lastQ))));
  lastQ = Date.now();
  const c = center();
  try {
    const d = await (await fetch(`${NOM}/search?format=jsonv2&limit=10&countrycodes=sa&accept-language=ar&q=${encodeURIComponent(q)}&viewbox=${c.lon-0.6},${c.lat+0.6},${c.lon+0.6},${c.lat-0.6}`)).json();
    const res = d.map(x => ({name:x.name || x.display_name.split(/[،,]/)[0], sub:x.display_name, lat:+x.lat, lon:+x.lon, ic:'📍'}));
    nomCache.set(q, res);
    show(local, res, 'نتائج البحث');
  } catch (e) { toast('البحث ما اشتغل، تأكد من النت'); }
}

// Monochrome list icons (Obi-style grey circles), keyed by the emoji the data already carries.
const SVG = p => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor">${p}</svg>`;
const IC = {
  home: SVG('<path d="M12 3 2 11h3v9h5v-6h4v6h5v-9h3z"/>'),
  work: SVG('<path d="M9 4h6a2 2 0 0 1 2 2v1h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3V6a2 2 0 0 1 2-2zm0 3h6V6H9z"/>'),
  recent: SVG('<path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm1 5h-2v6l5 3 1-1.7-4-2.3z"/>'),
  me: SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16z"/>'),
  map: SVG('<path d="M9 3 3 5v16l6-2 6 2 6-2V3l-6 2zm0 2.2 6 2v11.6l-6-2z"/>'),
  pin: SVG('<path d="M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/>')
};
IC.rider = SVG('<path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm0 2c-4.4 0-8 2.2-8 5v2h16v-2c0-2.8-3.6-5-8-5z"/>');
IC.ask = SVG('<path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7zM19 15l1 2.5 2.5 1-2.5 1L19 22l-1-2.5-2.5-1 2.5-1z"/>');
const lic = e => IC[{'✨':'ask','🏠':'home','💼':'work','🕘':'recent','◎':'me','🗺':'map','👤':'rider'}[e] || (e ? 'pin' : 'recent')];

function drawList(items, title, withMap) {
  ui.items = items;
  $('listh').textContent = title;
  const rows = items.map((x,i) => `<li><button type="button" data-i="${i}"><span class="lic">${lic(x.ic)}</span><span class="lt"><b>${esc(x.name)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span>${x.dist ? `<span class="ld">${x.dist}</span>` : ''}</button></li>`);
  if (withMap) rows.push(`<li><button type="button" data-map="1"><span class="lic">${IC.map}</span><span class="lt"><b>حدد على الخريطة</b></span></button></li>`);
  $('list').innerHTML = rows.join('') || '<li class="sub">ما فيه نتائج</li>';
}

// The last comparison, kept on the phone: shown first on the home list and opened again in one tap
// (the road distance is cached too, so it comes back at once). Its prices are worked out again for the current time.
const LK = 'waffer-last';
function saveLast() {
  if (!ui.from || !ui.to || !ui.route) return;
  try { localStorage.setItem(LK, JSON.stringify({from:ui.from, to:ui.to, cls:ui.cls, sort:ui.sort, at:Date.now(),
    best:(ui.list || []).filter(x => x.r).map(x => ({n:x.name, t:priceTxt(x)}))[0] || null})); } catch (e) {}
}
function lastSearch() { try { const v = JSON.parse(localStorage.getItem(LK) || 'null'); return v && Date.now() - v.at < 7 * 864e5 ? v : null; } catch (e) { return null; } }
function drawSugg() {
  const L = !ui.saveAs && ui.editing === 'to' && lastSearch();
  const items = [
    st.home ? Object.assign({}, st.home, {name:'البيت', sub:st.home.addr || '', ic:'🏠'}) : {name:'البيت', sub:'اضغط عشان تحفظه', ic:'🏠', set:'home'},
    st.work ? Object.assign({}, st.work, {name:'العمل', sub:st.work.addr || '', ic:'💼'}) : {name:'العمل', sub:'اضغط عشان تحفظه', ic:'💼', set:'work'}
  ];
  if (ui.editing === 'from' && ui.me) items.unshift(Object.assign({}, ui.me, {sub:'', ic:'◎'}));
  if (ui.editing === 'from' && !ui.saveAs) items.unshift({name:'الراكب شخص ثاني؟', sub:'الصق موقعه، أو اطلبه منه بالواتساب', ic:'👤', rider:1});
  if (L) items.unshift({name:`↻ آخر مقارنة: ${L.to.name}`, sub:`من ${L.from.name}` + (L.best ? ` · كان أرخص خيار ${L.best.t}` : '') + ` · ${ago(L.at)}`, ic:'🕘', last:L});
  st.recent.slice(0, 6).forEach(x => items.push(Object.assign({}, x, {ic:'🕘'})));
  const rn = new Set(st.recent.map(x => x.name));
  PLACES.filter(p => near(p) && !rn.has(p.name)).forEach(p => items.push(p));
  drawList(items, ui.saveAs ? (ui.saveAs === 'home' ? 'ابحث عن عنوان البيت' : 'ابحث عن عنوان العمل') : (ui.editing === 'from' ? 'من وين؟' : document.body.classList.contains('s-search') ? 'اكتب المكان، أو المشوار كامل: «من البيت للمطار بكرة 5 العصر»' : ''), true);
}

function pick(p) {
  if (p.last) {
    ui.to = p.last.to; ui.from = p.last.from.name === ME && ui.me ? ui.me : p.last.from;
    setCls(p.last.cls || 'all'); setSort(p.last.sort || 'cheap'); ui.updated = null;
    $('q').value = ''; $('q').blur(); route(); return;
  }
  if (p.set) { ui.saveAs = p.set; $('q').value = ''; $('q').placeholder = p.set === 'home' ? 'عنوان البيت' : 'عنوان العمل'; $('q').focus(); drawSugg(); return; }
  const pt = {name:p.name, lat:p.lat, lon:p.lon};
  if (ui.saveAs) {
    st[ui.saveAs] = {name:ui.saveAs === 'home' ? 'البيت' : 'العمل', addr:p.name, lat:p.lat, lon:p.lon}; save();
    toast(ui.saveAs === 'home' ? 'انحفظ البيت' : 'انحفظ العمل');
    ui.saveAs = null; $('q').placeholder = 'وين تبي تروح؟'; $('q').value = ''; drawSugg(); return;
  }
  if (p.name !== ME && p.name !== ONMAP && p.ic !== '🏠' && p.ic !== '💼') {
    st.recent = [Object.assign({}, pt, {sub:p.sub || ''})].concat(st.recent.filter(x => x.name !== pt.name)).slice(0, 8);
    save();
  }
  ui[ui.editing] = pt;
  if (!ui.from) ui.from = ui.me;
  $('q').value = ''; $('q').blur();
  if (!ui.from) { ui.editing = 'from'; toast('اختر من وين'); openSearch('from'); return; }
  route();
}

// ---------- sentence search ----------
// The customer can type the whole trip in one line, the way people say it: «من البيت للمطار بكرة 5 العصر»,
// «وديني النخيل مول الحين عائلي», «اروح الدوام بعد نص ساعة». Read here on the phone with simple rules (no AI,
// nothing sent anywhere); the places are then looked up like a normal search.
const CLS_N = {'1':'أولوية', '2':'راحة', '3':'فاخرة', '4':'عائلية'};
const PERIOD = '(الصبح|صباحا|الفجر|فجرا|الظهر|ظهرا|العصر|عصرا|المغرب|الليل|بالليل|ليلا|مساء|المسا|ص|م)';
function askWhen(n) {
  const now = new Date();
  const rel = n.match(/بعد\s+(?:(نص|ربع)\s+ساعه|ساعتين|ساعه|(\d+)\s*(دقيقه|دقايق|دقائق|ساعات|ساعه|د))/);
  if (rel) return {d:new Date(+now + (rel[1] === 'نص' ? 30 : rel[1] === 'ربع' ? 15 : /ساعتين/.test(rel[0]) ? 120 : rel[2] ? +rel[2] * (/ساع/.test(rel[3]) ? 60 : 1) : 60) * 6e4), re:rel[0]};
  const day = /بعد\s*بكر/.test(n) ? 2 : /بكر|باكر|غدا|غدوه/.test(n) ? 1 : 0;
  const tm = n.match(new RegExp(`(?:الساعه|ساعه)\\s*(\\d{1,2})(?:[:.](\\d{2}))?(?:\\s*و?\\s*(نص|ربع))?(?:\\s*${PERIOD}(?=\\s|$))?`)) ||
             n.match(new RegExp(`(?:^|\\s)(\\d{1,2})(?:[:.](\\d{2}))?(?:\\s*و?\\s*(نص|ربع))?\\s*${PERIOD}(?=\\s|$)`)) ||
             (day ? n.match(/(?:^|\s)(\d{1,2})(?:[:.](\d{2}))?(?=\s|$)()()/) : null);
  if (!tm) {
    if (/(?:^|\s)(الحين|الان|حالا|اللحين)(?=\s|$)/.test(n)) return {d:null, now:1};
    if (!day) return null;
    const d = new Date(+now + day * 864e5); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1); return {d};
  }
  let h = +tm[1], m = tm[2] ? +tm[2] : tm[3] === 'نص' ? 30 : tm[3] === 'ربع' ? 15 : 0; const p = tm[4] || '';
  if (h > 23 || m > 59) return null;
  const d = new Date(now); d.setDate(d.getDate() + day); d.setSeconds(0, 0);
  if (/صبح|صباح|فجر|^ص$/.test(p)) h = h === 12 ? 0 : h;
  else if (/ظهر/.test(p)) h = h === 12 ? 12 : h <= 4 ? h + 12 : h;
  else if (/ليل/.test(p)) { if (h === 12 || h <= 4) { h = h % 12; if (!day) d.setDate(d.getDate() + 1); } else if (h < 12) h += 12; }
  else if (p) h = h < 12 ? h + 12 : h;
  else if (h <= 12) {                     // no period: the next 5 o'clock that is still ahead (5 am, else 5 pm)
    const am = h % 12, pm = h === 12 ? 12 : h + 12;
    if (day) h = h >= 7 && h <= 11 ? am : pm;
    else { const t = now.getHours() + now.getMinutes() / 60; h = am + m / 60 > t ? am : pm + m / 60 > t ? pm : am; if (h === am && am + m / 60 <= t) d.setDate(d.getDate() + 1); }
  }
  d.setHours(h, m);
  if (!day && d < now - 3e5) d.setDate(d.getDate() + 1);
  return {d, re:tm[0]};
}
function parseAsk(raw) {
  let s = toLatin(raw).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[؟?!،,.]+(?=\s|$)/g, ' ');
  let n = norm(s).toLowerCase();
  if (n.trim().length < 4) return null;
  const blank = re => n.replace(new RegExp(re.source, 'g'), (mt, ...a) => { const i = a[a.length - 2]; s = s.slice(0, i) + ' '.repeat(mt.length) + s.slice(i + mt.length); n = n.slice(0, i) + ' '.repeat(mt.length) + n.slice(i + mt.length); return mt; });
  const out = {}; let hint = 0;
  const w = askWhen(n);
  if (w) { hint = 1; out.when = w.d; if (w.re) blank(new RegExp(w.re.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))); }
  blank(/(?:^|\s)(بعد\s*بكر[هةا]?|بكر[هةا]|باكر|غدا|غدوه|اليوم|الحين|الان|حالا|اللحين|الساعه)(?=\s|$)/);
  const cl = [[/(عائلي|عايلي|عائليه|عايليه|عايله|عائله|xl|[5-7]\s*ركاب|سياره\s*كبيره|كبيره)/, '4'], [/(فخم|فخمه|فاخر|فاخره|vip|بلاك|black|لكس|لكزس)/, '3'],
    [/(مريح|مريحه|راحه|comfort|كومفورت)/, '2'], [/(اولويه|priority)/, '1'], [/(عادي|عاديه|رخيص|رخيصه|ارخص|الارخص)/, null]];
  for (const [re, c] of cl) { const r = new RegExp(`(?:^|\\s)(?:ب|بال|ال)?${re.source}(?=\\s|$)`); if (r.test(n)) { if (c) out.cls = c; if (/رخيص|ارخص/.test(n.match(r)[0])) out.sort = 'cheap'; hint = 1; blank(r); } }
  const fast = /(?:^|\s)(اسرع|الاسرع|مستعجل|مستعجله|بسرعه|ضروري)(?=\s|$)/; if (fast.test(n)) { hint = 1; blank(fast); }
  const verb = /^\s*(?:(?:ابي|ابغي|ابغا|ابا|بغيت|ودي|وديني|وصلني|اروح|بروح|رايح|رايحه|نروح|مشوار|كم|بكم|سعر|المشوار|يوديني|توديني|روحه|ابغي اروح)\s+)+/;
  if (verb.test(n)) { hint = 1; blank(verb); }
  blank(/(?:^|\s)(بسياره|سياره|تاكسي|كابتن|لو سمحت|الله يعافيك|يا|المشوار|مشوار)(?=\s|$)/);
  // words with their place in the text (s and n keep the same length, so a place is cut from s, which keeps ة and أ)
  const W = [...n.matchAll(/\S+/g)].map(x => ({w:x[0], i:x.index, e:x.index + x[0].length}));
  const cut = (a, b) => a < W.length ? s.slice(W[a].i, W[Math.min(b, W.length) - 1].e).replace(/\s+/g, ' ').trim() : '';
  const fromAt = W.findIndex(x => x.w === 'من');
  const isTo = x => /^(الي|حتي|لين|لحد|لعند|عند)$/.test(x.w);
  const toWord = (x, k) => isTo(x) ? cut(k + 1, W.length) : /^لل\S{2,}/.test(x.w) ? 'ال' + s.slice(x.i + 2, W[W.length - 1].e).trim() : /^ل\S{3,}/.test(x.w) && !/^(لولو|لؤلؤ|لاند|لافي)/.test(x.w) ? s.slice(x.i + 1, W[W.length - 1].e).trim() : null;
  if (fromAt >= 0) {
    for (let k = fromAt + 2; k < W.length; k++) { const t = toWord(W[k], k); if (t != null) { out.from = cut(fromAt + 1, k); out.to = t; break; } }
    if (!out.to) return null;                   // «من …» with nowhere to go: a normal search
  } else if (W.length) {
    const k = W.findIndex(isTo);
    out.to = k >= 0 ? cut(k + 1, W.length) : (toWord(W[0], 0) ?? cut(0, W.length));
    if (!out.from && k > 0) out.from = cut(0, k);
  }
  out.to = (out.to || '').trim(); if (out.from) out.from = out.from.trim();
  if (!out.to || out.to.length < 2) return null;
  if (!(out.from || hint)) return null;
  return out;
}
const PLACE_KW = [[/^(بيتي|البيت|بيتنا|منزلي|المنزل|بيت)$/, 'home', 'البيت'], [/^(دوامي|الدوام|دوام|الشغل|شغلي|العمل|عملي|المكتب|مكتبي)$/, 'work', 'الدوام'],
  [/^(هنا|موقعي|مكاني|عندي|انا|مكاني الحين)$/, 'me', 'موقعك']];
const kwOf = t => PLACE_KW.find(([re]) => re.test(norm(t || '').trim()));
function askLabel(a) {
  const nm = t => { const k = kwOf(t); return k ? k[2] : t; };
  const day = d => { const t = new Date(); t.setHours(0, 0, 0, 0); const x = new Date(d); x.setHours(0, 0, 0, 0); const k = Math.round((x - t) / 864e5); return k === 0 ? 'اليوم' : k === 1 ? 'بكرة' : d.toLocaleDateString('ar-SA-u-nu-latn', {weekday:'long'}); };
  return [(a.from ? `من ${nm(a.from)} ` : '') + `إلى ${nm(a.to)}`, a.when ? `${day(a.when)} ${hm(a.when)}` : a.when === null ? 'الحين' : '',
    a.cls ? CLS_N[a.cls] : ''].filter(Boolean).join(' · ');
}
async function findPlace(t) {
  const k = kwOf(t);
  if (k) { const v = k[1] === 'me' ? ui.me : st[k[1]]; return v ? {name:k[1] === 'me' ? ME : v.name, lat:v.lat, lon:v.lon} : {missing:k[1]}; }
  if (/^ال?مطار$/.test(norm(t).trim())) { const c = center(); const a = PLACES.filter(p => /^مطار/.test(p.name)).sort((x, y) => hav(c, x) - hav(c, y))[0]; if (a) return a; }
  const loc = localMatches(t).concat(/^ال/.test(t) ? localMatches(t.slice(2)) : []);
  if (loc.length) return loc[0];
  const c = center();
  try {
    const d = await (await fetch(`${PHOTON}?q=${encodeURIComponent(t)}&limit=1&lat=${c.lat}&lon=${c.lon}&bbox=${SA_BBOX}`)).json();
    const f = (d.features || [])[0];
    if (f) { const p = f.properties || {}; return {name:p.name || p.street || t, lat:f.geometry.coordinates[1], lon:f.geometry.coordinates[0]}; }
  } catch (e) {}
  try {
    await new Promise(r => setTimeout(r, Math.max(0, 1100 - (Date.now() - lastQ)))); lastQ = Date.now();
    const d = await (await fetch(`${NOM}/search?format=jsonv2&limit=1&countrycodes=sa&accept-language=ar&q=${encodeURIComponent(t)}&viewbox=${c.lon-0.6},${c.lat+0.6},${c.lon+0.6},${c.lat-0.6}`)).json();
    if (d[0]) return {name:d[0].name || d[0].display_name.split(/[،,]/)[0], lat:+d[0].lat, lon:+d[0].lon};
  } catch (e) {}
  return null;
}
async function runAsk(a) {
  $('q').blur(); $('listh').textContent = 'لحظة، أدور على المكان…';
  const [to, from] = await Promise.all([findPlace(a.to), a.from ? findPlace(a.from) : Promise.resolve(ui.me ? ui.me : null)]);
  if (a.when !== undefined) setWhen(a.when);
  if (a.cls) setCls(a.cls); if (a.sort) setSort(a.sort);
  track('ask_search', {from:!!a.from, when:a.when !== undefined, cls:a.cls || '', sort:a.sort || ''});
  const miss = x => x && x.missing ? (x.missing === 'home' ? 'البيت' : x.missing === 'work' ? 'الدوام' : 'موقعك') : null;
  const remember = (x, raw) => { if (x && !x.missing && x.name !== ME && !kwOf(raw)) st.recent = [{name:x.name, lat:x.lat, lon:x.lon, sub:''}].concat(st.recent.filter(r => r.name !== x.name)).slice(0, 8); };
  if (from && !from.missing) ui.from = from;
  if (to && !to.missing) ui.to = to;
  remember(from, a.from); remember(to, a.to); save();
  ui.updated = null; ui.sel = 0; $('q').value = '';
  if (!to || to.missing) { const m = miss(to); ui.to = null; openSearch('to'); if (m === 'البيت' || m === 'الدوام') { toast(`ما حفظت ${m} للحين، اضغط عليه واحفظه`); } else { $('q').value = a.to; search(a.to); toast(`ما لقيت «${a.to}»، اختره من القائمة`); } return; }
  if (a.from && (!from || from.missing)) { const m = miss(from); ui.from = null; openSearch('from'); if (m === 'موقعك') toast('ما قدرت أحدد موقعك. اختر من وين'); else if (m) toast(`ما حفظت ${m} للحين، اختر من وين`); else { $('q').value = a.from; search(a.from); toast(`ما لقيت «${a.from}»، اختره من القائمة`); } return; }
  if (!ui.from) { ui.editing = 'from'; openSearch('from'); toast('اختر من وين'); return; }
  route();
}

function openSearch(which) {
  ui.editing = which;
  screen('search');
  $('q').placeholder = which === 'from' ? 'من وين؟' : 'وين تبي تروح؟';
  drawSugg();
  setTimeout(() => $('q').focus(), 50);
}
function goHome() {
  hideAskBar();
  ui.to = null; ui.route = null; ui.editing = 'to'; ui.saveAs = null;
  if (ui.me) ui.from = ui.me;
  for (const m of [mFrom, mTo]) if (m) m.remove();
  mFrom = mTo = null; clearRoute();
  $('q').value = ''; $('q').placeholder = 'وين تبي تروح؟';
  screen('home'); drawSugg();
}

// ---------- route ----------
function hav(a, b) {
  const R = 6371, d = x => x * Math.PI / 180, dl = d(b.lat - a.lat), dp = d(b.lon - a.lon);
  const h = Math.sin(dl/2)**2 + Math.cos(d(a.lat)) * Math.cos(d(b.lat)) * Math.sin(dp/2)**2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
// Traffic level at a time, by the city's peak hours in pricing.js: 2 rush hour (work days), 1 busy, 0 normal.
function trafficAt(dt, city = ui.city) {
  const P = PRICING.peaks[city] || PRICING.peaks.default, h = dt.getHours() + dt.getMinutes() / 60;
  const inAny = rs => (rs || []).some(([a, b]) => h >= a && h < b), work = P.work.includes(dt.getDay());
  if (work && inAny(P.rush)) return 2;
  if (inAny(work ? P.busy : P.weekendBusy)) return 1;
  return 0;
}
// Price factor of the areas the trip starts or ends in (airports…), from pricing.js. 1 when none applies.
// A zone's factor for one app (and product): apps:{'careem|كريم Go توفير':1.21, careem:1.66}, else f.
const zoneF = (id, name) => (PRICING.zones || []).reduce((f, z) => f * ((ui.from && hav(z, ui.from) < z.r) || (ui.to && hav(z, ui.to) < z.r) ? ((z.apps && (z.apps[id + '|' + name] || z.apps[id])) || z.f) : 1), 1);
const hm = d => d.toLocaleTimeString('ar-SA-u-nu-latn', {hour:'numeric', minute:'2-digit'});

// ---------- road distance ----------
// Free public routers, tried in order, each given a few seconds: the OSRM run by FOSSGIS for openstreetmap.org,
// the OSRM project's demo, then FOSSGIS's Valhalla. Road distance does not change with the hour, so each answer
// is kept on the phone (last 300 trips) and reused. If none answers, a straight-line estimate is used and marked.
const ROUTERS = [
  {n:'fossgis-osrm', url:(a, b) => `https://routing.openstreetmap.de/routed-car/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=simplified&geometries=geojson`, read:osrmRead},
  {n:'osrm-demo', url:(a, b) => `https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=simplified&geometries=geojson`, read:osrmRead},
  {n:'valhalla', url:(a, b) => 'https://valhalla1.openstreetmap.de/route?json=' + encodeURIComponent(JSON.stringify({
    locations:[{lat:a.lat, lon:a.lon}, {lat:b.lat, lon:b.lon}], costing:'auto', units:'kilometers', directions_type:'none'})), read:valhallaRead}
];
function osrmRead(d) {
  const r = d && d.routes && d.routes[0]; if (!r) return null;
  return {km:r.distance / 1000, mins:r.duration / 60, geo:r.geometry};
}
function valhallaRead(d) {
  const t = d && d.trip; if (!t || !t.summary) return null;
  const coords = t.legs && t.legs[0] && t.legs[0].shape ? poly6(t.legs[0].shape) : null;
  return {km:t.summary.length, mins:t.summary.time / 60, geo:coords && coords.length > 1 ? {type:'LineString', coordinates:coords} : null};
}
// Google encoded polyline with 6 decimals (Valhalla's shape) → [[lon, lat], ...], thinned to at most ~400 points.
function poly6(str) {
  const out = []; let i = 0, lat = 0, lon = 0;
  while (i < str.length) {
    for (const k of [0, 1]) {
      let shift = 0, res = 0, c;
      do { c = str.charCodeAt(i++) - 63; res |= (c & 31) << shift; shift += 5; } while (c >= 32);
      const v = res & 1 ? ~(res >> 1) : res >> 1;
      if (k === 0) lat += v; else lon += v;
    }
    out.push([lon / 1e6, lat / 1e6]);
  }
  const step = Math.ceil(out.length / 400);
  return step > 1 ? out.filter((_, j) => j % step === 0 || j === out.length - 1) : out;
}
const RKEY = 'waffer-routes';
let RCACHE = {};
try { RCACHE = JSON.parse(localStorage.getItem(RKEY) || '{}') || {}; } catch (e) {}
const rk = (a, b) => [a.lat, a.lon, b.lat, b.lon].map(x => x.toFixed(3)).join(',');   // ~100 m
function rsave(k, v) {
  RCACHE[k] = Object.assign({at:Date.now()}, v);
  const ks = Object.keys(RCACHE); if (ks.length > 300) ks.sort((x, y) => RCACHE[x].at - RCACHE[y].at).slice(0, ks.length - 300).forEach(x => delete RCACHE[x]);
  try { localStorage.setItem(RKEY, JSON.stringify(RCACHE)); } catch (e) { RCACHE = {}; try { localStorage.removeItem(RKEY); } catch (e2) {} }
}
async function roadRoute(a, b) {
  const k = rk(a, b), hit = RCACHE[k];
  if (hit && Date.now() - hit.at < 30 * 864e5) return {km:hit.km, mins:hit.mins, geo:hit.geo, real:true};
  for (const R of ROUTERS) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 4500);
    try {
      const res = await fetch(R.url(a, b), {signal:ctl.signal});
      const v = res.ok ? R.read(await res.json()) : null;
      if (v && v.km > 0 && v.mins > 0) { rsave(k, v); return Object.assign(v, {real:true}); }
    } catch (e) {} finally { clearTimeout(timer); }
  }
  // Nobody answered: straight line × 1.3 for the road, ~30 km/h in town then ~60 km/h on highways.
  const km = hav(a, b) * 1.3;
  return {km, mins:km < 8 ? km / 30 * 60 : 16 + (km - 8), geo:null, real:false};
}

let routeSeq = 0;
async function route() {
  const a = ui.from, b = ui.to; if (!a || !b) return;
  // Same destination again (the location fix came in, or the trip was put back after an app): keep the chosen
  // option and the price box. A new destination starts clean.
  const same = ui.route && ui.lastTo && hav(ui.lastTo, b) < 0.05;
  if (same) { if (!ui.keep && ui.list && ui.list[ui.sel]) ui.keep = {app:ui.list[ui.sel].a.id, product:ui.list[ui.sel].name}; }
  else hideAskBar();
  ui.lastTo = b;
  screen('route');
  $('fromT').textContent = a.name; $('toT').textContent = b.name;
  const seq = ++routeSeq;
  ui.sel = 0; ui.list = [];
  $('trip').textContent = 'نحسب الأسعار…'; $('book').classList.add('hide');
  $('res').innerHTML = '<li class="sk"></li>'.repeat(5);
  const r = await roadRoute(a, b);
  if (seq !== routeSeq) return;
  const {km, mins, geo, real} = r;
  ui.route = {km, mins, real, geo}; ui.city = cityOf(a); ui.updated = Date.now();
  drawMap();
  drawResults();
}
function drawMap() {
  const a = ui.from, b = ui.to, R = ui.route; if (!a || !b || !R) return;
  for (const m of [mFrom, mTo]) if (m) m.remove();
  const t = trafficAt(ui.when || new Date()), mins = R.mins * SLOW[t];
  mFrom = marker(a.lat, a.lon, a.name === ME ? 'nomk' : 'mk');
  mTo = marker(b.lat, b.lon, 'mk to', `<bdi dir="ltr">${Math.round(mins)}</bdi> د مشوار`);
  setTimeout(() => showRoute(R.geo, a, b), 280);
}

// Chips on the map: only the drive time. Where the captains are and how soon one comes is known only inside each
// app (no app shares its cars with us), so no pickup time is shown unless this person reported one for that app.
function chips() {
  const R = ui.route, x = ui.list && ui.list[ui.sel]; if (!R || !mFrom || !mTo) return;
  const m = R.mins * SLOW[trafficAt(ui.when || new Date())];
  mFrom.set(ui.from.name === ME ? 'nomk' : 'mk', x && x.eta.real ? `<bdi dir="ltr">${Math.round((x.eta.lo + x.eta.hi) / 2)}</bdi> د` : '');
  mTo.set('mk to', `<bdi dir="ltr">${Math.round(m)}</bdi> د مشوار`);
}
function rideHref(x) {
  const a = ui.from, b = ui.to, s = STORE[x.a.id];
  if (x.a.id === 'uber') return `https://m.uber.com/ul/?action=setPickup` +
    (a && a.name !== ME ? `&pickup[latitude]=${a.lat}&pickup[longitude]=${a.lon}&pickup[nickname]=${encodeURIComponent(a.name)}` : '&pickup=my_location') +
    `&dropoff[latitude]=${b.lat}&dropoff[longitude]=${b.lon}&dropoff[nickname]=${encodeURIComponent(b.name)}&dropoff[formatted_address]=${encodeURIComponent(b.name)}`;
  if (!s) return '';
  // Bolt on iPhone: its old Taxify link opens a booking with the destination filled in (checked on the owner's
  // iPhone, Dec 2026), and takes a chosen pickup point the same way (pickup_latitude/_longitude/_title, also checked).
  if (IOS && x.a.id === 'bolt') return 'taxify://action/bookaride?' +
    (a && a.name !== ME ? `pickup_latitude=${a.lat}&pickup_longitude=${a.lon}&pickup_title=${encodeURIComponent(a.name)}` : 'pickup=my_location') +
    `&dropoff_latitude=${b.lat}&dropoff_longitude=${b.lon}&dropoff_title=${encodeURIComponent(b.name)}`;
  if (IOS) return s.scheme || s.ios;
  // Android: open the installed app by its package name; Chrome falls back to the Play Store page if it is missing.
  return s.pkg ? `intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${s.pkg};S.browser_fallback_url=${encodeURIComponent(s.android)};end` : s.android;
}
function updBook() {
  const x = ui.list && ui.list[ui.sel];
  $('book').classList.toggle('hide', !x);
  if (!x) return;
  const href = rideHref(x);
  $('bookGo').classList.toggle('hide', !href);
  $('bookGo').href = href || '#';
  $('bookGo').target = /^https?:/.test(href) ? '_blank' : '_self';
  const why = x.why && x.why[0] ? `<span class="why">${x.why[0]}${x.why[0] === 'الأرخص' && x.save >= 1 ? ` · توفر ${x.save} ريال` : ''}</span>` : '';
  $('bookGo').innerHTML = `<span>${x.r ? `اطلب في ${x.a.n}، <bdi>${priceTxt(x)}</bdi>` : `افتح ${x.a.n} وشوف السعر`}</span>${why}`;
}
// Apps whose link already carries the destination: Uber everywhere, Bolt on iPhone.
const fillsDest = x => x && (x.a.id === 'uber' || (IOS && x.a.id === 'bolt'));
async function copyDest(x, quiet) {
  if (!x || fillsDest(x) || !STORE[x.a.id] || !ui.to) return;
  try { await navigator.clipboard.writeText(ui.to.name); track('promo_copy', {what:'destination', app:x.a.id}); if (!quiet) toast('نسخنا الوجهة، الصقها في ' + x.a.n); } catch (e) {}
}

// ---------- results ----------
function etaFor(k, range, f = 1) {
  if (k.w != null) { const w = k.w * f; return {lo:Math.max(1, Math.round(w - 1)), hi:Math.round(w + 2), real:true}; }
  const h = (ui.when || new Date()).getHours(), night = h < 6 ? 2 : 0;
  return {lo:range[0] + night, hi:range[1] + night, real:false};
}
function filterCount() { return st.off.length + (st.maxP ? 1 : 0) + (st.seats ? 1 : 0); }
// A price this person typed or read from a screenshot for this same trip, in the last 6 hours: shown as is.
const SEEN_MS = 6 * 3600e3;
const tripKey = () => ui.from && ui.to ? rk(ui.from, ui.to) : '';
const seenOf = (id, name) => { const v = st.seenP && st.seenP[`${tripKey()}|${id}|${name}`]; return v && Date.now() - v.at < SEEN_MS ? v : null; };
// "الحين" / "قبل 5 د" / "قبل 3 س" / "قبل 2 يوم"
const ago = at => { const m = (Date.now() - at) / 6e4; return m < 1 ? 'الحين' : m < 60 ? `قبل ${Math.round(m)} د` : m < 1440 ? `قبل ${Math.round(m / 60)} س` : `قبل ${Math.round(m / 1440)} يوم`; };
// The badge under a price: where it comes from, and since when.
function srcBadge(x) {
  if (x.exact) return `<small class="ok">✓ من أسعارك · ${ago(x.exact.at)}</small>`;
  if (x.src === 'mine') { const at = st.pfAt && st.pfAt[`${ui.city || 'other'}|${x.a.id}|${x.name}`]; return `<small class="ok">✓ من أسعارك${at ? ' · ' + ago(at) : ''}</small>`; }
  if (x.src === 'crowd') return '<small class="ok">✓ من أسعار الناس</small>';
  return '';
}
const priceHtml = x => !x.r ? '<small class="unk">السعر داخل التطبيق</small>'
  : x.exact ? `<bdi dir="ltr">${x.p.toFixed(2)}</bdi><small>ر.س</small>`
  : `<bdi dir="ltr">${rangeTxt(x.r)}</bdi><small>ريال</small>`;
const priceTxt = x => !x.r ? '' : x.exact ? `${x.p.toFixed(2)} ر.س` : `${rangeTxt(x.r)} ريال`;
// Why an option stands out, among what is on screen now (follows the class filter and the sort):
// the cheapest known price, the quickest pickup, and with "all classes" the biggest saving against
// the dearest option of the same class.
function markWhy(list) {
  for (const x of list) { x.why = []; x.save = 0; }
  const known = list.filter(x => x.r); if (!known.length) return;
  const top = {}; for (const x of known) top[x.c] = Math.max(top[x.c] || 0, x.p);
  for (const x of known) x.save = Math.round(top[x.c] - x.p);
  const cheap = known.reduce((m, x) => x.p < m.p ? x : m);
  cheap.why.push('الأرخص');
  if (ui.cls === 'all') {
    const best = known.filter(x => x !== cheap && x.save >= 2).sort((a, b) => b.save - a.save)[0];
    if (best && best.save > cheap.save) best.why.push('أعلى توفير');
  }
}
function drawResults() {
  const R = ui.route; if (!R) return;
  const t = trafficAt(ui.when || new Date());
  const mins = R.mins * SLOW[t];
  // Kept short: distance and time, plus traffic only when it is not normal.
  const facts = [`<span><b>${R.km.toFixed(1)}</b> كم · <b>${Math.round(mins)}</b> دقيقة</span>`];
  if (t === 1) facts.push('<span>الشارع زحمة</span>');
  if (ui.when) facts.push(`<span>${esc(ui.when.toLocaleString('ar-SA-u-nu-latn', {weekday:'long', hour:'numeric', minute:'2-digit'}))}</span>`);
  if (!R.real) facts.push('<span>مسافة تقديرية</span>');
  // Prices are measured in the Eastern Province first; elsewhere they are rougher, so say it.
  if (ui.city !== 'dammam') facts.push('<span class="warn">📍 وفِّر الحين في الشرقية. أسعار هذي المدينة تقريبية أكثر</span>');
  // Rush hour: the apps raise prices on their own when cars are few, so say the price can move.
  if (t === 2) facts.push('<span class="warn">⚡ وقت ذروة، السعر ممكن يرتفع</span>');
  ui.updated = ui.updated || Date.now();
  facts.push(`<button type="button" id="refresh" class="refresh" aria-label="حدّث الأسعار، آخر تحديث ${hm(new Date(ui.updated))}">↻</button>`);
  $('trip').innerHTML = facts.join('');
  const fc = filterCount(); $('fcount').textContent = fc; $('fcount').classList.toggle('hide', !fc);
  let list = [];
  for (const a0 of APPS) {
    const a = appIn(a0);
    if (st.off.includes(a.id)) continue;
    if (ui.cls === 'x' && !a.mine) continue;
    for (const c of (ui.cls === 'all' || ui.cls === 'x') ? [0,1,2,3,4] : [+ui.cls]) {
      if (st.seats && c !== 4) continue;
      const mu = mult(c, a); if (!mu) continue;
      const r = rate(a);
      const raw = Math.max(r.min * mu[0], (r.b + r.k * R.km + r.m * mins) * SURGE[t] * mu[0] + mu[1]);
      const k = cal(a.id), p = raw * zoneF(a.id, a.p[c]) * k.f * crowdF(a.id, a.p[c], t);
      list.push({a, c, raw, p, w:k.w, name:a.p[c], src:priceSrc(a.id, a.p[c], t), eta:etaFor(k, ETA[c])});
      // A variant of the normal class: its factor f and an optional fixed extra (SAMA Lady is about 1.16× + 4.6).
      if (c === 0 && a.sv) for (const [svName, svF, svAdd = 0] of a.sv) {
        const sraw = Math.max(r.min * svF, raw * svF + svAdd), sp = sraw * zoneF(a.id, svName) * k.f * crowdF(a.id, svName, t);
        list.push({a, c, raw:sraw, p:sp, w:k.w, name:svName, saver:1, svF, svAdd, src:priceSrc(a.id, svName, t), eta:etaFor(k, ETA.saver, 1.8)});
      }
    }
  }
  for (const x of list) {
    x.est = x.p;   // our estimate, kept to measure how far off it was
    const e = seenOf(x.a.id, x.name);
    if (e) { x.exact = e; x.p = e.v; x.r = {lo:e.v, hi:e.v}; x.src = 'mine'; }
    else x.r = priceRange(x, R.km);
  }
  if (st.maxP) list = list.filter(x => !(x.r && x.r.lo > st.maxP));
  ui.list = list;
  const unk = x => x.r ? 0 : 1;
  list.sort((x, y) => unk(x) - unk(y) || x.p - y.p);
  markWhy(list);
  const tip = laterTip(list);
  if (tip) { $('trip').insertAdjacentHTML('beforeend', `<button type="button" id="later" class="tip" data-at="${+tip.d}">💡 لو تطلع ${tip.lbl}، توفر قرابة <bdi dir="ltr">${tip.save}</bdi> ريال</button>`); }
  // Pickup time only from this person's own reports for that app; otherwise nothing (no made-up times).
  const wait = x => x.eta.real ? `<span>وصل لك خلال <bdi dir="ltr">${x.eta.lo}-${x.eta.hi}</bdi> د آخر مرة</span>` : '';
  if (ui.keep) { const j = list.findIndex(x => x.a.id === ui.keep.app && x.name === ui.keep.product); if (j >= 0) ui.sel = j; ui.keep = null; }
  if (!(ui.sel < list.length)) ui.sel = 0;
  if (!list.length) { $('res').innerHTML = '<li class="empty">ما فيه خيار يناسب الفلاتر. خفّف الفلاتر عشان تطلع لك خيارات.</li>'; updBook(); chips(); return; }
  $('res').innerHTML = list.map((x, j) => `<li><button type="button" data-i="${j}" aria-pressed="${j === ui.sel}"${x.flash ? ' class="flash"' : ''}>
      <span class="av" style="background:${x.a.c}">${x.a.n.charAt(0)}</span>
      <span><span class="nm">${x.name}${x.why[0] === 'الأرخص' ? '<span class="why">الأرخص</span>' : ''}</span><span class="sub">${wait(x)}${x.c === 4 ? `<span>👤 <bdi dir="ltr">${SEATS[x.c]}</bdi></span>` : ''}</span></span>
      <span class="pr">${priceHtml(x)}${srcBadge(x)}</span>
    </button></li>`).join('');
  updBook(); chips();
  saveLast();
  $('clsX').classList.toggle('hide', !st.custom.length);
}
$('trip').addEventListener('click', e => {
  if (e.target.closest('#refresh')) refresh();
  const l = e.target.closest('#later'); if (l) { track('later_tip', {}); setWhen(new Date(+l.dataset.at)); toast('غيّرنا وقت المشوار، تقدر ترجعه «الحين» من فوق'); }
});
// Leaving a bit later can be cheaper when it is rush hour now. The same estimate (pricing.js) worked out every
// 15 minutes for the next 2 hours; a tip shows only when the cheapest option would cost at least 4 riyals and
// 10% less. The earliest time that gets (almost) the most saving is offered. Estimate, so "قرابة".
function priceAt(x, t) {
  const R = ui.route, mins = R.mins * SLOW[t], r = rate(x.a), mu = mult(x.c, x.a); if (!mu) return Infinity;
  let raw = Math.max(r.min * mu[0], (r.b + r.k * R.km + r.m * mins) * SURGE[t] * mu[0] + mu[1]);
  if (x.saver) raw = Math.max(r.min * x.svF, raw * x.svF + (x.svAdd || 0));
  return raw * zoneF(x.a.id, x.name) * cal(x.a.id).f * crowdF(x.a.id, x.name, t);
}
function laterTip(list) {
  const start = ui.when || new Date(), t0 = trafficAt(start); if (!t0 || !list.length) return null;
  const cheapest = t => Math.min(...list.map(x => priceAt(x, t)));
  const now = cheapest(t0), opts = [];
  for (let k = 1; k <= 8; k++) {
    const d = new Date(+start + k * 15 * 6e4); d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
    const t = trafficAt(d); if (t < t0) opts.push({d, save:now - cheapest(t)});
  }
  const top = Math.max(0, ...opts.map(o => o.save));
  if (top < 4 || top < now * 0.1) return null;
  const o = opts.find(o => o.save >= top - 1);
  const mins = Math.round((o.d - start) / 6e4);
  return {d:o.d, save:Math.floor(o.save), lbl:mins <= 60 ? `بعد ${mins} دقيقة (${hm(o.d)})` : `الساعة ${hm(o.d)}`};
}
// Fresh prices without leaving the screen: newest shared corrections and the current time, same trip.
async function refresh() {
  const b = $('refresh'); if (b) b.disabled = true;
  ui.keep = ui.list[ui.sel] ? {app:ui.list[ui.sel].a.id, product:ui.list[ui.sel].name} : null;
  await loadCrowd(true);
  ui.updated = Date.now(); drawResults(); toast('تحدّثت الأسعار');
}

// ---------- pages: places, rates, invite, about ----------
const SITE = location.href.split('#')[0].split('?')[0];
function page(name) {
  $('menu').close();
  let h = '';
  if (name === 'places') {
    const row = (k, l) => `<div class="addr"><span><b>${l}</b><br><small class="sub">${st[k] ? esc(st[k].addr || '') : 'ما انحفظ'}</small></span>${st[k] ? `<button type="button" class="ghost" data-clr="${k}">احذف</button>` : `<button type="button" class="ghost" data-set="${k}">حدّد</button>`}</div>`;
    h = `<h2>البيت والعمل</h2>${row('home', 'البيت')}${row('work', 'العمل')}<p>تقدر بعد تمسح سجل البحث:</p><button type="button" class="ghost" data-clr="recent">امسح سجل البحث</button>`;
  } else if (name === 'rates') {
    h = `<h2>تسعيرة التطبيقات</h2><p>بالريال. الافتراضي تقديري تقريباً، مو من الشركات. عدّله على آخر أسعار شفتها.</p>
      <div class="scroll"><table><thead><tr><th>التطبيق</th><th>فتحة</th><th>كيلو</th><th>دقيقة</th><th>أقل</th></tr></thead><tbody>` +
      APPS.map(a => { const r = rate(a); return `<tr><td>${a.n}${a.mine ? ` <button type="button" class="del" data-del="${a.id}" aria-label="احذف ${a.n}">✕</button>` : ''}</td>` +
        ['b','k','m','min'].map(k => `<td><input data-a="${a.id}" data-k="${k}" type="number" inputmode="decimal" step="any" value="${r[k]}" aria-label="${a.n} ${k}"></td>`).join('') + '</tr>'; }).join('') +
      `</tbody></table></div>
      <h4>أضف تطبيق</h4>
      <input id="an" list="sug" maxlength="24" placeholder="اسم التطبيق، مثلاً: إن درايف">
      <datalist id="sug"><option value="إن درايف"><option value="ديدي"><option value="كيان"><option value="تو يو"></datalist>
      <div class="four"><input id="ab" type="number" inputmode="decimal" step="0.05" value="5" aria-label="فتحة"><input id="ak" type="number" inputmode="decimal" step="0.05" value="1.45" aria-label="كيلو"><input id="am" type="number" inputmode="decimal" step="0.05" value="0.3" aria-label="دقيقة"><input id="amin" type="number" inputmode="decimal" step="0.5" value="9" aria-label="أقل سعر"></div>
      <button type="button" id="add" class="pri" style="width:100%;margin-top:10px">أضف</button>
      <div class="row"><button type="button" class="ghost" data-act="reset">رجّع الافتراضي</button><button type="button" class="ghost" data-act="recal">امسح التصحيحات</button></div>`;
  } else if (name === 'invite') {
    const msg = encodeURIComponent('جرّب وفِّر، يقارن لك أسعار المشاوير بين تطبيقات التوصيل: ' + SITE);
    h = `<h2>ادعُ أصدقاءك</h2><p>شارك وفِّر مع أصدقائك عشان يوفّرون في مشاويرهم.</p>
      <div class="share">
       <a href="https://wa.me/?text=${msg}" target="_blank" rel="noopener"><i style="background:#25d366">✆</i>واتساب</a>
       <a href="sms:?&body=${msg}"><i style="background:#34c759">✉</i>رسالة نصية</a>
       <a href="mailto:?subject=${encodeURIComponent('وفِّر')}&body=${msg}"><i style="background:#ff6b3d">@</i>إيميل</a>
       <button type="button" data-act="copy"><i style="background:#7b61ff">⧉</i>انسخ الرابط</button>
       ${navigator.share ? '<button type="button" data-act="share"><i style="background:#141414">⋯</i>المزيد</button>' : ''}
      </div>`;
  } else if (name === 'accuracy') {
    const A = accuracy();
    h = `<h2>دقة الأسعار</h2><p>كل سعر تكتبه أو تقرأه من لقطة نقارنه بتقديرنا. هذي النتائج من جوالك بس.</p>` +
      (A.length ? `<div class="scroll"><table><thead><tr><th>التطبيق</th><th>الفئة</th><th>أسعار</th><th>متوسط الفرق</th><th>داخل المدى</th></tr></thead><tbody>` +
        A.map(r => `<tr><td>${esc(r.n)}</td><td>${CLS[r.cls] || ''}</td><td>${r.count}</td><td><bdi dir="ltr">${r.avgPct > 0 ? '+' : ''}${r.avgPct}%</bdi></td><td>${r.inRange == null ? '–' : r.inRange + '%'}</td></tr>`).join('') +
        '</tbody></table></div><p class="sub">متوسط الفرق: السعر الحقيقي ناقص تقديرنا. داخل المدى: كم مرة طلع السعر داخل المدى اللي عرضناه.</p>'
       : '<p>ما فيه أسعار للحين. بعد ما تطلب، اكتب السعر اللي طلع لك وبتطلع النتائج هنا.</p>') +
      `<div class="row"><button type="button" class="ghost" data-act="exjson">نزّل JSON</button><button type="button" class="ghost" data-act="excsv">نزّل CSV</button></div>
       <div class="row"><button type="button" class="ghost" data-act="evclr">امسح السجل</button></div>`;
  } else if (name === 'about') {
    h = `<h2>عن وفِّر</h2><p>وفِّر يقارن سعر مشوارك التقريبي بين تطبيقات التوصيل ويرتبها من الأرخص.</p>
      <p>ما يحتاج حساب، وما يربط حساباتك في أي تطبيق، وكل بياناتك محفوظة في جوالك بس. الأسعار تقديرية، وتتحسن من الأسعار اللي يرسلها المستخدمين.</p><p>لما ترسل سعر، نرسل المدينة واسم التطبيق والفئة والمسافة ومدة المشوار والساعة والسعر بس. ما نرسل موقعك ولا أي شي يعرّف عنك.</p>
      <p>نحسب عدد مرات فتح التطبيق ومن وين جا الزائر بس، بدون كوكيز وبدون أي بيانات شخصية.</p><p>وفِّر غير تابع لأي تطبيق توصيل. الخرائط من OpenFreeMap وبيانات OpenStreetMap، والبحث من Photon (komoot) و Nominatim، ومسافة الطريق من OSRM و Valhalla (FOSSGIS).</p><p>أوقات وصول السيارة تقديرية.</p>`;
  }
  $('pageB').innerHTML = h;
  $('page').showModal();
}
$('pageB').addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.set) { $('page').close(); ui.saveAs = d.set; openSearch('to'); $('q').placeholder = d.set === 'home' ? 'عنوان البيت' : 'عنوان العمل'; drawSugg(); }
  else if (d.clr) { if (d.clr === 'recent') st.recent = []; else st[d.clr] = null; save(); page(d.clr === 'recent' ? 'places' : 'places'); toast('تم'); }
  else if (d.del) { st.custom = st.custom.filter(x => x.id !== d.del); st.off = st.off.filter(x => x !== d.del); delete st.rates[d.del]; delete st.cal[d.del]; build(); save(); page('rates'); drawResults(); }
  else if (d.act === 'reset') { st.rates = {}; st.mult = {}; save(); page('rates'); drawResults(); }
  else if (d.act === 'recal') { st.cal = {}; save(); drawResults(); toast('انمسحت التصحيحات'); }
  else if (d.act === 'copy') { try { await navigator.clipboard.writeText(SITE); toast('انسخ الرابط'); } catch (err) { toast(SITE); } }
  else if (d.act === 'exjson') download('waffer-events.json', JSON.stringify({events:events(), accuracy:accuracy()}, null, 1), 'application/json');
  else if (d.act === 'excsv') download('waffer-events.csv', toCSV(events()), 'text/csv');
  else if (d.act === 'evclr') { localStorage.removeItem(EVK); page('accuracy'); toast('انمسح السجل'); }
  else if (d.act === 'share') { try { await navigator.share({title:'وفِّر', text:'قارن أسعار المشاوير', url:SITE}); } catch (err) {} }
  else if (t.id === 'add') {
    const n = $('an').value.trim(); if (!n) return;
    const g = k => Math.max(0, +$(k).value || 0);
    st.custom.push({id:'c' + Date.now(), n:n.slice(0, 24), r:{b:g('ab'), k:g('ak'), m:g('am'), min:g('amin')}});
    build(); save(); page('rates'); drawResults(); toast('انضاف');
  }
});
$('pageB').addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.a) { (st.rates[el.dataset.a] ??= {})[el.dataset.k] = Math.max(0, +el.value || 0); save(); drawResults(); }

});

// How close the estimates were, per app and class, from price_submitted events on this phone.
function accuracy() {
  const g = {};
  for (const e of events()) {
    if (e.ev !== 'price_submitted' || !(e.est > 0) || !(e.actual > 0)) continue;
    const k = `${e.app}|${e.cls}`, r = g[k] ??= {app:e.app, cls:e.cls, n:(APPS.find(a => a.id === e.app) || {n:e.app}).n, count:0, pct:0, ranged:0, inside:0};
    r.count++; r.pct += (e.actual - e.est) / e.est * 100;
    if (e.lo != null) { r.ranged++; if (e.actual >= e.lo - 0.5 && e.actual <= e.hi + 0.5) r.inside++; }
  }
  return Object.values(g).map(r => ({app:r.app, n:r.n, cls:r.cls, count:r.count, avgPct:+(r.pct / r.count).toFixed(1),
    inRange:r.ranged ? Math.round(r.inside / r.ranged * 100) : null})).sort((a, b) => b.count - a.count);
}
function toCSV(rows) {
  const cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
  const cell = v => v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  const q = v => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  return '\ufeff' + [cols.join(',')].concat(rows.map(r => cols.map(c => q(cell(r[c]))).join(','))).join('\n');
}
function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
// For the console: wafferExport() gives the events and the accuracy table.
window.wafferExport = () => ({events:events(), accuracy:accuracy()});

// ---------- filters ----------
function drawFilters() {
  $('appT').innerHTML = APPS.map(a => `<label>${a.n}<input type="checkbox" data-app="${a.id}" ${st.off.includes(a.id) ? '' : 'checked'}></label>`).join('');
  $('maxP').value = st.maxP || '';
  $$('#seats button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === (st.seats || 0)));
}
$('filtB').addEventListener('click', () => { drawFilters(); $('filtD').showModal(); });
$$('#seats button').forEach(b => b.addEventListener('click', () => $$('#seats button').forEach(x => x.setAttribute('aria-pressed', x === b))));
$('fclear').addEventListener('click', () => { st.off = []; st.maxP = null; st.seats = 0; drawFilters(); });
$('filtD').addEventListener('close', () => {
  if ($('filtD').returnValue !== 'ok') return;
  st.off = [...$$('#appT input')].filter(i => !i.checked).map(i => i.dataset.app);
  st.maxP = +$('maxP').value || null;
  st.seats = +([...$$('#seats button')].find(b => b.getAttribute('aria-pressed') === 'true')?.dataset.n || 0);
  save(); drawResults();
});

// ---------- schedule ----------
function setWhen(d) {
  ui.when = d;
  $$('.whenT').forEach(b => b.textContent = d ? d.toLocaleString('ar-SA-u-nu-latn', {weekday:'short', hour:'numeric', minute:'2-digit'}) : 'الحين');
  if (ui.route) { drawMap(); drawResults(); }
}
$$('.now').forEach(b => b.addEventListener('click', () => { setWhen(null); $('schedD').close('now'); }));
$$('.sched').forEach(b => b.addEventListener('click', () => {
  if (!$('at').value) { const d = new Date(Date.now() + 3600e3); d.setMinutes(0, 0, 0); $('at').value = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
  $('schedD').showModal();
}));
$('schedD').addEventListener('close', () => { if ($('schedD').returnValue === 'ok' && $('at').value) setWhen(new Date($('at').value)); });

// ---------- events ----------
$('q').addEventListener('focus', () => { if (!document.body.classList.contains('s-search')) { screen('search'); drawSugg(); } });
$('q').addEventListener('input', () => search($('q').value));
$('q').addEventListener('input', () => { ui.lastPhoton = null; });
$('q').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); searchNow($('q').value); } });
$('list').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.map) { ui.mapPick = true; screen(ui.route ? 'route' : 'home'); toast(ui.editing === 'from' ? 'اضغط على الخريطة: من وين' : 'اضغط على الخريطة: وين تبي تروح'); return; }
  const it = ui.items[+b.dataset.i];
  if (it && it.rider) { openRider(); return; }
  if (it && it.ask) { runAsk(it.ask); return; }
  pick(it);
});
map.on('click', e => { if (!ui.mapPick) return; ui.mapPick = false; pick({name:ONMAP, lat:e.lngLat.lat, lon:e.lngLat.lng}); });
$('back').addEventListener('click', goHome);
$('fromRow').addEventListener('click', () => openSearch('from'));
$('toRow').addEventListener('click', () => openSearch('to'));
$('swap').addEventListener('click', () => { if (!ui.from || !ui.to) return; [ui.from, ui.to] = [ui.to, ui.from]; route(); });
$('locate').addEventListener('click', () => locate(true));
$('menuB').addEventListener('click', () => $('menu').showModal());
$('menu').addEventListener('click', e => {
  const go = e.target.closest('[data-go]')?.dataset.go;
  if (e.target === $('menu') || go === 'close') { $('menu').close(); return; }
  if (go) page(go);
});
function setSort(v) { v = 'cheap'; ui.sort = v; $$('.sorts [data-s]').forEach(x => x.setAttribute('aria-pressed', x.dataset.s === v)); }
function setCls(v) { ui.cls = v; $$('#cls [data-c]').forEach(x => x.setAttribute('aria-pressed', x.dataset.c === v)); }
$$('.sorts [data-s]').forEach(b => b.addEventListener('click', () => { ui.sel = 0; setSort(b.dataset.s); drawResults(); }));
$$('#cls [data-c]').forEach(b => b.addEventListener('click', () => { ui.sel = 0; setCls(b.dataset.c); drawResults(); }));
$('res').addEventListener('click', e => {
  const b = e.target.closest('button[data-i]'); if (!b) return;
  ui.sel = +b.dataset.i;
  $$('#res button[data-i]').forEach(x => x.setAttribute('aria-pressed', x === b));
  track('click', Object.assign({on:'row'}, evX(ui.list[ui.sel])));
  updBook(); chips();
});

// ---------- events log (on the phone only) ----------
// One function for every event: name, time, session id (new each time the site is opened), city, and the
// option's app, product and prices. Kept on this phone (last 500), never sent; menu → "دقة الأسعار" reads it
// and exports it as JSON or CSV. The comparison of our estimate with the real price is in price_submitted.
const SID = (() => { try { let v = sessionStorage.getItem('waffer-sid'); if (!v) { v = Math.random().toString(36).slice(2, 10); sessionStorage.setItem('waffer-sid', v); } return v; } catch (e) { return 'nosession'; } })();
const EVK = 'waffer-events';
const events = () => { try { return JSON.parse(localStorage.getItem(EVK) || '[]'); } catch (e) { return []; } };
function track(ev, d) {
  const e = Object.assign({ev, ts:new Date().toISOString(), sid:SID, city:ui.city || ''}, d || {});
  try { localStorage.setItem(EVK, JSON.stringify(events().concat(e).slice(-500))); } catch (err) {}
  return e;
}
// What we showed for an option: our estimate (est) and the range on screen (lo–hi).
const evX = x => x ? {app:x.a.id, product:x.name, cls:x.c, est:+(x.est || x.p).toFixed(2), lo:x.r ? x.r.lo : null, hi:x.r ? x.r.hi : null} : {};

// ---------- leaving for an app, and coming back ----------
// When an app (or its App Store page) is opened, the trip is written to the phone: from, to, distance, time and
// the chosen option. iPhone often reloads a page left in the background, so it is read back from storage, not memory.
const PK = 'waffer-pending';
function savePending(x, href) {
  if (!x || x.a.mine || !ui.route) return;
  const v = {q:Object.assign(tripCtx(x), {at:Date.now()}), from:ui.from, to:ui.to, when:ui.when ? +ui.when : null,
    cls:ui.cls, sort:ui.sort, route:{km:ui.route.km, mins:ui.route.mins}, href, at:Date.now()};
  try { localStorage.setItem(PK, JSON.stringify(v)); } catch (e) {}
}
const isStore = h => /apps\.apple\.com|play\.google\.com/.test(h || '');
// Open an app. A custom link (careem://, taxify://…) does nothing when the app is missing; if the page is still
// in front after a moment, offer the store page or going on with the comparison.
// Order counter (see supabase.sql, table clicks): one row per press of «اطلب», with the app, product, city and
// whether it was the cheapest shown. No trip, no place, no price, no device id. For the monthly report to partners.
function countClick(x) {
  if (!SB_URL || navigator.webdriver || !x || !x.a) return;
  try {
    fetch(`${SB_URL}/rest/v1/clicks`, {method:'POST', keepalive:true, headers:Object.assign({'Content-Type':'application/json', Prefer:'return=minimal'}, sbH()),
      body:JSON.stringify({app:x.a.id, product:String(x.name || '').slice(0, 40), city:ui.city || 'other', cheapest:(x.why || []).includes('الأرخص')})}).catch(() => {});
  } catch (e) {}
}
function launch(x, href) {
  countClick(x);
  track(isStore(href) ? 'app_store_open' : 'click', Object.assign({on:'book', href:(href || '').split('?')[0]}, evX(x)));
  savePending(x, href);
  if (!href || /^(https?|intent):/.test(href)) return;
  let left = false; const go = () => { left = true; };
  addEventListener('pagehide', go, {once:true}); addEventListener('blur', go, {once:true});
  document.addEventListener('visibilitychange', go, {once:true});
  setTimeout(() => {
    removeEventListener('pagehide', go); removeEventListener('blur', go); document.removeEventListener('visibilitychange', go);
    if (!left && !document.hidden) noApp(x);
  }, 1800);
}
function noApp(x) {
  const s = STORE[x.a.id]; if (!s) return;
  try { localStorage.removeItem(PK); } catch (e) {}
  $('noH').textContent = `ما انفتح ${x.a.n}؟`;
  $('noS').textContent = `يمكن ${x.a.n} مو منزّل في جوالك. تقدر تحمّله، أو تكمّل المقارنة وتختار تطبيق ثاني.`;
  const a = $('noStore'); a.href = IOS ? s.ios : s.android; a.textContent = `حمّل ${x.a.n} من المتجر`;
  a.onclick = () => { track('app_store_open', Object.assign({on:'fallback'}, evX(x))); savePending(x, a.href); setTimeout(() => $('noD').close(), 300); };
  $('noD').showModal();
}
// Straight to the app: no window in between. For apps whose link cannot carry the destination, it is copied
// on the way out, so the person only has to paste it.
$('bookGo').addEventListener('click', () => {
  const x = ui.list[ui.sel];
  copyDest(x, true);
  launch(x, $('bookGo').getAttribute('href'));
});
function tripCtx(x) {
  const now = ui.when || new Date();
  return {city:ui.city || 'other', app:x.a.id, product:x.name, cls:x.c, km:+ui.route.km.toFixed(2), mins:+ui.route.mins.toFixed(1),
    hour:now.getHours(), dow:now.getDay(), t:trafficAt(now), est:+x.raw.toFixed(2), n:x.a.n,
    shown:x.r ? priceTxt(x) : '', shownP:+(x.est || x.p).toFixed(2), lo:x.r ? x.r.lo : null, hi:x.r ? x.r.hi : null, tk:tripKey()};
}
// Our estimate for one product of an app on the current trip, before any correction.
function estFor(a, name) {
  const R = ui.route; if (!R) return null;
  a = appIn(a);
  const t = trafficAt(ui.when || new Date()), mins = R.mins * SLOW[t], r = rate(a);
  const base = (r.b + r.k * R.km + r.m * mins) * SURGE[t];
  for (let c = 0; c < 5; c++) {
    const mu = mult(c, a); if (!mu) continue;
    const raw = Math.max(r.min * mu[0], base * mu[0] + mu[1]);
    if (a.p[c] === name) return {raw, c};
    if (c === 0 && a.sv) for (const [n, f, add = 0] of a.sv) if (n === name) return {raw:Math.max(r.min * f, raw * f + add), c};
  }
  return null;
}
function openAsk(q, title) {
  $('askH').textContent = title || `كم السعر اللي طلع لك في ${q.n}؟`;
  $('askS').textContent = q.shown ? `${q.product}. وفِّر قدّر ${q.shown} تقريباً.` : `${q.product}. ما عندنا سعر له للحين، وسعرك يساعد الكل.`;
  $('askP').value = ''; $('shotOut').innerHTML = ''; $('shotIn').value = ''; ui.shot = null;
  $('askD').dataset.q = JSON.stringify(q); $('askD').showModal();
}
// Back on the page (tab shown again, page restored from the back cache, or reloaded): if an app was opened in the
// last 3 hours, put the same trip back, select the option that was opened, and show a bar at the top that says
// the comparison is right where they left it. Once per trip and app.
let returning = false;
async function onReturn() {
  if (document.hidden || returning) return;
  let v = null; try { v = JSON.parse(localStorage.getItem(PK) || 'null'); } catch (e) {}
  if (!v || !v.q || !v.to) return;
  const age = Date.now() - v.at;
  if (age < 3000) return;                 // still on the way out
  try { localStorage.removeItem(PK); } catch (e) {}
  if (age > 3 * 3600e3) return;
  const k = `${v.q.tk}|${v.q.app}|${v.q.product}`; ui.asked = ui.asked || new Set(); if (ui.asked.has(k)) return; ui.asked.add(k);
  returning = true;
  try {
    if (!ui.route || !ui.to || hav(ui.to, v.to) > 0.05) {
      ui.to = v.to; ui.from = v.from.name === ME && ui.me ? ui.me : v.from;
      if (v.when) setWhen(new Date(v.when));
      setCls(v.cls || 'all'); setSort(v.sort || 'cheap');
      ui.keep = {app:v.q.app, product:v.q.product};
      await route();
    } else { ui.keep = {app:v.q.app, product:v.q.product}; drawResults(); }
    // No question on return: customers are not asked for prices. The optional link under the list stays.
  } finally { returning = false; }
}
function showReturn(q) {
  if (!document.body.classList.contains('s-route')) return;
  $('ctxT').innerHTML = `↩ رجعت من <b>${esc(q.n)}</b> · مشوارك إلى <b>${esc(ui.to ? ui.to.name : '')}</b>`;
  $('ctxBar').classList.remove('hide');
  clearTimeout(showReturn.h); showReturn.h = setTimeout(() => $('ctxBar').classList.add('hide'), 90000);
  showAskBar(q);
}
// The price box above the order button: type the price and press update, and that row changes right away.
function showAskBar(q) {
  if (!document.body.classList.contains('s-route')) return;
  $('askBarT').textContent = `كم طلع سعر ${q.product}؟`;
  $('askBar').dataset.q = JSON.stringify(q);
  $('askIn').value = '';
  $('askBar').classList.remove('hide'); $('askBar').classList.add('pulse');
  setTimeout(() => $('askBar').classList.remove('pulse'), 1600);
  clearTimeout(showAskBar.h); showAskBar.h = setTimeout(hideAskBar, 120000);
}
function hideAskBar() { clearTimeout(showAskBar.h); $('askBar').classList.add('hide'); $('ctxBar').classList.add('hide'); }
$('askBar').addEventListener('submit', async e => {
  e.preventDefault();
  const q = JSON.parse($('askBar').dataset.q || 'null'), v = +toLatin($('askIn').value).replace(/[^\d.]/g, '');
  if (!q) return;
  if (!(v > 0)) { $('askIn').focus(); return; }
  if (v < q.est * 0.4 || v > q.est * 2.5) { toast('السعر بعيد جداً عن التقدير، تأكد منه'); return; }
  $('askIn').blur(); hideAskBar();
  await applyPrices(q, [{app:q.app, product:q.product, cls:q.cls, est:q.est, paid:v}], 'typed');
});
$('askShot').addEventListener('click', () => { const q = JSON.parse($('askBar').dataset.q || 'null'); hideAskBar(); if (q) { openAsk(q); $('shotIn').click(); } });
$('askBarX').addEventListener('click', hideAskBar);
$('ctxX').addEventListener('click', () => $('ctxBar').classList.add('hide'));
document.addEventListener('visibilitychange', onReturn);
addEventListener('pageshow', onReturn);
addEventListener('focus', onReturn);
// Share this comparison: a link that opens the same trip (see tripFromLink at the bottom).
$('shareTrip').addEventListener('click', async () => {
  const a = ui.from, b = ui.to; if (!a || !b) return;
  const cheapest = ui.list && ui.list.filter(x => x.r).sort((x, y) => x.p - y.p)[0];
  const u = new URL(SITE);
  u.search = new URLSearchParams({from:`${a.lat.toFixed(5)},${a.lon.toFixed(5)}`, fn:a.name === ME ? 'نقطة الانطلاق' : a.name,
    to:`${b.lat.toFixed(5)},${b.lon.toFixed(5)}`, tn:b.name, src:'share'}).toString();
  const text = `مشوار ${b.name}` + (cheapest ? `: أرخص خيار تقريباً ${priceTxt(cheapest)} (${cheapest.name}).` : '.') + ' قارن بنفسك في وفِّر:';
  try { if (navigator.share) { await navigator.share({title:'وفِّر', text, url:u.href}); return; } } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + u.href); track('promo_copy', {what:'share_link'}); toast('نسخنا الرابط، الصقه لمن تبي'); } catch (e) { toast(u.href); }
});
$('shotLink').addEventListener('click', () => {
  const x = ui.list[ui.sel]; if (!x || !ui.route) return;
  openAsk(tripCtx(x), 'صحّح الأسعار من لقطة شاشة');
  $('shotIn').click();
});

// ---------- screenshot reading (on the phone, the picture never leaves it) ----------
// Pass 1 (Arabic + English) finds the rows that name a product; pass 2 re-reads each row's price with digits only.
const OCR_JS = 'https://unpkg.com/tesseract.js@7.0.0/dist/tesseract.min.js', OCR_SRI = 'sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM';
let ocrP = null;
function ocr() {
  return ocrP ??= (async () => {
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = OCR_JS; s.crossOrigin = ''; s.integrity = OCR_SRI; s.onload = ok; s.onerror = no; document.head.append(s); });
    const opt = {workerPath:'https://unpkg.com/tesseract.js@7.0.0/dist/worker.min.js', corePath:'https://unpkg.com/tesseract.js-core@7.0.0',
      langPath:new URL('lang', location.href).href, gzip:true};
    const wa = await Tesseract.createWorker(['ara', 'eng'], 1, opt);
    const wd = await Tesseract.createWorker('eng', 1, opt);
    await wd.setParameters({tessedit_char_whitelist:'0123456789.', tessedit_pageseg_mode:'7'});
    return {wa, wd};
  })().catch(e => { ocrP = null; throw e; });
}
// Which of our products a line of the app's screen names. Order matters (Saver before UberX, etc).
const NAMES = {
  uber:[[/saver/i, 'UberX Saver'], [/xl/i, 'UberXL'], [/الانتظار|wait/i, 'Uber Wait & Save'], [/كومفورت|comfort/i, 'Uber Comfort'],
        [/أولوية|اولوية|priority/i, 'أوبر أولوية'], [/black|بلاك/i, 'Uber Black'], [/uberx|uber x/i, 'UberX']],
  careem:[[/توفير|budget/i, 'كريم Go توفير'], [/الكبيرة|max|big/i, 'كريم Max'], [/business|أعمال/i, 'كريم Business'], [/comfort|راحة/i, 'كريم Comfort'], [/الأساسية|الاساسية|\bgo\b/i, 'كريم Go']],
  bolt:[[/xl/i, 'Bolt XL'], [/premium|بريميوم/i, 'Bolt Premium'], [/انتظر|wait/i, 'Bolt انتظر ووفر'], [/أولوية|اولوية|priority/i, 'Bolt أولوية'], [/comfort|كومفورت|راحة/i, 'Bolt راحة'], [/bolt|economy|اقتصادي/i, 'Bolt']],
  jeeny:[[/أولوية|اولوية|priority/i, 'جيني الأولوية'], [/إيكو|ايكو|eco|lite|لايت/i, 'جيني إيكو لايت']],
  kaiian:[[/عائلي|family/i, 'كيان عائلية'], [/متوسط|medium/i, 'كيان متوسطة'], [/صغير|small/i, 'كيان صغيرة']],
  sama:[[/ليدي|lady/i, 'سما ليدي'], [/عائلي|family/i, 'سما عائلية'], [/black|فاخرة/i, 'سما فاخرة'], [/كومفورت|comfort/i, 'سما كومفورت'], [/اقتصادي|economy/i, 'سما اقتصادية']],
  ecoride:[[/.*/, 'إيكو رايد']]
};
const toLatin = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫]/g, '.');
function priceOf(txt) {
  txt = toLatin(txt).replace(/\s/g, '');
  let m = txt.match(/\d{1,4}\.\d{1,2}/); if (m) return +m[0];
  m = txt.match(/\d{3,6}/); return m ? +m[0] / 100 : null;   // "13891" = 138.91: the point was missed
}
async function readShot(file, appHint) {
  const {wa, wd} = await ocr();
  const {data} = await wa.recognize(file, {}, {blocks:true});
  const lines = [];
  for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) lines.push(l);
  const all = lines.map(l => l.text).join(' ');
  const app = /uber/i.test(all) ? 'uber' : /careem|كريم/i.test(all) ? 'careem' : /bolt/i.test(all) ? 'bolt' : /jeeny|جيني/i.test(all) ? 'jeeny' : /kaiian|كيان/i.test(all) ? 'kaiian' : /\bsama\b|سما/i.test(all) ? 'sama' : /إيكو لايت|ايكو لايت|jeeny max/i.test(all) ? 'jeeny' : /eco ?ride|إيكو رايد|ايكو رايد/i.test(all) ? 'ecoride' : appHint;
  const W = Math.max(...(data.blocks || []).map(b => b.bbox.x1), 300), seen = new Set(), rows = [];
  for (const l of lines) {
    const txt = l.text.replace(/[\u200e\u200f]/g, '').trim();
    if (/اختيار|choose|confirm|تأكيد/i.test(txt)) continue;    // the "Choose UberX" button
    const hit = (NAMES[app] || []).find(([re]) => re.test(txt)); if (!hit || seen.has(hit[1])) continue;
    const h = l.bbox.y1 - l.bbox.y0;
    // the price sits at the start of the row (left side in the Arabic layout); try there, then the whole row
    let price = null;
    for (const rect of [{left:Math.max(0, l.bbox.x0 - 10), width:Math.round(W * 0.3)}, {left:0, width:W}]) {
      const r = await wd.recognize(file, {rectangle:Object.assign({top:Math.max(0, l.bbox.y0 - 8), height:h + 16}, rect)});
      price = priceOf(r.data.text); if (price) break;
    }
    if (price) { seen.add(hit[1]); rows.push({product:hit[1], price}); }
  }
  return {app, rows};
}
$('shotIn').addEventListener('change', async () => {
  const f = $('shotIn').files[0]; if (!f) return;
  const q = JSON.parse($('askD').dataset.q || 'null'); if (!q) return;
  $('shotOut').innerHTML = '<p class="sub">نقرأ الصورة… أول مرة تاخذ ثواني</p>';
  try {
    const {app, rows} = await readShot(f, q.app);
    const a = APPS.find(x => x.id === app);
    const ok = rows.map(r => Object.assign(r, estFor(a, r.product) || {})).filter(r => r.raw && r.price >= r.raw * 0.4 && r.price <= r.raw * 2.5);
    ui.shot = {app, rows:ok};
    track('screenshot_uploaded', {app, found:rows.length, matched:ok.length, prices:ok.map(r => r.price)});
    if (ok.length) { $('askS').textContent = ''; $('askH').textContent = 'تأكد من الأسعار وأرسلها'; }
    $('shotOut').innerHTML = ok.length
      ? `<p class="sub">لقينا في ${a.n}:</p><ul class="shotL">${ok.map(r => `<li><span>${esc(r.product)}</span><b><bdi dir="ltr">${r.price.toFixed(2)}</bdi></b></li>`).join('')}</ul>`
      : rows.length ? '<p class="sub">الأسعار في الصورة ما تطابق هذا المشوار. صوّر أسعار نفس المشوار اللي في وفِّر.</p>'
      : '<p class="sub">ما قدرنا نقرأ الأسعار من الصورة. صوّر شاشة الأسعار نفسها، أو اكتب السعر.</p>';
  } catch (e) { track('screenshot_uploaded', {error:1}); $('shotOut').innerHTML = '<p class="sub">ما اشتغلت القراءة، تأكد من النت وجرّب مرة ثانية.</p>'; }
});
// Each price seen adjusts this phone's estimate for that product right away, and goes to the shared database if it is on.
function learn(city, app, product, est, paid) {
  st.pf = st.pf || {}; st.pfAt = st.pfAt || {};
  const k = `${city}|${app}|${product}`, r = Math.min(2.5, Math.max(0.4, paid / est));
  st.pf[k] = st.pf[k] ? st.pf[k] * 0.5 + r * 0.5 : r;
  st.pfAt[k] = Date.now();
}
// Only these fields go to the database (see supabase.sql): no place, no device, no session id.
const FARE_COLS = ['city', 'app', 'product', 'cls', 'km', 'mins', 'hour', 'dow', 't', 'est', 'paid'];
async function share(rows) {
  if (!SB_URL || !rows.length) return true;
  try {
    const body = rows.map(r => Object.fromEntries(FARE_COLS.map(c => [c, r[c]])));
    const r = await fetch(`${SB_URL}/rest/v1/fares`, {method:'POST', headers:Object.assign({'Content-Type':'application/json', Prefer:'return=minimal'}, sbH()), body:JSON.stringify(body)});
    return r.ok;
  } catch (e) { return false; }
}
// Real prices for the current trip: shown as they are (with decimals) in their rows at once, correct this phone's
// estimates, are logged with how far our estimate was, and go to the shared database.
async function applyPrices(q, rows, how) {
  const shownBefore = {}; for (const x of ui.list || []) shownBefore[`${x.a.id}|${x.name}`] = x;
  st.seenP = st.seenP || {};
  for (const r of rows) {
    learn(q.city, r.app, r.product, r.est, r.paid);
    st.seenP[`${q.tk}|${r.app}|${r.product}`] = {v:r.paid, at:Date.now()};
    const x = shownBefore[`${r.app}|${r.product}`], est = x ? x.est : r.est;
    track('price_submitted', {how, app:r.app, product:r.product, cls:r.cls, km:q.km, est:+est.toFixed(2),
      lo:x && x.r && !x.exact ? x.r.lo : null, hi:x && x.r && !x.exact ? x.r.hi : null, actual:r.paid,
      diff:+(r.paid - est).toFixed(2), diffPct:+((r.paid - est) / est * 100).toFixed(1)});
  }
  // keep the last 100 trip prices
  const ks = Object.keys(st.seenP); if (ks.length > 100) ks.sort((a, b) => st.seenP[a].at - st.seenP[b].at).slice(0, ks.length - 100).forEach(k => delete st.seenP[k]);
  save();
  ui.keep = {app:rows[0].app, product:rows[0].product};
  drawResults();
  const row = $$('#res button[aria-pressed=true]')[0]; if (row) { row.classList.add('flash'); row.scrollIntoView({block:'center', behavior:'smooth'}); }
  const ctx = Object.assign({}, q);
  const ok = await share(rows.map(r => Object.assign({}, ctx, r)));
  toast(ok ? (rows.length > 1 ? `تم، حدّثنا ${rows.length} أسعار` : 'تم، حدّثنا السعر') : 'حدّثناها عندك، بس ما وصلت للسيرفر');
}
$('askD').addEventListener('close', async () => {
  if ($('askD').returnValue !== 'send') return;
  const q = JSON.parse($('askD').dataset.q || 'null'); if (!q) return;
  let rows = [], how = 'typed';
  if (ui.shot && ui.shot.rows.length) { how = 'screenshot'; rows = ui.shot.rows.map(r => ({app:ui.shot.app, product:r.product, cls:r.c, est:+r.raw.toFixed(2), paid:r.price})); }
  else {
    const v = +toLatin($('askP').value); if (!(v > 0)) return;
    if (v < q.est * 0.4 || v > q.est * 2.5) { toast('السعر بعيد جداً عن التقدير، تأكد منه'); return; }
    rows = [{app:q.app, product:q.product, cls:q.cls, est:q.est, paid:v}];
  }
  await applyPrices(q, rows, how);
});
loadCrowd();
$('cancel').addEventListener('click', e => { e.preventDefault(); $('q').value = ''; $('q').blur(); ui.saveAs = null; ui.mapPick = false; screen(ui.route ? 'route' : 'home'); drawSugg(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('s-search')) { $('q').blur(); ui.saveAs = null; screen(ui.route ? 'route' : 'home'); } });

// ---------- the rider is someone else ----------
// Their location comes from a pasted map link or coordinates (Google Maps, Apple Maps, a Waffer link, "24.7, 46.6"),
// or they send it themselves: we make a WhatsApp message with a link; on their phone it asks for the location and
// makes a WhatsApp reply with a Waffer link that opens with their location as the pickup.
const RIDER = 'موقع الراكب';
function parseLoc(t) {
  t = String(t || '').replace(/\+/g, ' '); try { t = decodeURIComponent(t); } catch (e) {}
  t = toLatin(t);
  const ok = (a, b) => (a = +a, b = +b, a >= 16 && a <= 33 && b >= 34 && b <= 56) ? {lat:a, lon:b} : null;
  const pats = [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /[?&](?:q|ll|query|daddr|saddr|sll|from|to|center)=(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/,
    /@(-?\d+\.\d+),(-?\d+\.\d+)/, /(-?\d{1,2}\.\d{3,})\s*[,،]\s*(-?\d{1,3}\.\d{3,})/];
  for (const re of pats) { const m = t.match(re); const p = m && ok(m[1], m[2]); if (p) return p; }
  return null;
}
function openRider() {
  $('riderIn').value = ''; $('riderMsg').textContent = '';
  $('riderD').showModal();
}
function useRider(txt) {
  const p = parseLoc(txt);
  if (p) {
    $('riderD').close();
    ui.from = {name:RIDER, lat:p.lat, lon:p.lon}; ui.editing = 'to';
    if (ui.to) route(); else { openSearch('to'); toast('تمام، الحين اختر وين يروح الراكب'); }
    return true;
  }
  $('riderMsg').textContent = /goo\.gl|maps\.app|g\.co\//.test(txt)
    ? 'هذا رابط مختصر وما نقدر نقراه. اطلب الموقع بالواتساب من الزر تحت، أو حدده على الخريطة.'
    : 'ما لقيت موقع في النص. الصق رابط الموقع كامل، أو اطلبه بالواتساب.';
  return false;
}
$('riderPaste').addEventListener('click', async () => {
  try { const t = await navigator.clipboard.readText(); $('riderIn').value = t; useRider(t); }
  catch (e) { $('riderIn').focus(); $('riderMsg').textContent = 'الصق الرابط في المربع واضغط «تم».'; }
});
$('riderOk').addEventListener('click', e => { e.preventDefault(); useRider($('riderIn').value); });
$('riderAsk').href = 'https://wa.me/?text=' + encodeURIComponent('أبي أطلب لك مشوار 🚗 افتح الرابط وأرسل لي موقعك: ' + SITE + '?ask=1');
$('riderAsk').addEventListener('click', () => track('promo_copy', {what:'ask_location'}));
$('riderMap').addEventListener('click', () => { $('riderD').close(); ui.mapPick = true; screen(ui.route ? 'route' : 'home'); toast('اضغط على الخريطة: وين الراكب'); });
// On the rider's phone (?ask=1): one button that reads their location and makes the WhatsApp reply.
function riderShare() {
  $('shareMeD').showModal();
  $('shareMe').onclick = () => {
    $('shareMe').textContent = 'نحدد موقعك…';
    navigator.geolocation.getCurrentPosition(p => {
      const u = `${SITE}?from=${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}&fn=${encodeURIComponent(RIDER)}&src=rider`;
      location.href = 'https://wa.me/?text=' + encodeURIComponent('هذا موقعي للمشوار 📍 ' + u);
    }, () => { $('shareMe').textContent = '📍 أرسل موقعي'; toast('اسمح بالموقع عشان نقدر نرسله'); }, {enableHighAccuracy:true, timeout:15000});
  };
}

// start. A link can carry a trip: ?to=lat,lon&tn=name[&from=lat,lon&fn=name] (used by the route pages in r/).
screen('home'); drawSugg();
(function tripFromLink() {
  const q = new URLSearchParams(location.search), pt = (v, n) => {
    const [lat, lon] = (v || '').split(',').map(Number);
    return lat >= 16 && lat <= 33 && lon >= 34 && lon <= 56 ? {name:(n || ONMAP).slice(0, 80), lat, lon} : null;
  };
  if (q.get('ask')) { riderShare(); return; }
  const to = pt(q.get('to'), q.get('tn')), from = pt(q.get('from'), q.get('fn'));
  // Only a pickup (the rider sent their location): ask where they are going.
  if (!to) { if (from) { ui.from = from; openSearch('to'); toast('موقع الراكب جاهز، اختر وين يروح'); } return; }
  ui.to = to; ui.from = from;
  if (ui.from) route(); else { ui.editing = 'from'; }
})();
locate(true);
}
