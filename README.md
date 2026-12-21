# وفِّر (Waffer)

قارن سعر مشوارك التقريبي بين تطبيقات التوصيل في السعودية، بدون حساب.

- Map: MapLibre GL + OpenFreeMap vector tiles (OpenStreetMap data), own light style in map-style.json. Search: Photon while typing, Nominatim on explicit search. Road distance: FOSSGIS OSRM (routing.openstreetmap.de), then the OSRM demo, then FOSSGIS Valhalla, each with a timeout; answers cached on the phone; straight-line estimate if all fail.
- Prices are estimates from editable per-app rates, corrected by what the user says they paid.
- No account, no backend: everything stays in the browser's localStorage.
- Not affiliated with any ride app.

Static site: open `index.html` from any HTTPS host (GitHub Pages). Location needs HTTPS.
