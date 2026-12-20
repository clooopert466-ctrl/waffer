// وفِّر: مقارنة أسعار المشاوير التقريبية. كل البيانات تبقى في جهاز المستخدم.
{
const BASE = [
  {id:'uber',   n:'أوبر', c:'#111111', r:{b:5, k:1.55, m:0.3,  min:10}},
  {id:'careem', n:'كريم', c:'#2fb35b', r:{b:6, k:1.5,  m:0.35, min:10}},
  {id:'bolt',   n:'بولت', c:'#1a9e63', r:{b:4, k:1.4,  m:0.25, min:8}},
  {id:'jeeny',  n:'جيني', c:'#f5a300', r:{b:5, k:1.45, m:0.3,  min:9}}
];
const LINKS = {careem:'https://www.careem.com/', bolt:'https://bolt.eu/', jeeny:'https://www.jeeny.me/'};
const PAL = ['#7b61ff','#0099cc','#e0559b','#8a6d3b','#2e7d6b','#c2185b'];
const CLS = ['عادي','مميز','XL'], MULT = [1,1.3,1.5];
const SURGE = [1,1.15,1.4], TRAFFIC = ['عادي','زحمة','ذروة'];
const NOM = 'https://nominatim.openstreetmap.org';
const OSRM = 'https://router.project-osrm.org/route/v1/driving/';

const $ = i => document.getElementById(i);
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

// ---------- state ----------
let st = {rates:{}, mult:{}, cal:{}, custom:[], recent:[], home:null, work:null};
try { Object.assign(st, JSON.parse(localStorage.getItem('waffer2') || '{}')); } catch (e) {}
for (const k of ['rates','mult','cal']) if (!st[k] || typeof st[k] !== 'object') st[k] = {};
for (const k of ['custom','recent']) if (!Array.isArray(st[k])) st[k] = [];
const save = () => { try { localStorage.setItem('waffer2', JSON.stringify(st)); } catch (e) {} };

let APPS = [];
const build = () => { APPS = BASE.concat(st.custom.map((x,i) => ({id:x.id, n:esc(x.n), c:PAL[i % PAL.length], r:x.r, mine:1}))); };
build();
const rate = a => Object.assign({}, a.r, st.rates[a.id] || {});
const mult = c => c ? (st.mult[c] ?? MULT[c]) : 1;
const cal = id => st.cal[id] || {f:1, n:0, w:null, wn:0};

let ui = {from:null, to:null, active:'to', sort:'cheap', cls:'all', when:null, me:null, route:null, last:{}, picking:false};

// ---------- map ----------
// start where the user was last time, so the map doesn't load Riyadh first and then jump
const start = st.lastView || [24.7136, 46.6753, 12];
const map = L.map('map', {zoomControl:false, attributionControl:true, fadeAnimation:false}).setView([start[0], start[1]], start[2]);
// CARTO's CDN serves OpenStreetMap tiles faster than tile.openstreetmap.org; fall back to OSM if it fails
const TILE_OPTS = {maxZoom:19, keepBuffer:4, updateWhenZooming:false, detectRetina:false, crossOrigin:true};
let tiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', Object.assign({
  subdomains:'abcd',
  attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
}, TILE_OPTS)).addTo(map);
let tileErrors = 0;
tiles.on('tileerror', () => {
  if (++tileErrors !== 8) return;
  map.removeLayer(tiles);
  tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', Object.assign({
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}, TILE_OPTS)).addTo(map);
});
map.on('moveend', () => { const c = map.getCenter(); st.lastView = [+c.lat.toFixed(4), +c.lng.toFixed(4), map.getZoom()]; save(); });
const icon = cls => L.divIcon({className:'', html:`<div class="${cls}"></div>`, iconSize:[18,18], iconAnchor:[9,9]});
let mFrom = null, mTo = null, mMe = null, line = null;

function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2600); }

