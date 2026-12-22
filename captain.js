// وفِّر للكباتن: captains share trips; they see which app pays more per km in their city.
// Two kinds of screenshot, read on the phone (the picture never leaves it):
//  - a trip offer (Uber's offer card): what the captain is paid → table offers (not used for rider prices)
//  - a finished trip summary (Bolt's trip details): what the rider paid → table fares, like riders' reports
{
const SB_URL = 'https://wocflbztikrythrattnz.supabase.co', SB_KEY = 'sb_publishable_8sOZwdrO6OcsjOpSMJiW0Q_GZ7N75FH';
const sbH = () => ({apikey:SB_KEY});
const P = window.WAFFER_PRICING;
const $ = i => document.getElementById(i);
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const toLatin = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫]/g, '.');
const num = v => { const n = parseFloat(toLatin(v).replace(/[^\d.,]/g, '').replace(',', '.')); return isFinite(n) ? n : NaN; };
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('on'), 2800); }

const CITIES = [['riyadh', 'الرياض'], ['jeddah', 'جدة'], ['makkah', 'مكة'], ['madinah', 'المدينة'], ['dammam', 'الدمام والخبر والظهران'], ['abha', 'أبها وخميس مشيط'], ['other', 'مدينة ثانية']];
const APPS = P.apps.map(a => ({id:a.id, n:a.n, c:a.c, a}));
const products = a => a ? a.p.map((n, c) => n && a.mu[c] ? n : '').filter(Boolean).concat((a.sv || []).map(s => s[0])) : [];

