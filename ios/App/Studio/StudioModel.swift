import BloomCore
import Foundation
import Observation
import UIKit

@MainActor @Observable
final class StudioModel {
    let gallery: Gallery
    private let solver = PlacementSolver(garden: BouquetScene.library)
    private var request = 0
    private var undoStack: [Bouquet] = []
    private var redoStack: [Bouquet] = []
    private var acceptedPose: Placement?
    private var pose: Placement?
    var curls: [UUID: [SIMD4<Float>]] { pose?.curls ?? [:] }
    private var recovery: [UUID: SIMD3<Float>] = [:]
    @ObservationIgnored private var settling: Task<Void, Never>?
    var bends: [UUID: SIMD3<Float>] {
        let target = pose?.bends ?? [:]
        return recovery.isEmpty ? target : target.merging(recovery,uniquingKeysWith: +)
    }

    private func settle(from start: [UUID: SIMD3<Float>], moving id: UUID, impulse: SIMD3<Float>) {
        let target = pose?.bends ?? [:]
        var displacement: [UUID: SIMD3<Float>] = [:]
        for key in Set(start.keys).union(target.keys) {
            let d = (start[key] ?? .zero) - (target[key] ?? .zero)
            if d != .zero { displacement[key] = d }
        }
        let length = sqrt(impulse.x*impulse.x + impulse.y*impulse.y + impulse.z*impulse.z)
        if length > 0.01 { displacement[id,default: .zero] -= impulse * min(0.1,0.12/length) }
        guard !displacement.isEmpty else { return }
        settling = Task { [weak self] in
            let clock = ContinuousClock()
            let startTime = clock.now
            while !Task.isCancelled {
                let t = Float((clock.now - startTime) / .seconds(1))
                if t >= 0.36 { self?.recovery = [:]; return }
                let response = exp(-12*t)*cos(19*t)
                self?.recovery = displacement.mapValues { $0 * response }
                try? await Task.sleep(for: .milliseconds(16))
            }
        }
    }

    private func stopMotion() {
        settling?.cancel()
        recovery = [:]
    }
    private(set) var recipe: Bouquet
    private(set) var preview: [Stem]?
    var contacts: [UUID: [SIMD4<Float>]] { pose?.contacts ?? [:] }
    private(set) var saving = false
    var selected: UUID?
    var message: String?
    var yaw: Float = 0
    var zoom: Float = 1 {
        didSet {
            if zoom == 1 { pan = .zero; panning = false }
            else { setPan(pan) }
        }
    }
    var panning = false
    var pan = SIMD2<Float>.zero
    func setPan(_ proposed: SIMD2<Float>) {
        let extent = SIMD2<Float>(3.16,4.2) * (1 - 1/zoom)
        pan = pointwiseMax(-extent,pointwiseMin(proposed,extent))
    }

    var stems: [Stem] { preview ?? recipe.stems }
    var canUndo: Bool { !undoStack.isEmpty }
    var canRedo: Bool { !redoStack.isEmpty }

    init(gallery: Gallery) throws {
        self.gallery = gallery
        recipe = try gallery.latest()
    }

    func open(_ bouquet: Bouquet) async {
        request += 1
        stopMotion()
        recipe = bouquet
        preview = nil
        pose = nil
        acceptedPose = nil
        selected = nil
        yaw = 0
        zoom = 1
        undoStack = []
        redoStack = []
        let solution = await solver.solve(bouquet.stems, revision: request)
        guard solution.revision == request else { return }
        pose = solution
        acceptedPose = pose
    }

    func create() async {
        let bouquet = Bouquet(title: "New bouquet", stems: [])
        do {
            try gallery.save(bouquet)
            await open(bouquet)
        } catch { message = "Couldn’t save the new bouquet on this device." }
    }