// ---------- location ----------
function locate(center) {
  if (!navigator.geolocation) { toast('جهازك ما يدعم تحديد الموقع'); return; }
  navigator.geolocation.getCurrentPosition(p => {
    ui.me = {name:'موقعي الحالي', lat:p.coords.latitude, lon:p.coords.longitude};
    if (mMe) mMe.setLatLng([ui.me.lat, ui.me.lon]); else mMe = L.marker([ui.me.lat, ui.me.lon], {icon:icon('me'), interactive:false}).addTo(map);
    if (!ui.from || ui.from.name === 'موقعي الحالي') { ui.from = ui.me; $('from').value = ''; }
    if (center) map.setView([ui.me.lat, ui.me.lon], 15);
    update();
  }, () => toast('ما قدرت أحدد موقعك. اسمح بالموقع أو اكتب من وين'), {enableHighAccuracy:true, timeout:10000});
}

// ---------- search (Nominatim: at most one request a second, only after typing stops) ----------
let qTimer = null, lastQ = 0;
function search(q) {
  clearTimeout(qTimer);
  if (q.trim().length < 2) { drawSugg(); return; }
  qTimer = setTimeout(async () => {
    const wait = Math.max(0, 1100 - (Date.now() - lastQ));
    await new Promise(r => setTimeout(r, wait));
    lastQ = Date.now();
    const c = map.getCenter();
    const url = `${NOM}/search?format=jsonv2&limit=8&countrycodes=sa&accept-language=ar&q=${encodeURIComponent(q)}` +
      `&viewbox=${c.lng-0.6},${c.lat+0.6},${c.lng+0.6},${c.lat-0.6}`;
    try {
      const r = await fetch(url); const d = await r.json();
      drawList(d.map(x => ({name:x.name || x.display_name.split('،')[0].split(',')[0], sub:x.display_name, lat:+x.lat, lon:+x.lon})), 'نتائج البحث');
    } catch (e) { toast('البحث ما اشتغل، تأكد من النت'); }
  }, 900);
}

function drawList(items, title) {
  $('pick').classList.remove('hide'); $('out').classList.add('hide');
  $('pickh').textContent = title;
  ui.items = items;
  $('sugg').innerHTML = items.length ? items.map((x,i) =>
    `<li><button type="button" data-i="${i}"><span>${esc(x.name)}</span>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</button></li>`).join('')
    : '<li class="sub">ما فيه نتائج</li>';
}

function drawSugg() {
  const items = [];
  if (st.home) items.push(Object.assign({}, st.home, {sub:'البيت'}));
  if (st.work) items.push(Object.assign({}, st.work, {sub:'العمل'}));
  st.recent.slice(0,6).forEach(x => items.push(Object.assign({}, x, {sub:x.sub || 'بحثت عنه قبل'})));
  drawList(items, items.length ? 'اقتراحات' : 'اكتب وين تبي تروح فوق');
}

function setPoint(which, p) {
  const pt = {name:p.name, lat:p.lat, lon:p.lon};
  ui[which] = pt;
  $(which).value = p.name === 'موقعي الحالي' ? '' : p.name;
  if (p.name !== 'موقعي الحالي' && p.name !== 'نقطة على الخريطة') {
    st.recent = [Object.assign({}, pt, {sub:p.sub || ''})].concat(st.recent.filter(x => x.name !== pt.name)).slice(0, 8);
    save();
  }
  if (which === 'from' && !ui.to) { ui.active = 'to'; $('to').focus(); }
  update();
}

