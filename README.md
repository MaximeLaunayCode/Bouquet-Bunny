# Bloomroom

A single-player 3D flower arranging game for touchscreens and computers. Use a modern browser with WebGL 2 enabled. The packaged HTML contains its assets and runs offline. On phones, opening the hosted game in a browser is usually easiest.

The [native iPhone prototype](ios/README.md) follows the [iOS architecture and roadmap](docs/ios-architecture.md). The web game remains the reference for appearance, gestures and placement. The instructions below cover the web game.

## Play

- Pick a flower, plant, or decoration in the tray. Swipe the tray or use the arrows to see more.
- Drag a flower to reposition it. Select a stem to resize or turn it. The two overlapping-square controls move a stem farther away or closer to you.
- Drag the vase to rotate the arrangement. At full view you can also drag empty space to rotate. A tap on the vase opens the vase picker.
- Scroll over a flower, pinch, or use the magnifiers to zoom up to 3.5×. While zoomed in, drag empty space or use the four arrow keys to pan. Tap the hand to pan over flowers with one finger or the mouse. Tap it again to resume arranging. Two-finger panning and Shift + drag also work. A middle-button drag also works. Tap the percentage to fit the whole bouquet again. The keyboard shortcuts are +, − and 0. Zoom only changes the view. Saved photos still include the whole arrangement.
- Tap an active bow again to untie it. The bin clears the arrangement after confirmation. The dice creates a surprise arrangement. Undo and redo work within the current session.
- The upper right music control starts a quiet melody. The camera saves a 1400 × 1600 JPEG. You can also press and hold the finished image on mobile.
- At full view the left and right arrow keys rotate the arrangement. Escape deselects. Delete removes the selected stem. Ctrl or Command Z undoes an edit. Add Shift to redo.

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

Tapping a flower highlights only its visible surfaces. The WebGL renderer reuses the scene depth and shadow map. The software renderer keeps an object ID and the original shaded color for each visible pixel. Switching to the vase picker restores the previous highlight without rendering the bouquet again.

During movement the selected stem retains its full mesh. Other models use sampled grids that preserve distinctive contours such as hearts and stars. The renderer moves each head or leaf as a unit between updates from the contact solver. Moving a flower preserves its tilt. WebGL uses hardware-filtered shadow comparisons. The software renderer samples shadows on the moving vertices, refreshing them on collision updates and as the bouquet turns. It saves the color and depth of the surfaces outside the elastic field so only affected triangles need to move between collision updates. A worker solves the arrangement in the background. Releasing a stem validates the placement and renders the full meshes with high-resolution shadows. This step may take longer in dense arrangements.

## Browser checks

Use Chromium, or set CHROMIUM_PATH to the path to its executable.

- `npm run test:render` checks the flower highlight, shadow restoration after a vase tap, lighting during a turn, a long drag, background collision handling, undo and photo export. It runs with automatic renderer selection and forced WebGL.
- `npm run test:zoom` exercises the wheel, pinch and pan gestures, keyboard shortcuts, zoomed picking, dragging and undo.
- `npm run bench:selection` reports median processing time in milliseconds across seven flower and vase taps. It includes picking, pointer handlers and canvas work. Screen refresh, deferred tray layout and compositing add to the time before an update appears.
- `node performance.cjs index.html 48` measures continuous rotation and flower dragging with 48 pointer moves each, followed by the time to finish the edit. The benchmark uses the 37-stem starter bouquet at desktop and mobile viewport sizes.

Both benchmarks accept a previous standalone HTML file as the first argument for comparisons on the same machine. The mobile viewport uses the host computer's graphics driver. Testing on a phone is needed for device-specific frame rates.
