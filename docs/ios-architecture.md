# Bloomroom for iOS

**Proposed architecture** · Swift 6 · iOS 18+ · iPhone first

Build an offline flower studio with a personal gallery. A player should be able to create, reopen and photograph a bouquet without signing in. When iCloud is available, their arrangements should follow them across devices. The initial release needs no developer-operated server or separate Bloomroom account.

Keep the [web game](../README.md) as the reference for appearance, gestures and placement rules. This plan covers a native rebuild. The Apple UI and renderer will require separate implementations for Android, so keep the bouquet format portable.

## Application boundaries

| Component | Responsibility | Web reference |
| --- | --- | --- |
| SwiftUI views | Home, studio, flower tray, gallery and settings | [Template](../template.html), [styles](../style.css) |
| Studio view model | Use MVVM with Swift Observation. An @MainActor, @Observable view model coordinates gestures, selection and undo history. | [Controls](../main.js), [zoom](../zoom.js) |
| Flower engine | Generate meshes from recipes using Swift and SIMD. Keep geometry independent of UI and persistence. | [Geometry](../garden.js), [presets](../presets.js) |
| Placement solver | Use Swift Concurrency to isolate collision checks, bending and recovery from the main actor. | [Spacing](../spacing.js), [motion](../motion.js), [worker](../worker.js) |
| Scene | Use RealityKit for entities, lighting, picking and camera control. Use Metal compute for expensive mesh updates where profiling justifies it. | [Renderer](../view.js) |
| Gallery | Save accepted edits locally with SwiftData and synchronize through the user's private CloudKit database. | [Persistence](../main.js) |

During a drag, display a responsive preview and tag solver requests with a revision number. Discard stale results. On release, validate the final placement at full detail. Commit one undo step and save the accepted recipe. Restore the last valid placement if validation fails. Keep camera zoom and pan separate from the arrangement so photo exports always frame the whole bouquet.

## First milestone — prove the renderer

Prototype one vase and several interacting stems in a SwiftUI RealityView. Test RealityKit's [LowLevelMesh](https://developer.apple.com/documentation/realitykit/lowlevelmesh) on iOS 18 with Metal compute updates for petal contact and recovery. Compare the result with the web game before porting the full flower catalog.

- Profile dragging, rotation, selection and release in Instruments on an older supported iPhone and a recent device. Include a crowded bouquet and exercise the 60-stem limit with valid placements.
- Aim for 60 fps in ordinary use and at least 30 fps under heavy load. Measure input latency, peak memory during export and sustained thermal performance. These are targets awaiting device measurements.
- Reduce background mesh detail and shadow resolution during motion first. Preserve the selected flower's detail and restore full quality after release.
- If profiling or material tests expose a RealityKit limitation, evaluate a custom Metal renderer behind the same scene interface. Keep the Swift solver and SwiftUI screens intact.

## Saving and syncing

Store a versioned, Codable bouquet recipe. Include a stable bouquet ID, title, revision and parent revision IDs, schema and generator versions, vase, ribbon and ordered stems. Give each stem a stable ID, species, color, seed, transform and any parameters needed to reproduce its shape. Document units and coordinate conventions with the first fixtures. Bundle assets and regenerate meshes and thumbnails locally.

Keep old generator behavior available or migrate recipes explicitly. Preserve the original before migration and test that reopening a bouquet reproduces its placement. Keep device preferences in UserDefaults and purchase entitlements in StoreKit 2.

Use SwiftData with a private CloudKit container and enable iCloud and remote notification capabilities in Xcode. Use CloudKit-compatible defaults or optional fields and avoid uniqueness constraints. Validate the production schema before release.

| Situation | Expected behavior |
| --- | --- |
| Offline or iCloud unavailable | Save locally and allow continued editing. Test first launch without an account and later sign-in. |
| Quota exhausted or sync delayed | Preserve local changes. Explain known sync issues and avoid claiming that a local save reached another device. |
| Concurrent edits | Save immutable revisions. If two edits share a parent, preserve both and offer the alternative as a recoverable copy. |
| Account changed | Isolate account-specific data. Never upload the previous user's gallery to a new account automatically. |
| Deletion or reinstall | Deletions can propagate. Only synced data can return from iCloud. Offer independent recipe export for recovery. |

Private records use the player's iCloud quota. Test account transitions and conflict recovery on two physical devices. SwiftData handles routine synchronization, while revision handling and account isolation need explicit application logic.

## Release priorities

1. **Launch** — Offline studio, gallery, private sync, undo and redo. Use Core Haptics for optional placement feedback, AVFoundation for music and interruptions, and Core Image with PhotoKit for full-frame exports. Request add-only Photos access on save and offer the system share sheet. Use StoreKit 2 for premium packs with verified transactions and purchase restoration.
2. **Next** — Adaptive iPad layouts, WidgetKit Home Screen bouquets and interactive gifts. Give widgets cached thumbnails through an App Group. Prototype CKShare separately because private SwiftData sync alone does not provide recipient sharing.
3. **Later** — App Intents for creating bouquets, Core Spotlight for finding them, Lock Screen widgets, AR placement and dedicated Mac or visionOS experiences.

Prefer Apple frameworks and omit third-party analytics at launch. Review actual data flows, permissions and dependencies before selecting an App Store privacy label.

## Verification before launch

Port cases from the [collision](../collision.test.mjs) and [motion](../motion.test.mjs) suites to Swift Testing. Add recipe round-trip, migration and deterministic geometry tests. Use XCTest UI tests for gestures, undo, relaunch and export, with the [zoom](../zoom.test.cjs) and [rendering](../render.test.cjs) checks as references. Verify offline edits, cross-device convergence, denied Photos access, interrupted audio and restored purchases on devices.
