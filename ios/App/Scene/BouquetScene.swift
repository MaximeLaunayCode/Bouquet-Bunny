import BloomCore
import RealityKit
import UIKit

@MainActor
final class BouquetScene {
    private struct Flower {
        let geometry: Stem
        let entity: ModelEntity
        let petals: PetalMesh
        let origin: SIMD3<Float>
    }

    let root = Entity()
    private var table: PetalMesh?
    let floorRoot = Entity()
    let camera = PerspectiveCamera()
    private let renderer = ShadowRenderer()
    private var vesselMeshes: [PetalMesh] = []
    private var lastYaw: Float?
    private var lastSelected: UUID?
    private var flowers: [UUID: Flower] = [:]
    private var vessel: Entity?
    static let library: Garden? = {
        guard let url = Bundle.main.url(forResource: "Botany", withExtension: "bin"),
              let data = try? Data(contentsOf: url, options: .mappedIfSafe) else { return nil }
        return try? Garden(data: data)
    }()
    private let garden = BouquetScene.library
    private let shader: CustomMaterial?

    init() {
        camera.camera.fieldOfViewInDegrees = 6
        camera.camera.far = 500
        if let library = MTLCreateSystemDefaultDevice()?.makeDefaultLibrary() {
            shader = try? CustomMaterial(surfaceShader: .init(named: "gardenSurface", in: library),
                                         lightingModel: .unlit)
        } else { shader = nil }
    }

    private func material(shine: Float = 0, selected: Bool = false) throws -> CustomMaterial {
        guard var result = shader else { throw CocoaError(.fileReadUnknown) }
        result.faceCulling = .none
        result.custom.value = [shine, selected ? 1 : 0, 0, 0]
        return result
    }

    func installTable() async throws {
        guard let renderer else { return }
        let receiver = try PetalMesh(surface: .tabletop(),renderer: renderer)
        var shadow = try material()
        shadow.custom.value = [0,0,1,0]
        shadow.blending = .transparent(opacity: 1.0)
        let mesh = try await MeshResource(from: receiver.mesh)
        table = receiver
        floorRoot.addChild(ModelEntity(mesh: mesh, materials: [shadow]))
        lastYaw = nil
    }

    func installVase(_ style: Bouquet.Vase, ribbon: Bouquet.Ribbon?) async throws {
        guard let garden else { throw CocoaError(.fileReadCorruptFile) }
        guard let index = Catalog.vessels[style.rawValue] else { throw CocoaError(.fileReadCorruptFile) }
        let vase = try PetalMesh(surface: garden.models[index].surface, renderer: renderer)
        let ceramic = ModelEntity(mesh: try await MeshResource(from: vase.mesh), materials: [try material(shine: 0.85)])
        ceramic.name = "vase"
        ceramic.components.set(InputTargetComponent())
        ceramic.components.set(CollisionComponent(shapes: [
            ShapeResource.generateBox(size: [1.7, 2.45, 1.7]).offsetBy(translation: [0, 1.22, 0])
        ]))
        var meshes = [vase]
        if let ribbon, let bowIndex = Catalog.vessels[style.rawValue + "-" + ribbon.rawValue] {
            let bow = try PetalMesh(surface: garden.models[bowIndex].surface, renderer: renderer)
            meshes.append(bow)
            ceramic.addChild(ModelEntity(mesh: try await MeshResource(from: bow.mesh), materials: [try material(shine: 0.39)]))
        }
        try Task.checkCancellation()
        vessel?.removeFromParent()
        vesselMeshes = meshes
        lastYaw = nil
        vessel = ceramic
        root.addChild(ceramic)
    }

    func reconcile(_ stems: [Stem]) async throws {
        guard let garden else { throw CocoaError(.fileReadCorruptFile) }
        let ids = Set(stems.map(\.id))
        for (id, flower) in flowers where !ids.contains(id) {
            flower.entity.removeFromParent()
            flowers[id] = nil
        }
        // Build the whole group before attaching it to avoid partial arrangements.
        var additions: [UUID: Flower] = [:]
        for stem in stems where flowers[stem.id]?.geometry != stem.geometry {
            // Version 1 has no template IDs. Use the corresponding tray model
            // while retaining its saved placement and original revision.
            let tray = Species.tray.firstIndex(of: stem.species).map { 39 + $0 }
            guard let index = stem.template ?? tray, garden.models.indices.contains(index) else {
                throw CocoaError(.fileReadCorruptFile)
            }
            let model = garden.models[index]
            let surface = await Task.detached(priority: .userInitiated) { model.plant(stem) }.value
            try Task.checkCancellation()
            let petals = try PetalMesh(surface: surface, renderer: renderer)
            let mesh = try await MeshResource(from: petals.mesh)
            try Task.checkCancellation()
            let entity = ModelEntity(mesh: mesh, materials: [try material()])
            entity.name = stem.id.uuidString
            entity.position = stem.position
            entity.components.set(InputTargetComponent())
            entity.components.set(CollisionComponent(shapes: [.generateSphere(radius: max(0.35, stem.radius))]))
            additions[stem.id] = Flower(geometry: stem.geometry, entity: entity, petals: petals, origin: model.origin)
        }
        try Task.checkCancellation()
        lastYaw = nil
        for (id, flower) in additions {
            flowers[id]?.entity.removeFromParent()
            flowers[id] = flower
            root.addChild(flower.entity)
        }
    }

    func update(_ model: StudioModel, height: Float) {
        camera.position = [0, 3.55, height / (2 * tan(3 * Float.pi / 180))]
        camera.orientation = simd_quatf(angle: -atan(Float(4.25) / 20), axis: [1, 0, 0])
        camera.position = [0, 3.55, 0] + camera.orientation.act([model.pan.x, model.pan.y, camera.position.z])
        root.orientation = simd_quatf(angle: model.yaw, axis: [0, 1, 0])
        var dirty = lastYaw != model.yaw
        var parts = vesselMeshes
        let bends = model.bends
        for stem in model.stems {
            guard let flower = flowers[stem.id] else { continue }
            let part = flower.petals
            let planes = model.contacts[stem.id] ?? []
            let curls = model.curls[stem.id] ?? []
            let bow = bends[stem.id] ?? .zero
            if part.position != stem.position || part.planes != planes || part.bow != bow || part.curls != curls {
                flower.entity.position = stem.position
                part.position = stem.position
                part.planes = planes
                part.curls = curls
                part.bow = bow
                part.delta = stem.position - flower.origin
                dirty = true
            }
            if (lastSelected != model.selected || lastYaw == nil),
               (lastSelected == stem.id || model.selected == stem.id),
               let color = try? material(selected: model.selected == stem.id) {
                flower.entity.model?.materials = [color]
            }
            parts.append(part)
        }
        lastSelected = model.selected
        guard dirty else { return }
        lastYaw = model.yaw
        if renderer?.render(parts, yaw: model.yaw, table: table) == nil {
            for part in parts { part.updateCPU() }
        }
    }
}
