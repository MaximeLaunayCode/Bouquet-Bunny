import BloomCore
import SwiftData
import UIKit
import Testing
@testable import Bloomroom

@MainActor
struct StudioTests {
    @Test func dragCreatesOneRevisionAndRejectsOverlap() async throws {
        let gallery = try Gallery(inMemory: true)
        let model = try StudioModel(gallery: gallery)
        let first = model.recipe.stems[0]
        await model.drag(id: first.id, translation: [-0.1, 0, 0], finished: false)
        #expect(!model.canUndo)
        await model.drag(id: first.id, translation: [-0.2, 0, 0], finished: true)
        let moved = model.recipe
        #expect(moved.stems[0].position.x < first.position.x)
        #expect(try gallery.latest() == moved)
        let overlap = moved.stems[1].position - moved.stems[0].position
        await model.drag(id: first.id, translation: overlap, finished: true)
        #expect(model.recipe == moved && model.preview == nil)
        #expect(try gallery.container.mainContext.fetchCount(FetchDescriptor<SavedRevision>()) == 2)
        await model.undo()
        #expect(model.recipe.stems.first == first && !model.canUndo)
        await model.redo()
        #expect(model.recipe.stems == moved.stems)
        #expect(try gallery.latest().revision == model.recipe.revision)
    }

    @Test func vaseAndRibbonChangesSurviveHistory() async throws {
        let gallery = try Gallery(inMemory: true)
        let model = try StudioModel(gallery: gallery)
        await model.choose(.porcelain)
        await model.toggle(.sage)
        await model.toggle(.sage)
        #expect(model.recipe.ribbon == nil)
        await model.undo()
        #expect(model.recipe.ribbon == .sage)
        #expect(model.recipe.vase == .porcelain)
        await model.redo()
        #expect(try gallery.latest() == model.recipe)
    }

    @Test func galleryKeepsSiblingRevisions() throws {
        let parent = Bouquet.starter()
        let left = parent.replacingStems(with: [])
        let right = parent.replacingStems(with: Array(parent.stems.prefix(1)))
        let records = try [left, parent, right].map { try SavedRevision($0) }
        #expect(Gallery.heads(records) == [left, right])
    }
}

import Foundation

@MainActor @Test func fullResolutionStudioAssets() throws {
    #expect(UIImage(named: "Brand") != nil)
    #expect(UIFont(name: "Fraunces-SemiBold", size: 26) != nil)
    #expect(UIFont(name: "DMSans-SemiBold", size: 12) != nil)
    let url = try #require(Bundle.main.url(forResource: "Botany", withExtension: "bin"))
    let garden = try Garden(data: Data(contentsOf: url))
    #expect(garden.models.count == 98)
    #expect(Set(Species.tray) == Set(Species.allCases))
    for vase in Bouquet.Vase.allCases {
        #expect(Catalog.vessels[vase.rawValue] != nil)
        for ribbon in Bouquet.Ribbon.allCases {
            #expect(Catalog.vessels[vase.rawValue + "-" + ribbon.rawValue] != nil)
        }
    }
    for key in Catalog.names.keys {
        #expect(Bundle.main.url(forResource: key, withExtension: "webp") != nil)
    }
    let vertices = garden.models[1...37].reduce(0) { $0 + $1.surface.vertices.count }
    #expect(vertices == 191298)
    let peony = garden.models[3].surface
    #expect(peony.vertices.count == 9368)
    #expect(peony.flexed(against: []) == peony.vertices)
}

import Metal
import RealityKit

@MainActor @Test func movingOccluderChangesMetalShadows() throws {
    let renderer = try #require(ShadowRenderer())
    let surface = Surface.petals(for: Stem(.peony, at: [0,5,0], seed: 33))
    let receiver = try PetalMesh(surface: surface, renderer: renderer)
    let caster = try PetalMesh(surface: surface, renderer: renderer)
    receiver.position = [0,5,0]
    func visibility(_ offset: SIMD3<Float>) throws -> Float {
        caster.position = receiver.position + offset
        let command = try #require(renderer.render([receiver,caster], yaw: 0))
        command.waitUntilCompleted()
        try #require(command.status == .completed)
        var shade: Float = 0
        receiver.mesh.withUnsafeBytes(bufferIndex: 0) { bytes in
            let values = bytes.bindMemory(to: SIMD4<Float>.self)
            for i in stride(from: 2, to: values.count, by: 3) { shade += values[i].w }
        }
        return shade
    }
    let occluded = try visibility([-0.72,0.87,0.53])
    let uncovered = try visibility([3,0,0])
    #expect(occluded > uncovered + 1)
    #expect(try visibility([-0.72,0.87,0.53]) == occluded)
}
