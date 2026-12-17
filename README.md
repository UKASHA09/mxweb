# Maxbalk Aerospace website

Static site (plain HTML, CSS and JavaScript, no build step). Open `index.html` in a browser, or upload the whole folder to any static host (Netlify, Vercel, GitHub Pages, Cloudflare Pages, S3).

## Pages
- `index.html`: home (boot sequence, GNSS switch, strip-the-airframe scroll, live traces, mission replay)
- `systems.html`: the in-house electronics stack, layer by layer
- `navigation.html`: GPS-denied navigation
- `carriers.html`: MX Velarion, MX Raider, MX Raevion VT
- `lab.html`: design, simulation, fabrication, flight test, milestones

## Before going live
1. **Contact form**: there is no backend; submitting opens the visitor's email app addressed to sales@maxbalk.com. Swap in a form service later if you want messages without email apps.
2. **Copy check**: navigation wording is deliberately general ("onboard sensors", "sensor fusion"). Add specifics you're comfortable publishing.
3. **Milestone years**: only the 2024 and 2025 awards have dates; add years for the rest in `build.py` (LOG) or directly in the HTML.

## Editing
The pages are generated from `build.py` (shared header, footer and data). Edit it and run `python3 build.py`, or edit the HTML files directly.
Colours and type live at the top of `css/site.css`.

## 3D sections (Navigation page)
The fusion lab and mission planner use ES modules (`js/fusion.js`, `js/planner.js`, `js/mx3d.js`) and a bundled copy of three.js (MIT licence) in `js/vendor/`.
Browsers block modules opened straight from disk, so preview locally with a small web server, for example `python3 -m http.server` in this folder, then open http://localhost:8000. Any normal web host works as-is.
