import Foundation

public struct Placement: Sendable {
    public let revision: Int
    public let accepted: Bool
    // Each plane stores a unit direction toward a neighbour and the distance
    // to the shared boundary, relative to the centre of this flower.
    public let contacts: [UUID: [SIMD4<Float>]]
}

public actor PlacementSolver {
    public static let limit = 60
    public init() {}

    public func solve(_ stems: [Stem], revision: Int) -> Placement {
        Self.evaluate(stems, revision: revision)
    }

    // Search in the front plane first, then expand in depth for crowded vases.
    public func suggest(_ species: Species, seed: UInt32, among stems: [Stem]) -> Stem? {
        guard stems.count < Self.limit else { return nil }
        var flower = Stem(species, at: [0, 5, 0], seed: seed, template: Species.tray.firstIndex(of: species).map { 39 + $0 })
        for z: Float in [0, 1, -1, 2, -2] {
            for y: Float in [5, 4, 6, 3.5, 6.6] {
                for x: Float in [0, -1, 1, -2, 2, -3, 3] {
                    flower.position = [x, y, z]
                    if Self.isValid([flower] + stems) { return flower }
                }
            }
        }
        return nil
    }

    public static func isValid(_ stems: [Stem]) -> Bool {
        evaluate(stems, revision: 0).accepted
    }

    private static func evaluate(_ stems: [Stem], revision: Int) -> Placement {
        let rejected = Placement(revision: revision, accepted: false, contacts: [:])
        guard stems.count <= limit, Set(stems.map(\.id)).count == stems.count else { return rejected }
        let starter = Starter.stems
        func isOriginal(_ stem: Stem) -> Bool {
            guard let id = stem.template, (1...starter.count).contains(id) else { return false }
            let original = starter[id - 1]
            return stem.position == original.position && stem.species == original.species
                && stem.scale == original.scale && stem.turn == original.turn && stem.seed == original.seed
        }
        let originals = Set(stems.filter(isOriginal).map(\.id))
        var planes: [UUID: [SIMD4<Float>]] = [:]
        for (index, a) in stems.enumerated() {
            let p = a.position
            guard (0.6...1.4).contains(a.scale), a.turn.isFinite, a.color <= 0xffffff,
                  abs(p.x) <= 3.25, abs(p.z) <= 2, (3.3...6.6).contains(p.y),
                  p.y - a.radius > 2.5 else { return rejected }
            for b in stems.prefix(index) {
                // These pairs already went through spacing.js at asset compilation.
                if originals.contains(a.id), originals.contains(b.id), a.template != b.template { continue }
                let delta = b.position - p
                let squared = delta * delta
                let distance = sqrt(squared.x + squared.y + squared.z)
                let reach = a.radius + b.radius
                guard distance >= 0.55 * reach else { return rejected }
                if distance < reach {
                    let direction = delta / distance
                    let fraction = distance / reach
                    planes[a.id, default: []].append(SIMD4(direction, a.radius * fraction))
                    planes[b.id, default: []].append(SIMD4(-direction, b.radius * fraction))
                }
            }
        }
        return Placement(revision: revision, accepted: true, contacts: planes)
    }
}