let st = {mode:'offer', app:'uber', city:'riyadh', sent:0};
try { Object.assign(st, JSON.parse(localStorage.getItem('waffer-captain') || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem('waffer-captain', JSON.stringify(st)); } catch (e) {} };

// ---------- rates: per city, median pay per km for each app ----------
let RATES = [];
async function loadRates() {
  try { const r = await fetch(`${SB_URL}/rest/v1/offer_rates?select=city,app,n,per_km,per_hour`, {headers:sbH()}); const d = await r.json(); RATES = Array.isArray(d) ? d : []; }
  catch (e) { RATES = []; }
  drawRates();
}
function drawRates() {
  const rows = RATES.filter(r => r.city === st.city).sort((a, b) => b.per_km - a.per_km);
  const top = Math.max(...rows.map(r => r.per_km), 1);
  $('rates').innerHTML = rows.map(r => { const a = APPS.find(x => x.id === r.app) || {n:r.app, c:'#888'};
    return `<li><span><b>${esc(a.n)}</b><small>${r.n} مشوار</small></span><span class="bar" style="width:${Math.max(6, r.per_km / top * 100)}%;background:${a.c}"></span><span><b><bdi dir="ltr">${r.per_km.toFixed(2)}</bdi></b> ر.س/كم<small><bdi dir="ltr">${Math.round(r.per_hour)}</bdi> ر.س/ساعة</small></span></li>`; }).join('');
  $('ratesE').classList.toggle('hide', rows.length > 0);
}

// ---------- form ----------
function drawForm() {
  $$('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === st.mode));
  const offer = st.mode === 'offer';
  $('modeHint').textContent = offer ? 'صورة «عرض المشوار» اللي يطلع لك قبل ما تقبل، مثل عرض أوبر.' : 'صورة تفاصيل رحلة خلصت، فيها المبلغ اللي دفعه الراكب، مثل ملخص بولت.';
  $('payL').textContent = offer ? 'المبلغ اللي لك (ريال)' : 'السعر الكامل للمشوار (ريال)';
  $('payH').textContent = offer ? '' : 'اللي دفعه الراكب + أي خصم دفعه التطبيق عنه. مثلاً: الراكب دفع 29 وبولت دفع 7 = 36.';
  $('apps').innerHTML = APPS.map(a => `<button type="button" data-app="${a.id}" aria-pressed="${a.id === st.app}">${esc(a.n)}</button>`).join('');
  const prods = products((APPS.find(a => a.id === st.app) || {}).a);
  $('prod').innerHTML = (offer ? ['<option value="">ما أدري / عادي</option>'] : []).concat(prods.map(p => `<option>${esc(p)}</option>`)).join('');
  if (st.prod && prods.includes(st.prod)) $('prod').value = st.prod;
  $('mine').textContent = st.sent ? `شاركت ${st.sent} مشوار، شكراً لك 🙏` : '';
}
const $$ = s => document.querySelectorAll(s);
$$('[data-m]').forEach(b => b.addEventListener('click', () => { st.mode = b.dataset.m; st.prod = ''; save(); drawForm(); }));
$('apps').addEventListener('click', e => { const b = e.target.closest('[data-app]'); if (!b) return; st.app = b.dataset.app; st.prod = ''; save(); drawForm(); });
$('prod').addEventListener('change', () => { st.prod = $('prod').value; save(); });
$('city').innerHTML = CITIES.map(([id, n]) => `<option value="${id}">${n}</option>`).join('');
$('city').value = st.city;
$('city').addEventListener('change', () => { st.city = $('city').value; save(); drawRates(); });

// Traffic level and our rider estimate, the same way the main page works them out (see pricing.js).
function trafficAt(dt, city) {
  const pk = P.peaks[city] || P.peaks.default, h = dt.getHours() + dt.getMinutes() / 60;
  const inAny = rs => (rs || []).some(([a, b]) => h >= a && h < b), work = pk.work.includes(dt.getDay());
  return work && inAny(pk.rush) ? 2 : inAny(work ? pk.busy : pk.weekendBusy) ? 1 : 0;
}
function estOf(a, product, km, mins, t) {
  const r = a.r, base = (r.b + r.k * km + r.m * mins) * P.traffic.surge[t];
  for (let c = 0; c < 5; c++) {
    const mu = a.mu[c]; if (!mu) continue;
    const raw = Math.max(r.min * mu[0], base * mu[0] + mu[1]);
    if (a.p[c] === product) return {raw, c};
    if (c === 0 && a.sv) for (const [n, f] of a.sv) if (n === product) return {raw:Math.max(r.min * f, raw * f), c};
  }
  return null;
}

$('f').addEventListener('submit', async e => {
  e.preventDefault();
  const km = num($('km').value), mins = num($('mins').value), pay = num($('pay').value);
  if (!(km > 0.3 && km < 400)) { $('km').focus(); toast('اكتب المسافة بالكيلو'); return; }
  if (!(mins > 0 && mins < 600)) { $('mins').focus(); toast('اكتب مدة المشوار بالدقايق'); return; }
  if (!(pay > 0 && pay < 2000)) { $('pay').focus(); toast('اكتب المبلغ'); return; }
  const now = new Date(), hour = now.getHours(), dow = now.getDay();
  let table, row;
  if (st.mode === 'offer') {
    if (pay / km < 0.1 || pay / km > 15) { toast('المبلغ ما يناسب المسافة، تأكد من الأرقام'); return; }
    table = 'offers'; row = {city:st.city, app:st.app, product:$('prod').value || '', km, mins, hour, dow, pay};
  } else {
    const a = (APPS.find(x => x.id === st.app) || {}).a, product = $('prod').value, t = trafficAt(now, st.city), e2 = a && estOf(a, product, km, mins, t);
    if (!e2) { toast('اختر الفئة'); return; }
    if (pay < e2.raw * 0.4 || pay > e2.raw * 2.5) { toast('السعر بعيد جداً عن المتوقع لهذي المسافة، تأكد من الأرقام'); return; }
    table = 'fares'; row = {city:st.city, app:st.app, product, cls:e2.c, km, mins, hour, dow, t, est:+e2.raw.toFixed(2), paid:pay};
  }
  $('go').disabled = true;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/${table}`, {method:'POST', headers:Object.assign({'Content-Type':'application/json', Prefer:'return=minimal'}, sbH()), body:JSON.stringify(row)});
    if (!r.ok) throw new Error(r.status);
    st.sent = (st.sent || 0) + 1; save();
    $('km').value = $('mins').value = $('pay').value = ''; $('shotMsg').textContent = ''; $('shotIn').value = '';
    drawForm(); toast('انحفظ، شكراً لك 🙏'); loadRates();
  } catch (err) { toast('ما انحفظ، تأكد من النت وجرّب مرة ثانية'); }
  finally { $('go').disabled = false; }
});

// ---------- screenshot reading ----------
const OCR_JS = 'https://unpkg.com/tesseract.js@7.0.0/dist/tesseract.min.js', OCR_SRI = 'sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM';
let ocrP = null;
const ocr = () => ocrP ??= (async () => {
  await new Promise((ok, no) => { const s = document.createElement('script'); s.src = OCR_JS; s.crossOrigin = ''; s.integrity = OCR_SRI; s.onload = ok; s.onerror = no; document.head.append(s); });
  return Tesseract.createWorker(['ara', 'eng'], 1, {workerPath:'https://unpkg.com/tesseract.js@7.0.0/dist/worker.min.js',
    corePath:'https://unpkg.com/tesseract.js-core@7.0.0', langPath:new URL('lang', location.href).href, gzip:true});
})().catch(e => { ocrP = null; throw e; });

// Reads what the two kinds of screen show. Text comes in jumbled order (Arabic and numbers mixed), so it looks
// for the trip line and the payment lines, not for exact positions.
function parseShot(text) {
  const lines = toLatin(text).replace(/[\u200e\u200f\u202a-\u202e]/g, '').split('\n').map(l => l.trim()).filter(Boolean);
  const all = lines.join(' | '), out = {};
  const money = s => { const m = s.match(/\d{1,4}[.,]\d{2}/); if (m) return +m[0].replace(',', '.'); const n = s.match(/\b\d{3,5}\b/); return n ? +n[0] / 100 : null; };
  if (/الدفع بواسطة/.test(all)) {
    // Trip summary (Bolt): "24 دقيقة | 22.1km | Bolt", then "paid by rider 29.00" and "paid by Bolt 7.00".
    out.mode = 'fare'; out.app = /bolt|بولت/i.test(all) ? 'bolt' : null;
    const head = lines.find(l => /دقيقة/.test(l) && /\d+\.\d/.test(l)) || '';
    const km = head.match(/(\d+\.\d)/); if (km) out.km = +km[1];
    const mn = head.replace(/\d+\.\d+/g, ' ').match(/\b(\d{1,3})\b/); if (mn) out.mins = +mn[1];
    let rider = null, promo = null;
    lines.forEach((l, i) => {
      const near = [l, lines[i + 1] || ''].join(' ');
      if (/بواسطة الراكب/.test(l) && rider == null) rider = money(near.replace(/بواسطة الراكب/, ''));
      if ((/بواسطة\s*(bolt|بولت)|(bolt|بولت)\s*.*بواسطة/i.test(l) || /الترويجية/.test(l)) && promo == null) promo = money(near.replace(/bolt/ig, ''));
    });
    if (rider) { out.rider = rider; out.promo = promo || 0; out.pay = +(rider + (promo || 0)).toFixed(2); }
  } else if (/مشوار/.test(all) && /بُ?عد|لمسافة|كلم/.test(all)) {
    // Offer card (Uber): product chip (Saver, Black…), "trip of 1 h 17 min (74.1 km)", the pay in big digits.
    out.mode = 'offer';
    // "على بُعد … (… كلم)" + "مشوار لمدة … (لمسافة … كلم)" is how Uber's offer card is worded.
    out.app = /uber|saver|black|comfort|xl\b/i.test(all) || (/بُ?عد/.test(all) && /لمسافة|لمدة/.test(all)) ? 'uber' : null;
    const chip = all.match(/\b(Saver|Black|Comfort|XL|Priority|UberX)\b/i);
    if (chip) out.prod = {saver:'UberX Saver', black:'Uber Black', comfort:'Uber Comfort', xl:'UberXL', priority:'أوبر أولوية', uberx:'UberX'}[chip[1].toLowerCase()];
    const trip = lines.find(l => /مشوار/.test(l) && !/طويل|إضافية/.test(l)) || '';
    const km = trip.match(/(\d+\.\d)/g); if (km) out.km = +km[km.length - 1];
    const ints = (trip.replace(/\d+\.\d+/g, ' ').match(/\b\d{1,3}\b/g) || []).map(Number);
    const hasH = /(?:^|[\s\d])س(?:[\sء,،]|$)|ساعة/.test(trip);   // "1 س، 17 د" = 77 minutes
    if (ints.length) out.mins = hasH && ints.length > 1 ? ints[0] * 60 + ints[1] : ints[0];
    const pm = all.match(/(\d{1,3}[.,]\d{2})\s*(?:ر\.?\s*س|ريال)/); if (pm) out.pay = +pm[1].replace(',', '.');
  }
  return out;
}
$('shotIn').addEventListener('change', async () => {
  const f = $('shotIn').files[0]; if (!f) return;
  $('shotMsg').textContent = 'نقرأ الصورة… أول مرة تاخذ ثواني';
  try {
    const w = await ocr();
    const {data} = await w.recognize(f, {}, {blocks:true});
    const r = parseShot(data.text);
    $('km').value = $('mins').value = $('pay').value = '';
    if (r.mode === 'offer' && !r.pay) r.pay = await bigPrice(f, data, r.km);
    if (!r.mode) { $('shotMsg').textContent = 'ما عرفنا نوع الصورة. اكتب الأرقام بنفسك.'; return; }
    st.mode = r.mode; if (r.app) st.app = r.app; st.prod = r.prod || ''; save(); drawForm();
    if (r.km) $('km').value = r.km; if (r.mins) $('mins').value = r.mins; if (r.pay) $('pay').value = r.pay;
    const miss = [!r.km && 'المسافة', !r.mins && 'المدة', !r.pay && 'المبلغ'].filter(Boolean);
    $('shotMsg').textContent = (r.rider ? `الراكب دفع ${r.rider} والتطبيق دفع ${r.promo}. ` : '') +
      (miss.length ? `عبّينا اللي قدرنا عليه. اكتب ${miss.join(' و')} بنفسك، وتأكد من الأرقام قبل الإرسال.` : 'عبّينا الأرقام. تأكد منها قبل الإرسال.');
    if (!r.pay) $('pay').focus();
  } catch (e) { $('shotMsg').textContent = 'ما اشتغلت القراءة، تأكد من النت أو اكتب الأرقام بنفسك.'; }
});
// The pay on an offer card is the tallest text above "على بُعد". Read just that line again, digits only. Arabic
// digits (١٣,٢٦) are not read reliably, so a price is filled in only when the line has Latin digits, and when the
// card shows "x.xx ر.س./كم" the price has to agree with it. Otherwise the captain types it: no guessed price.
let digP = null;
const digits = () => digP ??= (async () => {
  const w = await Tesseract.createWorker('eng', 1, {workerPath:'https://unpkg.com/tesseract.js@7.0.0/dist/worker.min.js',
    corePath:'https://unpkg.com/tesseract.js-core@7.0.0', langPath:new URL('lang', location.href).href, gzip:true});
  await w.setParameters({tessedit_char_whitelist:'0123456789.,', tessedit_pageseg_mode:'7'});
  return w;
})().catch(e => { digP = null; throw e; });
async function bigPrice(file, data, km) {
  try {
    const lines = []; for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) lines.push(l);
    const i = lines.findIndex(l => /بُ?عد/.test(l.text)); if (i < 1) return null;
    const hgt = l => l.bbox.y1 - l.bbox.y0;
    // tallest line with a digit or "ر.س" in it, not a map label or icon
    const cand = lines.slice(Math.max(0, i - 6), i).filter(l => /[\d٠-٩]|ر\.?س/.test(l.text) && hgt(l) < 300).sort((a, b) => hgt(b) - hgt(a))[0];
    if (!cand || (cand.text.match(/[0-9]/g) || []).length < 2) return null;
    const pad = Math.round(hgt(cand) * 0.25), W = Math.max(...lines.map(l => l.bbox.x1));
    const t = toLatin((await (await digits()).recognize(file, {rectangle:{left:0, top:Math.max(0, cand.bbox.y0 - pad), width:W, height:hgt(cand) + 2 * pad}})).data.text).replace(/\s/g, '').replace(',', '.');
    const m = t.match(/\d{1,3}\.\d{2}/), v = m ? +m[0] : null;
    if (!v || (km && (v / km < 0.15 || v / km > 8))) return null;
    const rate = toLatin(data.text).match(/(\d\.\d{2})\s*ر\.?\s*س\.?\s*\/\s*كم/);
    if (rate && km && Math.abs(v - rate[1] * km) / v > 0.08) return null;
    return v;
  } catch (e) {}
  return null;
}
window.wafferParseShot = parseShot;   // for tests

drawForm(); loadRates();
}
