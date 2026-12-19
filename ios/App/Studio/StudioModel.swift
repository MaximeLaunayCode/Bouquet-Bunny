import BloomCore
import Foundation
import Observation

@MainActor @Observable
final class StudioModel {
    let gallery: Gallery
    private let solver = PlacementSolver()
    private var request = 0
    private var undoStack: [[Stem]] = []
    private var redoStack: [[Stem]] = []
    private var acceptedContacts: [UUID: [SIMD4<Float>]] = [:]
    private(set) var recipe: Bouquet
    private(set) var preview: [Stem]?
    private(set) var contacts: [UUID: [SIMD4<Float>]] = [:]
    private(set) var saving = false
    var selected: UUID?
    var message: String?
    var yaw: Float = 0
    var zoom: Float = 1

    var stems: [Stem] { preview ?? recipe.stems }
    var canUndo: Bool { !undoStack.isEmpty }
    var canRedo: Bool { !redoStack.isEmpty }

    init(gallery: Gallery) throws {
        self.gallery = gallery
        recipe = try gallery.latest()
    }

    func open(_ bouquet: Bouquet) async {
        request += 1
        recipe = bouquet
        preview = nil
        contacts = [:]
        acceptedContacts = [:]
        selected = nil
        yaw = 0
        zoom = 1
        undoStack = []
        redoStack = []
        let solution = await solver.solve(bouquet.stems, revision: request)
        guard solution.revision == request else { return }
        contacts = solution.contacts
        acceptedContacts = contacts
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
        // Try the empty spaces nearest the centre first.
        for point: SIMD3<Float> in [[0, 5, 0], [0, 3.65, 0], [-2, 4, 0], [2, 4, 0],
                                    [0, 6.5, 0], [-1.4, 6.35, 0], [2, 6.2, 0], [0, 5, 1.8]] {
            let stem = Stem(species, at: point, seed: .random(in: 1...65535))
            let candidate = recipe.stems + [stem]
            if PlacementSolver.isValid(candidate) {
                await commit(candidate)
                if recipe.stems.last?.id == stem.id { selected = stem.id }
                return
            }
        }
        message = "Move a flower to make space."
    }

    func drag(id: UUID, translation: SIMD3<Float>, finished: Bool) async {
        guard !saving, let index = recipe.stems.firstIndex(where: { $0.id == id }) else { return }
        selected = id
        var candidate = recipe.stems
        candidate[index].position += translation
        if finished {
            await commit(candidate)
            return
        }
        request += 1
        preview = candidate
        let solution = await solver.solve(candidate, revision: request)
        guard solution.revision == request else { return }
        contacts = solution.contacts
    }

    enum Edit { case change, undo, redo }

    func undo() async {
        if let previous = undoStack.last { await commit(previous, action: .undo) }
    }

    func redo() async {
        if let next = redoStack.last { await commit(next, action: .redo) }
    }

    func removeSelected() async {
        await commit(recipe.stems.filter { $0.id != selected })
    }

    private func commit(_ candidate: [Stem], action: Edit = .change) async {
        guard !saving else { return }
        saving = true
        defer { saving = false }
        request += 1
        let solution = await solver.solve(candidate, revision: request)
        guard solution.revision == request else { return }
        preview = nil
        contacts = acceptedContacts
        guard solution.accepted else {
            message = "That flower won’t fit there."
            return
        }
        guard candidate != recipe.stems else { return }
        let next = recipe.replacingStems(with: candidate)
        do {
            try gallery.save(next)
        } catch {
            message = "Couldn’t save this edit. Your previous arrangement is intact."
            return
        }
        switch action {
        case .change:
            undoStack.append(recipe.stems)
            redoStack.removeAll()
        case .undo:
            undoStack.removeLast()
            redoStack.append(recipe.stems)
        case .redo:
            redoStack.removeLast()
            undoStack.append(recipe.stems)
        }
        recipe = next
        acceptedContacts = solution.contacts
        contacts = solution.contacts
        if !candidate.contains(where: { $0.id == selected }) { selected = nil }
    }
}