// ---------- route ----------
function hav(a, b) {
  const R = 6371, d = x => x * Math.PI / 180, dl = d(b.lat - a.lat), dp = d(b.lon - a.lon);
  const h = Math.sin(dl/2)**2 + Math.cos(d(a.lat)) * Math.cos(d(b.lat)) * Math.sin(dp/2)**2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function trafficAt(dt) {
  const h = dt.getHours(), wd = dt.getDay(); // 5 = Friday
  if (wd !== 5 && ((h >= 7 && h < 9) || (h >= 16 && h < 19))) return 2;
  if ((h >= 12 && h < 15) || (h >= 19 && h < 23)) return 1;
  return 0;
}

let routeSeq = 0;
async function update() {
  const a = ui.from, b = ui.to;
  if (mFrom) { map.removeLayer(mFrom); mFrom = null; }
  if (mTo) { map.removeLayer(mTo); mTo = null; }
  if (a && a.name !== 'موقعي الحالي') mFrom = L.marker([a.lat, a.lon], {icon:icon('mk')}).addTo(map);
  if (b) mTo = L.marker([b.lat, b.lon], {icon:icon('mk to')}).addTo(map);
  if (!a || !b) { if (line) { map.removeLayer(line); line = null; } if (!ui.picking) drawSugg(); return; }
  const seq = ++routeSeq;
  let km = hav(a, b) * 1.35, mins = km / 35 * 60, geo = null, real = false;
  try {
    const r = await fetch(`${OSRM}${a.lon},${a.lat};${b.lon},${b.lat}?overview=simplified&geometries=geojson`);
    const d = await r.json();
    if (d.routes && d.routes[0]) { km = d.routes[0].distance / 1000; mins = d.routes[0].duration / 60; geo = d.routes[0].geometry; real = true; }
  } catch (e) {}
  if (seq !== routeSeq) return;
  if (line) map.removeLayer(line);
  line = geo ? L.geoJSON(geo, {style:{color:'#d93425', weight:5}}).addTo(map)
             : L.polyline([[a.lat, a.lon], [b.lat, b.lon]], {color:'#d93425', weight:4, dashArray:'6 8'}).addTo(map);
  map.fitBounds(line.getBounds(), {paddingTopLeft:[30, 200], paddingBottomRight:[30, window.innerHeight * 0.48]});
  ui.route = {km, mins, real};
  drawResults();
}

// ---------- results ----------
function drawResults() {
  const R = ui.route; if (!R) return;
  $('pick').classList.add('hide'); $('out').classList.remove('hide');
  const t = trafficAt(ui.when || new Date());
  const mins = R.mins * [1, 1.25, 1.6][t];
  $('trip').innerHTML = `<b>${R.km.toFixed(1)}</b> كم · <b>${Math.round(mins)}</b> دقيقة تقريباً · الزحمة: <b>${TRAFFIC[t]}</b>` +
    (ui.when ? ` · ${esc(ui.when.toLocaleString('ar-SA', {weekday:'long', hour:'numeric', minute:'2-digit'}))}` : '') +
    (R.real ? '' : ' · (مسافة تقديرية)');
  const classes = ui.cls === 'all' ? [0,1,2] : [+ui.cls];
  let list = [];
  for (const a of APPS) for (const c of classes) {
    const r = rate(a);
    const raw = Math.max(r.min, (r.b + r.k * R.km + r.m * mins) * SURGE[t] * mult(c));
    const k = cal(a.id);
    list.push({a, c, raw, p: raw * k.f, w: k.w});
  }
  ui.last = {}; list.forEach(x => { if (x.c === 0 || !(x.a.id in ui.last)) ui.last[x.a.id] = x.raw / mult(x.c); });
  if (ui.sort === 'fast') list.sort((x, y) => (x.w ?? 1e9) - (y.w ?? 1e9) || x.p - y.p);
  else list.sort((x, y) => x.p - y.p);
  const a = ui.from, b = ui.to;
  $('res').innerHTML = list.map((x, i) => {
    let href = LINKS[x.a.id] || '';
    if (x.a.id === 'uber') href = `https://m.uber.com/ul/?action=setPickup` +
      (a && a.name !== 'موقعي الحالي' ? `&pickup[latitude]=${a.lat}&pickup[longitude]=${a.lon}` : '&pickup=my_location') +
      `&dropoff[latitude]=${b.lat}&dropoff[longitude]=${b.lon}`;
    const lo = Math.round(x.p * 0.92), hi = Math.round(x.p * 1.08);
    const k = cal(x.a.id);
    const sub = [CLS[x.c], x.w != null ? `انتظار تقريباً ${Math.round(x.w)} د` : 'الانتظار: ما فيه بيانات', k.n ? `مصحّح من ${k.n} مشوار` : ''].filter(Boolean).join(' · ');
    return `<li class="${i ? '' : 'best'}">
      <span class="av" style="background:${x.a.c}">${x.a.n.charAt(0)}</span>
      <span class="nm">${x.a.n}${i ? '' : `<span class="tag">${ui.sort === 'fast' ? 'الأسرع' : 'الأرخص'}</span>`}</span>
      <span class="pr"><bdi dir="ltr">${lo}–${hi}</bdi> <small>ريال</small></span>
      <span class="sub">${sub}</span>
      <div class="acts">${href ? `<a href="${href}" target="_blank" rel="noopener">افتح ${x.a.n}</a>` : ''}<button type="button" data-paid="${x.a.id}" data-c="${x.c}">كم دفعت؟</button></div>
    </li>`;
  }).join('');
}

// ---------- events ----------
$('top').addEventListener('submit', e => e.preventDefault());
for (const w of ['from', 'to']) {
  $(w).addEventListener('focus', () => { ui.active = w; ui.picking = true; if (!$(w).value) drawSugg(); });
  $(w).addEventListener('input', () => { ui.active = w; ui.picking = true; search($(w).value); });
  $(w).addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(qTimer); search($(w).value); } });
}
$('sugg').addEventListener('click', e => {
  const btn = e.target.closest('button[data-i]'); if (!btn) return;
  const p = ui.items[+btn.dataset.i]; ui.picking = false; $(ui.active).blur();
  setPoint(ui.active, p);
});
$('swap').addEventListener('click', () => {
  if (!ui.to) return;
  const f = ui.from || ui.me; ui.from = ui.to; ui.to = f;
  $('from').value = ui.from ? (ui.from.name === 'موقعي الحالي' ? '' : ui.from.name) : '';
  $('to').value = ui.to ? (ui.to.name === 'موقعي الحالي' ? 'موقعي الحالي' : ui.to.name) : '';
  update();
});
$('locate').addEventListener('click', () => locate(true));
$('onmap').addEventListener('click', () => { ui.mapPick = true; toast(ui.active === 'from' ? 'اضغط على الخريطة: من وين' : 'اضغط على الخريطة: وين تبي تروح'); });
map.on('click', e => {
  if (!ui.mapPick) return; ui.mapPick = false; ui.picking = false;
  setPoint(ui.active, {name:'نقطة على الخريطة', lat:e.latlng.lat, lon:e.latlng.lng});
});
map.on('contextmenu', e => { // long press: quick save as home/work
  const p = {name:'نقطة على الخريطة', lat:e.latlng.lat, lon:e.latlng.lng};
  if (!st.home) { st.home = Object.assign(p, {name:'البيت'}); save(); toast('حفظته كبيت'); }
  else if (!st.work) { st.work = Object.assign(p, {name:'العمل'}); save(); toast('حفظته كعمل'); }
});

