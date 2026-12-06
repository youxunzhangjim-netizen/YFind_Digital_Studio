# Studio typography assets

Newsreader and Plus Jakarta Sans are self-hosted from Fontsource variable packages 5.3.0, under their included OFL-1.1 licenses. `src/assets/fonts/manifest.json` records source files, versions and SHA-256 values. Latin and Latin extended subsets cover the existing English, French and Spanish UI; the CJK and monospace providers remain unchanged.

`src/fonts.css` embeds the WOFF2 bytes, so the double-clickable `Studio.html` also retains these fonts offline. Family aliases match the existing studio CSS. `public/font-licenses.txt` is included in the hosted build and embedded in the standalone preview. The hosting CSP allows data fonts. The local-only index redirect is omitted from hosted output by `scripts/local-preview.mjs`.

The studio retains its own dark editorial design. No stock photo depicts the studio office or claims to be a delivered client project. The workspace-wide visual catalogue is `../personal_sideproject/Monetize/_shared-assets/curated-2026-12-02/index.html`.
