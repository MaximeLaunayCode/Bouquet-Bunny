# Bloomroom

A single-player 3D flower arranging game for touchscreens and computers. Use a modern browser with WebGL 2 enabled. The packaged HTML contains its assets and runs offline. On phones, opening the hosted game in a browser is usually easiest.

## Play

- Pick a flower, plant, or decoration in the tray. Swipe the tray or use the arrows to see more.
- Drag a flower to reposition it. Select a stem to resize or turn it. The two overlapping-square controls move a stem farther away or closer to you.
- Drag empty space or the vase to rotate the arrangement. A tap on the vase opens the vase picker.
- Tap an active bow again to untie it. The bin clears the arrangement after confirmation. The dice creates a surprise arrangement. Undo and redo work within the current session.
- The upper right music control starts a quiet melody. The camera saves a 1400 × 1600 JPEG. You can also press and hold the finished image on mobile.
- Left and right arrow keys rotate the arrangement. Escape deselects. Delete removes the selected stem. Ctrl or Command Z undoes an edit. Add Shift to redo.

The last arrangement persists in local browser storage when available. Photos and stems stay on your device. Each vase holds up to 60 stems. Petals compress and curl at contact, branches bend, and leaves roll away from nearby objects. They recover as you separate the plants. The vase and hard ornaments stay rigid. If a placement would cause intersections, the last valid arrangement stays in place. The number of stems that fit depends on their size and placement. If a legacy arrangement cannot fit, the original is backed up in local storage under bloomroom-studio-v1-original before the game reopens the stems that fit.

## Build from source

Use Node.js 22 or newer and npm. Extract this folder, then run the following commands.

```sh
npm ci
npm test
npm run build
```

The build produces index.html. Open this standalone file directly or copy it to a static web server. If distributing the source through the in-game Help link, place Bloomroom-source.zip beside index.html.

The tests check the rendered triangles with a bounding volume hierarchy, independently of the placement algorithm. spacing.js separates flowers in 3D, routes stems, limits leaf growth and validates placements before drawing. The geometry in garden.js builds each mesh from parametric patches, curved stalks and vertex colours. view.js sets up Three.js, shading, shadow mapping and picking. presets.js defines the initial arrangement. main.js manages controls, audio, storage and photo export. shop.webp is an original AI-generated background plate. The interactive objects render in real time.

The checked-in icons.json contains transparent thumbnails rendered from the models. To regenerate after changing the models, set CHROMIUM_PATH to your Chromium executable (default /usr/bin/chromium), run npm run thumbnails and build again. Build tools require network access during initial package installation. Play requires no external services.

The licenses for Three.js, Lucide, DM Sans and Fraunces are included in THIRD-PARTY.txt and in the built game.

## Rendering and performance

Hardware-accelerated browsers use Three.js and WebGL 2. Browsers exposing a software graphics driver or no WebGL 2 can render the same meshes using a depth buffer and shadow map in WebAssembly. `raster.ts` is compiled with AssemblyScript during the build. The compiled renderer, the collision worker and the game assets are bundled into the offline HTML.

During a drag, the renderer samples the original deformed grids at lower density, with simpler lighting. A worker computes the full arrangement while the main thread displays short-range elastic movement. The pointer release runs the final collision check, restores all surface detail and recomputes shadows. This can take longer than a motion frame, especially in densely packed vases.

With Chromium installed, run `npm run test:render` for the live drag, background collision, undo and export checks. Set CHROMIUM_PATH to use a different local Chromium installation. Run `npm run bench` to measure the built game. To compare against a previous build, run `node performance.cjs /path/to/old/index.html 16`, then `node performance.cjs index.html 16` on the same machine. The benchmark reports interactive frame throughput and the separate release time for a 37-stem bouquet. It replays pointer movements at desktop and mobile viewport sizes. The mobile viewport uses the same computer's graphics driver, so it cannot estimate the speed of a particular phone.