function setWhen(sched) {
  $('now').setAttribute('aria-pressed', !sched); $('sched').setAttribute('aria-pressed', sched);
  $('at').classList.toggle('hide', !sched);
  if (sched) {
    if (!$('at').value) { const d = new Date(Date.now() + 3600e3); d.setMinutes(0); $('at').value = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); }
    ui.when = new Date($('at').value);
  } else ui.when = null;
  drawResults();
}
$('now').addEventListener('click', () => setWhen(false));
$('sched').addEventListener('click', () => setWhen(true));
$('at').addEventListener('change', () => { ui.when = $('at').value ? new Date($('at').value) : null; drawResults(); });

document.querySelectorAll('.sorts [data-s]').forEach(bt => bt.addEventListener('click', () => {
  ui.sort = bt.dataset.s; document.querySelectorAll('.sorts [data-s]').forEach(x => x.setAttribute('aria-pressed', x === bt));
  if (ui.sort === 'fast' && !APPS.some(a => cal(a.id).w != null)) toast('الأسرع يعتمد على أوقات الانتظار اللي تسجلها بعد كل مشوار');
  drawResults();
}));
document.querySelectorAll('#cls [data-c]').forEach(bt => bt.addEventListener('click', () => {
  ui.cls = bt.dataset.c; document.querySelectorAll('#cls [data-c]').forEach(x => x.setAttribute('aria-pressed', x === bt));
  drawResults();
}));

