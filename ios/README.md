# Bloomroom for iPhone

This is the renderer prototype from the [iOS plan at 2042d35](../docs/ios-architecture.md). It targets iOS 18 and later in Swift 6 language mode. The XcodeGen specification in [project.yml](project.yml) is the source of truth. Generated Xcode projects stay out of Git.

## Working without a Mac

1. Push changes under `ios/` on a branch. [Bloomroom iOS in GitHub Actions](https://github.com/MaximeLaunayCode/Bouquet-Bunny/actions/workflows/ios.yml) also runs on pull requests, edits to the workflow and changes to the shared shop artwork. Manual runs become available when the workflow reaches the default branch.
2. Open the run to see the Xcode version, portable Swift tests, XcodeGen output, unsigned iPhone Release build and simulator tests. These checks require no Apple account or signing secrets.
3. Download **Bloomroom-tests** from the run summary and open the Screenshots folder to inspect the interface. The accompanying test bundle is for Xcode. CI builds cannot be installed on an iPhone. Use TestFlight for that step.

With a Swift 6 toolchain on Linux or macOS, run `swift test --package-path ios/BloomCore` from the repository root. To reproduce the Apple builds on a macOS runner, see the [workflow](../.github/workflows/ios.yml). It installs XcodeGen and ensures that Xcode has its Metal compiler. Run `cd ios && xcodegen generate` after changing project settings, asset sources or file membership.

## Studio prototype

Swipe through Flowers, Greenery, Decor and Vases. Tap a stem to add it, tap the vase to open its collection, or tap an active bow again to untie it. Use the chevron to fold the tray. The dice creates a variation from the starter stems. Drag the flower head to move it and drag the vase to rotate. Select a stem to resize, twist or change its depth. Pinch to zoom, use the hand to pan and tap the percentage to reset. Undo and redo apply to the current session. Open Gallery to start another bouquet or reopen a saved one.

- **BloomCore** contains portable recipes, SIMD geometry and an actor for placement. The [starter fixture](BloomCore/Sources/BloomCore/Starter.swift) is generated from the web presets. The JSON uses UUIDs, ordered stems, 24-bit RGB integers and right-handed [x, y, z] positions in the web game's scene units. The vase base is at the origin, the rim is 2.49 units high, +x points right, +y up and +z toward the viewer at zero yaw. A stem position is its head centre. Scale is dimensionless and turn is in radians about local +z. Camera state is transient.
- **Studio** coordinates selection, previews and one saved edit per accepted release. **Scene** uses SwiftUI RealityView, RealityKit picking and LowLevelMesh. The Metal kernel compresses petals against contact planes from immutable rest vertices. The Swift fallback uses the same rule. The meshes, flower colours, shop background, tray images and app mark come from the web reference. The native app contains no web runtime.
- **Gallery** stores immutable JSON revisions with SwiftData. Sibling revisions remain separately reopenable. The default configuration uses on-device storage. Unknown schema or generator versions are left intact. Introduce explicit migrations and fixtures before changing version 1 behavior.

## Rendering the reference bouquet

The iOS build uses Swift and the checked-in assets. No JavaScript, Node packages or web geometry build step are needed. The 98 templates in `App/Resources/Botany.bin` preserve the starter, species, vessels and ribbon fits from the reference at a026ace. Each record has two little-endian UInt32 counts (vertices, patches), the patch dimensions as UInt16 column/row pairs, and full precision samples. Each sample has three float4 values for position and bend weight, normal and part mask, and pigment and fallback occlusion. Swift maps the archive, reconstructs the indexed grids on demand and grows new flowers using the recipe seed. This is a hybrid generator. Layered petals, rays, spathes and lavender florets use procedural Swift equations. Other details such as small flower profiles, pigments, stamens, stems and leaves use the original samples as shape inputs. The starter and earlier growth versions retain their reference geometry.

During a drag, the solver uses head contact planes, stalk rings and capsules along leaf midribs. It caches stationary pairs, tests overlapping bounding boxes, and computes pressure on individual blades. The neck stays anchored. This is a soft contact model, so crowded leaves and branches can still intersect. The original starter pairs retain their authored spacing. The Metal pass reuses unchanged poses and recalculates visibility from the full triangle set for the flowers and tabletop. The shadow map stays at 1536 square with 16 samples during movement. The Swift fallback retains baked shading. Real-device frame rate, memory, thermals and gesture latency still need measurement.

## Reproducing the CPU benchmark

Run `sh ios/Benchmarks/run.sh` with Swift 6. For the original version, pass two absolute paths to that script, the BloomCore source directory from a026ace and the Garden.bin from that checkout. Both runs compile with whole-module optimization. Compare medians after the first trial. The tests prepare the 39 starter meshes, search 40 times for a 60th daisy and evaluate 400 drag positions in the same 59-stem bouquet. The last column checks the suggested positions and contact counts. The new solver also computes individual stalk and leaf contact during dragging. These timings exclude RealityKit, Metal, SwiftUI, file mapping and device display time.

## Preparing TestFlight

The bundle ID `com.maximelaunay.bloomroom` is provisional. No developer team, signing credentials or App Store Connect account are configured. The workflow never distributes a build.

1. With Apple Developer Program membership, register the final explicit App ID, enable iCloud with CloudKit and Push Notifications, associate the matching `iCloud.<bundle-id>` container, and create the App Store Connect app. Override `BLOOMROOM_BUNDLE_ID` in the build if the ID changes.
2. For provisioned development builds, pass `-xcconfig Config/Cloud.xcconfig` to xcodebuild. This opens a separate CloudGallery store backed by the private database and activates the [entitlements](Config/Bloomroom.entitlements). Verify offline use, sign-in, account changes, quotas and sibling recovery on two devices. Finish account isolation before using real player data. Validate the schema in CloudKit Console and deploy it to Production before TestFlight.
3. For a future manual release job, restrict access to a protected GitHub environment. Keep the distribution certificate, private key, profile and App Store Connect API credentials in environment secrets. Use a temporary keychain and clean up signing files on exit. Never expose signing material to pull requests.
4. Regenerate the project, require passing tests, and archive the Release scheme for `generic/platform=iOS` with signing enabled, the cloud configuration, `DEVELOPMENT_TEAM`, `APS_ENVIRONMENT=production` and an increasing `CURRENT_PROJECT_VERSION`. Use a provisioned signing identity and authenticate Xcode to App Store Connect. After approval, `xcodebuild -exportArchive` with [ExportOptions.plist](Config/ExportOptions.plist) uploads the signed archive directly. Review privacy, export compliance and tester access in App Store Connect.
