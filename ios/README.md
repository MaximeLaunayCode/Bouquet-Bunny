# Bloomroom for iPhone

This is the renderer prototype from the [iOS plan at 2042d35](../docs/ios-architecture.md). It targets iOS 18 and later in Swift 6 language mode. The XcodeGen specification in [project.yml](project.yml) is the source of truth. Generated Xcode projects stay out of Git.

## Working without a Mac

1. Push changes under `ios/` on a branch. [Bloomroom iOS in GitHub Actions](https://github.com/MaximeLaunayCode/Bouquet-Bunny/actions/workflows/ios.yml) also runs on pull requests, edits to the workflow and changes to the shared shop artwork. Manual runs become available when the workflow reaches the default branch.
2. Open the run to see the Xcode version, portable Swift tests, XcodeGen output, unsigned iPhone Release build and simulator tests. These checks require no Apple account or signing secrets.
3. Download **Bloomroom-tests** from the run summary and open the Screenshots folder to inspect the interface. The accompanying test bundle is for Xcode. CI builds cannot be installed on an iPhone. Use TestFlight for that step.

With a Swift 6 toolchain on Linux or macOS, run `swift test --package-path ios/BloomCore` from the repository root. To reproduce the Apple builds on a macOS runner, see the [workflow](../.github/workflows/ios.yml). It installs XcodeGen and ensures that Xcode has its Metal compiler. Install the locked build dependencies with `npm ci --ignore-scripts` at the repository root using Node 22 or later. Run `cd ios && xcodegen generate` after changing project settings, asset sources or file membership.

## Studio prototype

Swipe through Flowers, Greenery, Decor and Vases. Tap a stem to add it, tap the vase to open its collection, or tap an active bow again to untie it. Use the chevron to fold the tray. The dice creates a variation from the starter stems. Drag the flower head to move it and drag the vase to rotate. Pinch to zoom and tap the percentage to reset. Undo and redo apply to the current session. Open Gallery to start another bouquet or reopen a saved one.

- **BloomCore** contains portable recipes, SIMD geometry and an actor for placement. The [starter fixture](BloomCore/Sources/BloomCore/Starter.swift) is generated from the web presets. The JSON uses UUIDs, ordered stems, 24-bit RGB integers and right-handed [x, y, z] positions in the web game's scene units. The vase base is at the origin, the rim is 2.49 units high, +x points right, +y up and +z toward the viewer at zero yaw. A stem position is its head centre. Scale is dimensionless and turn is in radians about local +z. Camera state is transient.
- **Studio** coordinates selection, previews and one saved edit per accepted release. **Scene** uses SwiftUI RealityView, RealityKit picking and LowLevelMesh. The Metal kernel compresses petals against contact planes from immutable rest vertices. The Swift fallback uses the same rule. The meshes, flower colours, shop background, tray images and app mark come from the web reference. The native app contains no web runtime.
- **Gallery** stores immutable JSON revisions with SwiftData. Sibling revisions remain separately reopenable. The default configuration uses on-device storage. Unknown schema or generator versions are left intact. Introduce explicit migrations and fixtures before changing version 1 behavior.

## Rendering the reference bouquet

XcodeGen calls [garden-assets.mjs](garden-assets.mjs) before project generation. It builds and validates the full starter through the original garden and spacing code, then exports indexed meshes for each stem, all 26 tray plants and picks, seven vases and four bows fitted to each vase. Run `node ios/garden-assets.mjs` from the repository root to regenerate the Swift fixture after an intentional preset change. The generated Garden.bin stays out of Git.

Each vertex contains three float4 values for position and bend weight, normal and petal mask, and RGB and key-light occlusion. RealityKit and Metal handle camera motion, picking, deformation and shading. Metal bends the stems, renders all active meshes into a light-space depth map and samples it to update per-vertex shadows when the bouquet changes or rotates. The build-time occlusion is retained for fallback rendering. Each new tray stem uses its saved seed, scale, turn and growth version to vary the full mesh, including bloom shape, orientation, leaf curl and pigment. Older stems without a growth version keep their existing appearance. The tray uses the web game’s thumbnails and the bundled Fraunces and DM Sans fonts under their included licenses. Version 1 arrangements retain their stored positions and use the new tray models. The historical per-seed shape, turn and scale are not reproduced by those models.

The 37 starter stems use the web solver's original contacts. During a drag the native solver estimates pressure at neighboring heads and along stalks. Stem bend peaks between the collar and bloom, leaf tips curl with pressure and petals compress against smooth contact planes. Every update starts from rest vertices for reversible deformation. This is a geometric approximation. Full stalk and leaf collisions, exports and the other launch features are pending. The 60-stem test covers the solver limit. Frame rate, memory, thermals and gesture performance still need real-device measurements.

## Preparing TestFlight

The bundle ID `com.maximelaunay.bloomroom` is provisional. No developer team, signing credentials or App Store Connect account are configured. The workflow never distributes a build.

1. With Apple Developer Program membership, register the final explicit App ID, enable iCloud with CloudKit and Push Notifications, associate the matching `iCloud.<bundle-id>` container, and create the App Store Connect app. Override `BLOOMROOM_BUNDLE_ID` in the build if the ID changes.
2. For provisioned development builds, pass `-xcconfig Config/Cloud.xcconfig` to xcodebuild. This opens a separate CloudGallery store backed by the private database and activates the [entitlements](Config/Bloomroom.entitlements). Verify offline use, sign-in, account changes, quotas and sibling recovery on two devices. Finish account isolation before using real player data. Validate the schema in CloudKit Console and deploy it to Production before TestFlight.
3. For a future manual release job, restrict access to a protected GitHub environment. Keep the distribution certificate, private key, profile and App Store Connect API credentials in environment secrets. Use a temporary keychain and clean up signing files on exit. Never expose signing material to pull requests.
4. Regenerate the project, require passing tests, and archive the Release scheme for `generic/platform=iOS` with signing enabled, the cloud configuration, `DEVELOPMENT_TEAM`, `APS_ENVIRONMENT=production` and an increasing `CURRENT_PROJECT_VERSION`. Use a provisioned signing identity and authenticate Xcode to App Store Connect. After approval, `xcodebuild -exportArchive` with [ExportOptions.plist](Config/ExportOptions.plist) uploads the signed archive directly. Review privacy, export compliance and tester access in App Store Connect.
