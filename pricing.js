// وفِّر: إعدادات التسعير. كل الأرقام اللي تحدد السعر التقديري هنا، عشان تنضبط من مكان واحد.
// The app (app.js) and the route-page generator (tools/make-pages.js) both read this file.
// Price of one product = max(min × mu0, (b + k × km + m × minutes) × surge[traffic] × mu0 + mu1) × zone factor
// × correction from people's reports. Minutes = road minutes × slow[traffic].
window.WAFFER_PRICING = {
  // Each app has three products (class 0 = standard, 1 = premium, 2 = XL) with price factors mu,
  // plus optional cheaper products in the standard class (sv: [[name, price factor], ...]).
  // Rates fitted to real fares seen in Abha (Dec 2026), Abha → Al Rashid Mall (10.6 km, 13 min) and
  // Abha → Mahayil (91.2 km, 88 min): UberX 17.95 / 159.94, UberX Saver 14.90 / 138.91, UberXL — / 182.99,
  // Wait & Save 13.90 / 128.92; Careem Go 16.39 / —, Budget 14.05 / 153.17, Max 25.02 / —; Bolt 16.00 / —.
  // Uber now within about ±3% on both trips. Careem's long trip is inferred from Budget. Bolt and Jeeny need more data.
  apps: [
    // Uber factors fitted to real fares (short ~11 km and long ~91 km): Priority 20.98/172.98, Comfort 19.98-20.98/179.98,
    // UberXL 25.98/182.99 against UberX 16.95-17.96/159.94. Black has no Abha data: estimate.
    {id:'uber',   n:'أوبر', c:'#111111', q:'fit', r:{b:-1.2, k:1.622, m:0.15, min:10}, mu:[[1,0], [1.063,3], [1.12,0.9], [1.8,5], [1.098,7.4]],
     p:['UberX','أوبر أولوية','Uber Comfort','Uber Black','UberXL'], sv:[['Uber Wait & Save', 0.79], ['UberX Saver', 0.85]],
     // Eastern Province (Khobar, Al Khuzama, Tue 22 Dec 2026 11:44, no surge), road km, X/Saver/Wait&Save:
     // ~1 km 12.95/9.91/8.13 (Comfort 16.99, Black 27.98) · Rashid Mall 15.1 km 25.96/20.92/19.61 (Comfort 32.97)
     // · Mall of Dhahran 17.8 km 25.96/19.91/19.38 (XL 31.97, Comfort 32.97) · DMM 60.2 km 116.96/98.91/79.21 (XL 163.97).
     // In town X ≈ 12.3 + 0.82/km; the airport is ~1.9× that line: zone dmm.
     cities:{dammam:{r:{b:12.3, k:0.82, m:0, min:10}, mu:[[1,0], [1.063,3], [1.27,0], [1.8,5], [1.23,0]],
       sv:[['Uber Wait & Save', 0.87, -3], ['UberX Saver', 0.80]]}}},
    // Careem on the same short trip (10.6 km, 13 min): Go 16.39 and 17.93, Budget 14.05 and 13.95, Comfort 20.98,
    // Max 25.02. Business is Careem's top class: estimate.
    {id:'careem', n:'كريم', c:'#2fb35b', q:'fit', r:{b:-4.65, k:1.874, m:0.15, min:10}, mu:[[1,0], null, [1.17,0], [1.6,0], [1.46,0]],
     p:['كريم Go','','كريم Comfort','كريم Business','كريم Max'], sv:[['كريم Go توفير', 0.816]],
     // Eastern Province (same place, 11:46), Go/Budget/Comfort: ~1.3 km 12.94/9.95/14.98 · Rashid Mall 15.1 km
     // 29.93/21.95/31.98 · Mall of Dhahran 17.8 km 32.95/23.95/34.98 · DMM 60.2 km 140.96/75.95/147.97.
     // In town Go = 11.38 + 1.219/km; Comfort = Go + 2; Budget ≈ 0.74×. Airport: Go ~1.66×, Budget ~1.21×: zone dmm.
     cities:{dammam:{r:{b:11.38, k:1.219, m:0, min:10}, mu:[[1,0], null, [1,2], [1.6,0], [1.46,0]], sv:[['كريم Go توفير', 0.74]]}}},
    // Bolt, Kaiian, SAMA and Eco Ride fitted to one real set of fares each on that trip (Dec 2026, night, no surge):
    // Bolt 16 / Priority 19 / Wait & Save 15 / Comfort 19 / XL 23; SAMA Economy 15.75 / Lady 22.49;
    // Kaiian (old, replaced below) Small 16 / Medium 27 / Family 36; Jeeny Eco Lite 11.95 / Priority 15.93.
    // One trip each: the per-km rate is a guess shared with the others; people's reports correct it.
    // Bolt Premium seen at 29 and 39 when Bolt was 16-19: about 1.9×.
    {id:'bolt',   n:'بولت', c:'#1a9e63', q:'one', r:{b:0, k:1.325, m:0.15, min:9},  mu:[[1,0], [1.19,0], [1.19,0], [1.9,0], [1.44,0]],
     p:['Bolt','Bolt أولوية','Bolt راحة','Bolt Premium','Bolt XL'], sv:[['Bolt انتظر ووفر', 0.94]],
     // Eastern Province (Khobar, Al Khuzama, Tue 22 Dec 2026 11:56), Bolt/Priority/Comfort/Wait&Save/Premium:
     // ~1 km 11/17/13/11/17 · Rashid Mall 15.1 km 25/39/29/22/39 · Mall of Dhahran 17.8 km 29/45/29/25/69
     // · DMM 60.2 km 99/159/119/89/159. In town Bolt = 9.85 + 1.046/km; priority ≈ 1.56×, comfort ≈ 1.11×,
     // Wait & Save ≈ 0.85× + 1, Premium ≈ 1.6× (69 once). Airport ~1.36× the line: zone dmm.
     cities:{dammam:{q:'fit', r:{b:9.85, k:1.046, m:0, min:11}, mu:[[1,0], [1.56,0], [1.11,0], [1.6,0], [1.44,0]],
       sv:[['Bolt انتظر ووفر', 0.85, 1]]}}},
    // Jeeny (pink app, "Eco Lite" and "Priority", Jeeny MAX): quotes from the owner's phone (Khobar, Al Khuzama,
    // Tue 22 Dec 2026 11:33-11:40), road km: ~2 km 7.94/10.17 · ~16 km 19.82/26.56 · Dhahran Mall 17.8 km 22.46/30.11
    // · DMM airport 60.2 km 77.75/100.78 (and 77.52/100.47: Jeeny names that pin "Dammam Principality").
    // In town: 6.1 + 0.893/km, min 8; priority ≈ 1.31×; the airport is ~30% above the line: zone dmm.
    // The earlier "Eco Lite 11.95 / Priority 15.93" set was Jeeny too, not Eco Ride.
    {id:'jeeny',  n:'جيني', c:'#d6338a', q:'fit', r:{b:6.1, k:0.893, m:0, min:8},  mu:[[1,0], [1.31,0], null, null, null],
     p:['جيني إيكو لايت','جيني الأولوية','','','']},
    // Kaiian fitted to 5 quotes from the owner's phone (Khobar, Al Khuzama, Tue 22 Dec 2026 11:20, no rush), road km:
    // 8.7 km 15/19/21 · 15.1 km 24/30/34 · 33.1 km 44/55/67 · 39.5 km 56/69/86 · DMM airport 60.2 km 96/117/134
    // (small/medium/family). Small = 4 + 1.275/km within ±5% (no visible per-minute part); medium ≈ 1.24×,
    // family ≈ 1.47×; "starts from 11". The airport trip is ~17% above the line: zone dmm below.
    {id:'kaiian', n:'كيان', c:'#5b2d8e', q:'fit', r:{b:4, k:1.275, m:0, min:11},  mu:[[1,0], null, [1.24,0], null, [1.47,0]],
     p:['كيان صغيرة','','كيان متوسطة','','كيان عائلية']},
    // SAMA fitted to 4 quotes from the owner's phone (Khobar, Al Khuzama, Tue 22 Dec 2026 11:28, no rush), road km:
    // ~1.2 km 8.14/14.10/10.75/15.40 · 15.1 km 21.04/28.73/28.90/37.07 · 33.1 km 39.03/49.36/54.40/67.45 (family
    // 62.83, lady family 67.01) · DMM airport 60.2 km 60.66/74.89/85.64/104.39 (economy/lady/comfort/black).
    // Economy = 7.7 + 0.894/km within ±8%; lady ≈ 1.16× economy + 4.6; comfort ≈ 1.38×; black ≈ 1.72×;
    // family ≈ 1.61× (one quote). No airport extra seen.
    {id:'sama',   n:'سما',  c:'#c99a06', q:'fit', r:{b:7.7, k:0.894, m:0, min:8},  mu:[[1,0], null, [1.38,0], [1.72,0], [1.61,0]],
     p:['سما اقتصادية','','سما كومفورت','سما فاخرة','سما عائلية'], sv:[['سما ليدي', 1.16, 4.6]]},
    // Eco Ride: no real quotes yet (the Eco Lite set above was Jeeny's): its price is shown as "inside the app".
    {id:'ecoride', n:'إيكو رايد', c:'#2e8b57', q:'none', r:{b:4, k:1.0, m:0, min:8},  mu:[[1,0], null, null, null, null],
     p:['إيكو رايد','','','','']}
  ],

  // Traffic levels: 0 normal, 1 busy, 2 rush hour. surge raises the estimate, slow stretches the trip time.
  // Starting guesses, not measured: people's reports per traffic level correct them (fare_factors keeps t).
  traffic: {labels:['عادي', 'زحمة', 'ذروة'], surge:[1, 1.15, 1.4],
    // Eastern Province: no surcharge until one is measured. Khobar → DMM on 22 Dec 2026 at 20:52 (seen in a comparison
    // app) against 11:45 the same day: Bolt 89 / 99, UberX Saver 89.90 / 98.91, Wait & Save 85.62 / 79.21, so no rise.
    // Rush hour is not measured; the page warns that prices can go up then.
    surgeBy:{dammam:[1, 1, 1]}, slow:[1, 1.25, 1.6]},

  // When the roads are busy, by city, in local time (hours as decimals: 6.5 = 6:30). Days: 0 Sunday … 6 Saturday.
  // Work days are Sunday to Thursday, so rush hour is only on those days. Hours are approximate (تقريباً), from
  // the usual school and office times; change them here when reports show otherwise.
  peaks: {
    default: {work:[0, 1, 2, 3, 4], rush:[[7, 9], [16, 19]], busy:[[12, 15], [19, 23]], weekendBusy:[[17, 24]]},
    riyadh:  {work:[0, 1, 2, 3, 4], rush:[[6.5, 9], [15.5, 19.5]], busy:[[12, 15.5], [19.5, 24]], weekendBusy:[[16, 24], [0, 1.5]]},
    jeddah:  {work:[0, 1, 2, 3, 4], rush:[[7, 9], [16, 19]], busy:[[12, 15], [19, 24]], weekendBusy:[[17, 24], [0, 2]]}
  },

  // Areas with their own price factor (f) for trips that start or end inside them (r in km), such as airports.
  // f applies to every app; apps:{id:factor} overrides it for one app when measured. Measured at DMM only so far (Dec 2026); Riyadh/Jeddah airports not measured.
  zones: [
    {id:'ruh', n:'مطار الملك خالد', lat:24.9586, lon:46.7110, r:4, f:1},
    {id:'jed', n:'مطار الملك عبدالعزيز', lat:21.6840, lon:39.1635, r:4, f:1},
    {id:'ahb', n:'مطار أبها', lat:18.2417, lon:42.6538, r:3, f:1},
    {id:'dmm', n:'مطار الملك فهد', lat:26.4688, lon:49.7968, r:5, f:1, apps:{kaiian:1.17, jeeny:1.3, uber:1.9, 'uber|Uber Wait & Save':1.56, 'uber|UberXL':2.16, careem:1.66, bolt:1.36, 'careem|كريم Go توفير':1.21}}
  ]
};