    func add(_ species: Species) async {
        guard recipe.stems.count < PlacementSolver.limit else {
            message = "This vase holds up to 60 stems."
            return
        }
        let current = request
        let stem = await solver.suggest(species, seed: .random(in: 1...65535), among: recipe.stems)
        guard current == request else { return }
        guard let stem else {
            message = "Move a flower to make space."
            return
        }
        await commit(recipe.stems + [stem])
        if recipe.stems.last?.id == stem.id { selected = stem.id }
    }

    func drag(id: UUID, translation: SIMD3<Float>, finished: Bool) async {
        guard !saving, let index = recipe.stems.firstIndex(where: { $0.id == id }) else { return }
        stopMotion()
        selected = id
        var candidate = recipe.stems
        candidate[index].position += translation
        if finished {
            let before = bends
            let previous = recipe.id
            await commit(candidate)
            if previous == recipe.id, preview == nil, !UIAccessibility.isReduceMotionEnabled {
                settle(from: before, moving: id, impulse: translation)
            }
            return
        }
        request += 1
        let solution = await solver.solve(candidate, revision: request)
        guard solution.revision == request else { return }
        preview = candidate
        pose = solution
    }

    enum Edit { case change, undo, redo }

    func undo() async {
        if let previous = undoStack.last { await commit(previous.stems, design: previous, action: .undo) }
    }

    func redo() async {
        if let next = redoStack.last { await commit(next.stems, design: next, action: .redo) }
    }

    func adjust(scale: Float = 0, twist: Float = 0, depth: Float = 0) async {
        var stems = recipe.stems
        guard let i = stems.firstIndex(where: { $0.id == selected }) else { return }
        stems[i].scale = min(1.55, max(0.55, stems[i].scale + scale))
        stems[i].turn += twist
        stems[i].position += SIMD3(-sin(yaw),0,cos(yaw)) * depth
        await commit(stems)
    }

    func removeSelected() async {
        await commit(recipe.stems.filter { $0.id != selected })
    }

    func choose(_ vase: Bouquet.Vase) async {
        var design = recipe
        design.vase = vase
        await commit(design.stems, design: design)
    }

    func toggle(_ ribbon: Bouquet.Ribbon) async {
        var design = recipe
        design.ribbon = recipe.ribbon == ribbon ? nil : ribbon
        await commit(design.stems, design: design)
    }

    func clear() async {
        await commit([])
    }

    func surprise() async {
        var design = recipe
        design.vase = Bouquet.Vase.allCases.randomElement() ?? .flute
        design.ribbon = Bouquet.Ribbon.allCases.randomElement()
        let count = Int.random(in: 15...30)
        let keep = Set(Starter.stems.map(\.seed).shuffled().prefix(count))
        await commit(Starter.stems.filter { keep.contains($0.seed) }, design: design)
    }

    private func commit(_ candidate: [Stem], design: Bouquet? = nil, action: Edit = .change) async {
        guard !saving else { return }
        stopMotion()
        saving = true
        defer { saving = false }
        request += 1
        let solution = await solver.solve(candidate, revision: request)
        guard solution.revision == request else { return }
        preview = nil
        pose = acceptedPose
        guard solution.accepted else {
            message = "That flower won’t fit there."
            return
        }
        let style = design ?? recipe
        guard candidate != recipe.stems || style.vase != recipe.vase || style.ribbon != recipe.ribbon else { return }
        var next = recipe.replacingStems(with: candidate)
        next.vase = style.vase
        next.ribbon = style.ribbon
        do {
            try gallery.save(next)
        } catch {
            message = "Couldn’t save this edit. Your previous arrangement is intact."
            return
        }
        switch action {
        case .change:
            undoStack.append(recipe)
            redoStack.removeAll()
        case .undo:
            undoStack.removeLast()
            redoStack.append(recipe)
        case .redo:
            redoStack.removeLast()
            undoStack.append(recipe)
        }
        recipe = next
        acceptedPose = solution
        pose = solution
        if !candidate.contains(where: { $0.id == selected }) { selected = nil }
    }
}
