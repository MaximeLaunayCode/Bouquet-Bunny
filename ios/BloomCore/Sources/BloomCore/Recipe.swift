import Foundation

public enum Species: String, Codable, CaseIterable, Sendable {
    case daisy, cosmos, peony, fern, tulip, eucalyptus, olive, ruscus, breath, lavender, ranunculus, blue

    case sunflower, rose, lily, aster, poppy, gerbera, zantedeschia
    case willow, berries, wheat, monarch, pearl, heart, star

    public static let tray = Catalog.tray

    public var color: UInt32 {
        switch self {
        case .daisy: 0xfffefa
        case .cosmos: 0xff9cc4
        case .peony: 0xff657d
        case .tulip: 0xed4c49
        case .lavender: 0x7744ad
        case .blue: 0x6152d6
        case .breath: 0xfffef6
        case .ranunculus: 0xf98b2a
        default: 0x72934a
        }
    }

    var radius: Float {
        switch self {
        case .daisy: 0.55
        case .cosmos: 0.625
        case .peony: 0.78
        case .sunflower, .lily: 0.78
        case .rose, .gerbera, .monarch: 0.67
        case .aster, .poppy, .heart, .star: 0.54
        case .zantedeschia: 0.84
        case .ranunculus: 0.535
        case .tulip: 0.61
        default: 0.18
        }
    }
}

public struct Stem: Identifiable, Codable, Equatable, Sendable {
    public let id: UUID
    public let species: Species
    public let color: UInt32
    public let seed: UInt32
    public let template: Int?
    // Absent in older recipes, whose tray meshes must stay unchanged.
    public let growthVersion: Int?
    public var position: SIMD3<Float>
    public var scale: Float
    public var turn: Float
    public var radius: Float { species.radius * scale }

    public init(_ species: Species, at position: SIMD3<Float>, seed: UInt32, scale: Float = 1, turn: Float = 0, template: Int? = nil, growthVersion: Int? = nil) {
        id = UUID()
        self.species = species
        color = species.color
        self.seed = seed
        self.growthVersion = growthVersion
        self.template = template
        self.position = position
        self.scale = scale
        self.turn = turn
    }
}

public struct Bouquet: Identifiable, Codable, Equatable, Sendable {
    public enum Vase: String, Codable, CaseIterable, Sendable { case flute, celadon, blush, clay, porcelain, sky, lilac }
    public enum Ribbon: String, Codable, CaseIterable, Sendable { case pink, cream, sage, wine }
    public enum ReadError: Error { case unsupportedVersion, invalidPlacement }

    public let id: UUID
    public var title: String
    public private(set) var revision: UUID
    public private(set) var parents: [UUID]
    public let schemaVersion: Int
    public let generatorVersion: Int
    public var vase: Vase
    public var ribbon: Ribbon?
    public var stems: [Stem]

    public init(title: String, stems: [Stem]) {
        id = UUID()
        self.title = title
        revision = UUID()
        parents = []
        schemaVersion = 1
        generatorVersion = 2
        vase = .flute
        ribbon = .pink
        self.stems = stems
    }

    public static func starter() -> Self {
        Self(title: "Morning light", stems: Starter.stems)
    }

    // Undo and redo create new descendants. A revision already in the gallery never changes.
    public func replacingStems(with newStems: [Stem]) -> Self {
        var next = self
        next.parents = [revision]
        next.revision = UUID()
        next.stems = newStems
        return next
    }

    public static func read(_ data: Data) throws -> Self {
        struct Versions: Decodable { let schemaVersion, generatorVersion: Int }
        let decoder = JSONDecoder()
        let versions = try decoder.decode(Versions.self, from: data)
        guard versions.schemaVersion == 1, (1...2).contains(versions.generatorVersion) else {
            throw ReadError.unsupportedVersion
        }
        let recipe = try decoder.decode(Self.self, from: data)
        guard recipe.stems.allSatisfy({ $0.growthVersion == nil || $0.growthVersion == 1 || $0.growthVersion == 2 }) else {
            throw ReadError.unsupportedVersion
        }
        guard PlacementSolver.isValid(recipe.stems) else { throw ReadError.invalidPlacement }
        return recipe
    }
}

extension Stem {
    // Translation only changes the pose, never the underlying mesh.
    public var geometry: Stem {
        var key = self
        key.position = .zero
        return key
    }
}
