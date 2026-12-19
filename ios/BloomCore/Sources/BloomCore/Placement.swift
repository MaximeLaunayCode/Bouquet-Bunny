import Foundation

public struct Placement: Sendable {
    public let revision: Int
    public let accepted: Bool
    public let bends: [UUID: SIMD3<Float>]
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
        let growth = Growth(seed: seed)
        var flower = Stem(species, at: [0, 5, 0], seed: seed, scale: growth.scale, turn: growth.turn,
                          template: Species.tray.firstIndex(of: species).map { 39 + $0 }, growthVersion: 1)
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
        let rejected = Placement(revision: revision, accepted: false, bends: [:], contacts: [:])
        guard stems.count <= limit, Set(stems.map(\.id)).count == stems.count else { return rejected }
        let starter = Starter.stems
        func isOriginal(_ stem: Stem) -> Bool {
            guard let id = stem.template, (1...starter.count).contains(id) else { return false }
            let original = starter[id - 1]
            return stem.position == original.position && stem.species == original.species
                && stem.scale == original.scale && stem.turn == original.turn && stem.seed == original.seed
        }
        let originals = Set(stems.filter(isOriginal).map(\.id))
        var bends: [UUID: SIMD3<Float>] = [:]
        var accepted = true
        var planes: [UUID: [SIMD4<Float>]] = [:]
        for (index, a) in stems.enumerated() {
            let p = a.position
            guard (0.6...1.4).contains(a.scale), a.turn.isFinite, a.color <= 0xffffff,
                  abs(p.x) <= 3.25, abs(p.z) <= 2, (3.3...6.6).contains(p.y),
                  p.y - a.radius > 2.5 else { accepted = false; continue }
            for b in stems.prefix(index) {
                // These pairs already went through spacing.js at asset compilation.
                if originals.contains(a.id), originals.contains(b.id), a.template != b.template { continue }
                let delta = b.position - p
                let squared = delta * delta
                let distance = sqrt(squared.x + squared.y + squared.z)
                let reach = a.radius + b.radius
                // Keep elastic feedback during invalid previews. Only the release
                // rejects the candidate and restores the last accepted pose.
                if distance < 0.55 * reach { accepted = false }
                guard distance > 0.0001 else { continue }
                if distance < reach + 0.28 {
                    let force = delta / distance * (0.32 * (reach + 0.28 - distance))
                    bends[a.id, default: .zero] -= force
                    bends[b.id, default: .zero] += force
                }
                // A lower bloom can also press against the shaft of a tall one.
                let tall = p.y > b.position.y ? a : b
                let low = p.y > b.position.y ? b : a
                let t = (low.position.y - 2.56) / (tall.position.y - 2.56)
                if t > 0 && t < 0.9 {
                    var away = tall.position * t - low.position
                    away.y = 0
                    let gap = sqrt(dot3(away, away))
                    if gap < low.radius + 0.1 {
                        let axis: SIMD3<Float> = gap > 0.001 ? away / gap : [0, 0, -1]
                        bends[tall.id, default: .zero] += axis * ((low.radius + 0.1 - gap) * 0.65)
                    }
                }
                if distance < reach {
                    let direction = delta / distance
                    let fraction = distance / reach
                    planes[a.id, default: []].append(SIMD4(direction, a.radius * fraction))
                    planes[b.id, default: []].append(SIMD4(-direction, b.radius * fraction))
                }
            }
        }
        let bounded = bends.mapValues { $0 / max(1, sqrt(dot3($0, $0)) / 0.35) }
        return Placement(revision: revision, accepted: accepted, bends: bounded, contacts: planes)
    }
}
