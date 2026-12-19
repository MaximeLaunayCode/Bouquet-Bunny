import BloomCore
import RealityKit
import UIKit

@MainActor
final class BouquetScene {
    private struct Flower {
        let head: ModelEntity
        let stalk: ModelEntity
        let petals: PetalMesh
        let material: SimpleMaterial
    }

    let root = Entity()
    let camera = PerspectiveCamera()
    private let compute = PetalCompute()
    private var flowers: [UUID: Flower] = [:]
    private let bow = Entity()
    private let stalkMesh = MeshResource.generateCylinder(height: 1, radius: 0.035)

    init() {
        camera.camera.fieldOfViewInDegrees = 22
        let key = DirectionalLight()
        key.light.intensity = 2300
        key.look(at: .zero, from: [-4, 6, 5], relativeTo: nil)
        camera.addChild(key)
        let fill = DirectionalLight()
        fill.light.intensity = 900
        fill.look(at: .zero, from: [4, 1, 3], relativeTo: nil)
        camera.addChild(fill)
    }

    func installVase() async throws {
        let vase = try PetalMesh(surface: .flute(), compute: nil)
        let ceramic = ModelEntity(mesh: try await MeshResource(from: vase.mesh), materials: [material(0xfff4dd)])
        ceramic.name = "vase"
        ceramic.components.set(InputTargetComponent())
        ceramic.components.set(CollisionComponent(shapes: [
            ShapeResource.generateBox(size: [1.7, 2.45, 1.7]).offsetBy(translation: [0, 1.22, 0])
        ]))
        root.addChild(ceramic)
        let ribbon = material(0xf78592)
        bow.position = [0, 2.13, 0.78]
        let knot = ModelEntity(mesh: .generateSphere(radius: 0.16), materials: [ribbon])
        bow.addChild(knot)
        for side: Float in [-1, 1] {
            let loop = ModelEntity(mesh: .generateSphere(radius: 0.26), materials: [ribbon])
            loop.scale = [1.45, 0.8, 0.5]
            loop.position = [side * 0.38, 0.09, -0.07]
            loop.orientation = simd_quatf(angle: side * 0.3, axis: [0, 0, 1])
            bow.addChild(loop)
            let tail = ModelEntity(mesh: .generateBox(size: [0.24, 1.08, 0.05], cornerRadius: 0.02), materials: [ribbon])
            tail.position = [side * 0.28, -0.42, 0.22]
            tail.orientation = simd_quatf(angle: side * 0.48, axis: [0, 0, 1])
                * simd_quatf(angle: -0.4, axis: [1, 0, 0])
            bow.addChild(tail)
        }
        root.addChild(bow)
    }

    func reconcile(_ stems: [Stem]) async throws {
        let ids = Set(stems.map(\.id))
        for (id, flower) in flowers where !ids.contains(id) {
            flower.head.removeFromParent()
            flower.stalk.removeFromParent()
            flowers[id] = nil
        }
        // Prepare the whole group off-scene. MeshResource creation suspends and a
        // new recipe may cancel this task before the last flower is ready.
        var additions: [UUID: Flower] = [:]
        for stem in stems where flowers[stem.id] == nil {
            let petals = try PetalMesh(surface: .petals(for: stem), compute: compute)
            let mesh = try await MeshResource(from: petals.mesh)
            try Task.checkCancellation()
            let color = material(stem.color)
            let head = ModelEntity(mesh: mesh, materials: [color])
            head.name = stem.id.uuidString
            head.components.set(InputTargetComponent())
            head.components.set(CollisionComponent(shapes: [.generateSphere(radius: stem.radius)]))
            let pollen = ModelEntity(mesh: .generateSphere(radius: 0.21 * stem.radius),
                                     materials: [material(stem.species == .peony ? 0xd92b56 : 0xf6aa23)])
            pollen.position.z = (stem.species == .peony ? 0.38 : 0.08) * stem.radius
            head.addChild(pollen)
            let stalk = ModelEntity(mesh: stalkMesh, materials: [material(0x648657)])
            let flower = Flower(head: head, stalk: stalk, petals: petals, material: color)
            position(flower, at: stem.position)
            additions[stem.id] = flower
        }
        try Task.checkCancellation()
        for (id, flower) in additions {
            flowers[id] = flower
            root.addChild(flower.stalk)
            root.addChild(flower.head)
        }
    }

    func update(_ model: StudioModel, height: Float) {
        camera.position = [0, 3.55, height / (2 * tan(11 * Float.pi / 180))]
        root.orientation = simd_quatf(angle: model.yaw, axis: [0, 1, 0])
        bow.isEnabled = model.recipe.ribbon != nil
        for stem in model.stems {
            guard let flower = flowers[stem.id] else { continue }
            position(flower, at: stem.position)
            flower.head.model?.materials = [model.selected == stem.id ? material(0xffbe83) : flower.material]
            flower.petals.update(model.contacts[stem.id] ?? [], compute: compute)
        }
    }

    private func position(_ flower: Flower, at point: SIMD3<Float>) {
        flower.head.position = point
        let base = SIMD3<Float>(point.x * 0.1, 2.4, point.z * 0.1)
        let axis = point - base
        let length = simd_length(axis)
        flower.stalk.position = (base + point) / 2
        flower.stalk.scale.y = length
        if length > 0 {
            flower.stalk.orientation = simd_quatf(from: [0, 1, 0], to: axis / length)
        }
    }

    private func material(_ rgb: UInt32) -> SimpleMaterial {
        let color = UIColor(red: CGFloat(rgb >> 16) / 255, green: CGFloat((rgb >> 8) & 255) / 255,
                            blue: CGFloat(rgb & 255) / 255, alpha: 1)
        var material = SimpleMaterial(color: color, roughness: 0.68, isMetallic: false)
        material.faceCulling = .none
        return material
    }
}
