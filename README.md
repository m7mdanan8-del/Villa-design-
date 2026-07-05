# Modern Villa — Realistic 3D

An interactive, realistic 3D model of a modern villa built with [Three.js](https://threejs.org/).
Everything is procedural — no external image assets — so the whole project is
self-contained and works offline.

![Modern villa 3D](docs/villa-day.png)

## Features

- **Two-story modern villa** — white plaster and dark accent volumes, floor-to-ceiling
  glazing, wood-slat feature wall, cantilevered flat roofs, balcony with glass railing
- **Physically-based rendering** — ACES filmic tone mapping, PBR materials, real-time
  sky environment reflections on glass and water
- **Swimming pool** — clear transmissive water with animated ripples over a tiled basin
- **Dynamic sun** — sliders for sun elevation and direction; the sky, shadows,
  reflections, and fog update live. At dusk the interior and pool lights fade in
- **Landscaping** — palm trees, hedges, bushes, loungers, umbrella, and a distant
  treeline with atmospheric haze
- **Procedural textures** — grass, pavers, wood grain, plaster bump, pool tiles, and
  the water ripple normal map are all generated on a canvas at load time

## Run it

ES modules need to be served over HTTP (opening `index.html` directly from disk won't work):

```bash
# any static server works, e.g.
python3 -m http.server 8000
# then open http://localhost:8000
```

Or enable **GitHub Pages** for this repository (Settings → Pages → deploy from branch)
and open the published URL.

## Controls

| Input | Action |
| --- | --- |
| Left-drag | Orbit around the villa |
| Scroll | Zoom |
| Right-drag | Pan |
| Sun elevation slider | Time of day (low = sunset, interior lights come on) |
| Sun direction slider | Rotate the sun around the site |

## Project structure

```
index.html   — page, UI overlay, import map
main.js      — the whole scene: materials, villa, pool, landscaping, lighting
lib/         — vendored Three.js r160 (core + OrbitControls + Sky)
```
