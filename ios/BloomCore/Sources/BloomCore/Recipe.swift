import Foundation

public enum Species: String, Codable, CaseIterable, Sendable {
    case daisy, cosmos, peony

    public var color: UInt32 {
        switch self {
        case .daisy: 0xfffefa
        case .cosmos: 0xff9cc4
        case .peony: 0xff657d
        }
    }

    var radius: Float {
        switch self {
        case .daisy: 0.55
        case .cosmos: 0.625
        case .peony: 0.78
        }
    }
}

public struct Stem: Identifiable, Codable, Equatable, Sendable {
    public let id: UUID
    public let species: Species
    public let color: UInt32
    public let seed: UInt32
    public var position: SIMD3<Float>
    public var scale: Float
    public var turn: Float
    public var radius: Float { species.radius * scale }

    public init(_ species: Species, at position: SIMD3<Float>, seed: UInt32, scale: Float = 1, turn: Float = 0) {
        id = UUID()
        self.species = species
        color = species.color
        self.seed = seed
        self.position = position
        self.scale = scale
        self.turn = turn
    }
}

public struct Bouquet: Identifiable, Codable, Equatable, Sendable {
    public enum Vase: String, Codable, Sendable { case flute }
    public enum Ribbon: String, Codable, Sendable { case pink }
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
        generatorVersion = 1
        vase = .flute
        ribbon = .pink
        self.stems = stems
    }

    public static func starter() -> Self {
        Self(title: "Morning light", stems: [
            Stem(.daisy, at: [-1.64, 5.26, 0.37], seed: 20, scale: 1.09, turn: 0.79),
            Stem(.cosmos, at: [1.63, 5.12, 0.31], seed: 21, turn: -0.89),
            Stem(.peony, at: [-0.46, 5.57, 0.41], seed: 19, scale: 1.08, turn: 0.72),
            Stem(.daisy, at: [0.83, 6.02, -0.35], seed: 9),
            Stem(.cosmos, at: [-1.05, 4.12, 1.12], seed: 8),
            Stem(.peony, at: [0.56, 4.32, 1.15], seed: 28)
        ])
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
        guard versions.schemaVersion == 1, versions.generatorVersion == 1 else {
            throw ReadError.unsupportedVersion
        }
        let recipe = try decoder.decode(Self.self, from: data)
        guard PlacementSolver.isValid(recipe.stems) else { throw ReadError.invalidPlacement }
        return recipe
    }
}
