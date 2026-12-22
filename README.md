# وفِّر (Waffer)

قارن سعر مشوارك التقريبي بين تطبيقات التوصيل في السعودية، بدون حساب.

- Map: MapLibre GL + OpenFreeMap vector tiles (OpenStreetMap data), own light style in map-style.json. Search: Photon while typing, Nominatim on explicit search. Road distance: FOSSGIS OSRM (routing.openstreetmap.de), then the OSRM demo, then FOSSGIS Valhalla, each with a timeout; answers cached on the phone; straight-line estimate if all fail.
- Prices are estimates from editable per-app rates, corrected by what the user says they paid.
- No account, no backend: everything stays in the browser's localStorage.
- Not affiliated with any ride app.

Static site: open `index.html` from any HTTPS host (GitHub Pages). Location needs HTTPS.

## إعدادات التسعير
كل أرقام التسعير في `pricing.js`: تسعيرة كل تطبيق وفئاته، ومعامل الزحمة، وأوقات الذروة لكل مدينة (الرياض وجدة وغيرها)، ومعاملات المناطق مثل المطارات.
عدّل الملف، ثم شغّل `node tools/make-pages.js` عشان تتحدث صفحات المشاوير.

## سجل الأحداث ودقة الأسعار
الموقع يسجل الأحداث في الجوال بس، ويحتفظ بآخر 500 حدث: `click`، `app_store_open`، `promo_copy` (نسخ الوجهة أو رابط المشاركة)، `price_submitted`، `screenshot_uploaded`.
افتح القائمة ← «دقة الأسعار» عشان تشوف الجدول أو تنزّله بصيغة JSON أو CSV. ومن الـ console تقدر تشغّل `wafferExport()`.
للأسعار اللي أرسلها كل الناس، شوف view اسمه `fare_accuracy` في Supabase (صاحب المشروع بس يقدر يقراه، شوف supabase.sql).

## البحث بجملة
يكتب العميل المشوار كامل في خانة البحث، مثل «من البيت للمطار بكرة 5 العصر»، أو «وديني النخيل مول الحين عائلي»، أو «اروح الدوام بعد نص ساعة».
الموقع يفهم من وين ولوين، والوقت، والفئة (عائلية، فاخرة…)، والأرخص أو الأسرع، وبعدها يقارن مباشرة.
الفهم بقواعد بسيطة داخل الجوال (parseAsk في app.js). ما فيه ذكاء اصطناعي، وما ينرسل النص لأي مكان.
