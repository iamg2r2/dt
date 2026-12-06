# Roadside Rescue: Two Worlds of Digital Transformation

An interactive 3D teaching demo. One miniature world, one car, one breakdown, handled twice:
without digital transformation (6 stages) and with IoT, AI, a connected service platform and a
Blockchain-backed service record (7 stages).

## Run it
Double-click `index.html`. It is fully self-contained (Three.js, code, styles and fonts are inlined),
so it needs no server, no internet and no CDN.

## Host on GitHub Pages
1. Create a repository and upload the contents of this folder.
2. Settings > Pages > Build and deployment: "Deploy from a branch", `main`, `/ (root)`.
3. Open the URL GitHub shows after a minute or two.

## Presenter controls
| Action | Control |
|---|---|
| Play / pause | Play button or Space |
| Next / previous stage | Buttons or arrow keys |
| Restart the current world | Restart or R |
| Jump to a stage | Numbered progress bar |
| Change world | Tabs at the top |
| Camera | Auto, Whole scene, Car, Centre; + / -, mouse wheel, drag for a slight orbit, double-click to reset |
| Sensors | "Inspect sensors", or click a sensor marker |
| Pacing | Untick Auto-advance to stop after each stage; Speed menu |

## Edit it
    npm install
    npm run build      # rewrites index.html

| Folder | Contents |
|---|---|
| `src/assets` | Car, characters, tow truck, service centre, island, cloud, blocks, data packets |
| `src/scenario` | State, state machine, `traditional.js` (World 1), `connected.js` (World 2) |
| `src/core` | Camera and lighting, routes, shared geometry helpers |
| `src/ui` | Page markup, styles, labels, explanation panel |

Both worlds use the same scene objects. Each stage is a function of time that describes what those
objects are doing, so pausing, rewinding and jumping always show a consistent picture.

## Note on the content
All sensor readings, the AI result, service coordination and Blockchain events are illustrative and
simulated in the browser. The AI result is a probable diagnosis. The Blockchain record is shown as a
permissioned, tamper-evident record of service events; it does not diagnose or store live readings.

## Licences
Three.js (MIT). Baloo 2 and Nunito fonts (SIL Open Font License). esbuild (MIT, build only).
