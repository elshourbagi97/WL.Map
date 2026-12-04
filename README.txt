Aircraft Calculator / حاسبة الطائرات

OFFLINE USE / التشغيل بدون إنترنت
1. Upload the complete MapWL-main folder contents to GitHub Pages (or another HTTPS host).
2. Open the published app while online and wait for it to finish loading.
3. Close and reopen the app once while still online so the service worker can take control and cache the app files and Leaflet map library.
4. You can then use the calculator offline. Install it to the home screen for app-like use.

IMPORTANT MAP NOTE:
The calculator and its saved app files work offline after caching. Map imagery/tiles are downloaded only for areas viewed while online; the whole map of Egypt is not included. Open the areas you need while online before going offline.

IMPORTANT HOSTING NOTE:
Service workers do not work when opening index.html directly as a file (file://). Use GitHub Pages/HTTPS or localhost. Keep index.html, sw.js, manifest.webmanifest, and both icon files together in the same folder.

The Weight & Balance popup has one Close button at the bottom; the duplicate top Close button has been removed.