// paid / wait calibration
let paidFor = null;
$('res').addEventListener('click', e => {
  const bt = e.target.closest('[data-paid]'); if (!bt) return;
  paidFor = {id:bt.dataset.paid, c:+bt.dataset.c};
  const a = APPS.find(x => x.id === paidFor.id);
  $('paidh').innerHTML = `كم دفعت في ${a.n} (${CLS[paidFor.c]})؟`;
  $('paid').value = ''; $('wait').value = '';
  $('paidd').showModal();
});
$('paidd').addEventListener('close', () => {
  if ($('paidd').returnValue !== 'ok' || !paidFor) return;
  const id = paidFor.id, k = cal(id), v = +$('paid').value, w = $('wait').value === '' ? null : +$('wait').value;
  const base = ui.last[id] * mult(paidFor.c);
  if (v > 0 && base) { const ratio = Math.min(3, Math.max(0.33, v / base)); k.f = k.n ? k.f * 0.6 + ratio * 0.4 : ratio; k.n++; }
  if (w != null && w >= 0) { k.w = k.wn ? k.w * 0.6 + w * 0.4 : w; k.wn = (k.wn || 0) + 1; }
  st.cal[id] = k; save(); drawResults(); toast('تم، شكراً');
});

// settings
function drawRates() {
  $('rates').innerHTML = APPS.map(a => { const r = rate(a); return `<tr><td>${a.n}${a.mine ? ` <button type="button" class="del" data-del="${a.id}" aria-label="احذف ${a.n}">✕</button>` : ''}</td>` +
    ['b','k','m','min'].map(k => `<td><input data-a="${a.id}" data-k="${k}" type="number" inputmode="decimal" step="0.05" min="0" value="${r[k]}" aria-label="${a.n} ${k}"></td>`).join('') + '</tr>'; }).join('');
  $('m1').value = mult(1); $('m2').value = mult(2);
}
$('gear').addEventListener('click', () => { drawRates(); $('setd').showModal(); });
$('rates').addEventListener('input', e => { const el = e.target; if (!el.dataset.a) return; (st.rates[el.dataset.a] ??= {})[el.dataset.k] = Math.max(0, +el.value || 0); save(); drawResults(); });
$('rates').addEventListener('click', e => { const id = e.target.dataset?.del; if (!id) return; st.custom = st.custom.filter(x => x.id !== id); delete st.rates[id]; delete st.cal[id]; build(); save(); drawRates(); drawResults(); });
['m1','m2'].forEach((i, k) => $(i).addEventListener('input', () => { const v = +$(i).value; if (v >= 1) { st.mult[k + 1] = v; save(); drawResults(); } }));
$('add').addEventListener('click', () => {
  const n = $('an').value.trim(); if (!n) return;
  const g = k => Math.max(0, +$(k).value || 0);
  st.custom.push({id:'c' + Date.now(), n:n.slice(0, 24), r:{b:g('ab'), k:g('ak'), m:g('am'), min:g('amin')}});
  $('an').value = ''; build(); save(); drawRates(); drawResults(); toast('انضاف');
});
$('reset').addEventListener('click', () => { st.rates = {}; st.mult = {}; save(); drawRates(); drawResults(); });
$('recal').addEventListener('click', () => { st.cal = {}; save(); drawResults(); toast('انمسحت التصحيحات'); });

// start
drawSugg();
locate(true);
}
