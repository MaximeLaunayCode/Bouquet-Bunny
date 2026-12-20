import Foundation
import Testing
@testable import BloomCore

@Test func roundTripAndRevisionHistory() throws {
    let original = Bouquet.starter()
    #expect(original.stems.count == 37)
    let edited = original.replacingStems(with: Array(original.stems.dropLast()))
    let data = try JSONEncoder().encode(edited)
    #expect(try Bouquet.read(data) == edited)
    #expect(edited.id == original.id)
    #expect(edited.parents == [original.revision])
    #expect(edited.revision != original.revision)
    #expect(PlacementSolver.isValid(original.stems))
    for key in ["schemaVersion", "generatorVersion"] {
        var object = try #require(JSONSerialization.jsonObject(with: data) as? [String: Any])
        object[key] = 3
        let future = try JSONSerialization.data(withJSONObject: object)
        #expect(throws: Bouquet.ReadError.unsupportedVersion) { try Bouquet.read(future) }
    }
}

@Test func validatesLimitAndRejectsImpossibleEdits() {
    var stems = (0..<60).map { i in
        let point = SIMD3<Float>(Float(i % 6) - 2.5, 3.6 + Float(i / 6 % 5) * 0.7, Float(i / 30))
        return Stem(.daisy, at: point, seed: UInt32(i), scale: 0.6)
    }
    #expect(PlacementSolver.isValid(stems))
    stems.append(Stem(.daisy, at: [0, 5, -1], seed: 60))
    #expect(!PlacementSolver.isValid(stems))
    #expect(!PlacementSolver.isValid([stems[0], stems[0]]))
    stems[0].position = stems[1].position
    #expect(!PlacementSolver.isValid(Array(stems.prefix(2))))
    stems[0].scale = .nan
    #expect(!PlacementSolver.isValid([stems[0]]))
}

@Test func contactAndFullRecovery() async throws {
    let solver = PlacementSolver()
    let a = Stem(.peony, at: [0, 4.4, 1], seed: 90)
    let b = Stem(.peony, at: [1, 4.4, 1], seed: 91)
    let contact = await solver.solve([a, b], revision: 10)
    #expect(contact.accepted && contact.revision == 10)
    let surface = Surface.petals(for: a)
    let compressed = surface.flexed(against: try #require(contact.contacts[a.id]))
    #expect(compressed != surface.vertices)
    #expect(compressed.allSatisfy { $0.position.x <= 0.50001 })
    let recovery = await solver.solve([a], revision: 11)
    #expect(surface.flexed(against: recovery.contacts[a.id] ?? []) == surface.vertices)
}

@Test(arguments: Species.tray)
func reproduciblePetals(_ species: Species) throws {
    let stem = Stem(species, at: [0, 4.7, 0], seed: 9)
    let surface = Surface.petals(for: stem)
    let reopened = try JSONDecoder().decode(Stem.self, from: JSONEncoder().encode(stem))
    #expect(surface == Surface.petals(for: reopened))
    #expect(MemoryLayout<Vertex>.stride == 48)
    #expect(surface.indices.allSatisfy { Int($0) < surface.vertices.count })
    #expect(surface.vertices.allSatisfy { $0.normal.x.isFinite && $0.position.y.isFinite })
}

@Test func findsRoomInCrowdedVase() async throws {
    let solver = PlacementSolver()
    var stems = Bouquet.starter().stems
    while stems.count < PlacementSolver.limit {
        let next = await solver.suggest(.daisy, seed: UInt32(stems.count), among: stems)
        stems.append(try #require(next))
    }
    #expect(PlacementSolver.isValid(stems))
    #expect(await solver.suggest(.daisy, seed: 70, among: stems) == nil)
}

@Test func seededGrowthSurvivesReopening() async throws {
    let solver = PlacementSolver()
    let a = try #require(await solver.suggest(.daisy, seed: 420, among: []))
    let b = try #require(await solver.suggest(.daisy, seed: 2026, among: []))
    let base = Surface.petals(for: Stem(.daisy, at: [0,5,0], seed: 87))
    let recipe = Bouquet(title: "Twins", stems: [a])
    let copy = try Bouquet.read(JSONEncoder().encode(recipe))
    #expect(base.grown(for: a) == base.grown(for: copy.stems[0]))
    #expect(base.grown(for: a).vertices != base.grown(for: b).vertices)
    #expect(base.grown(for: Starter.stems[1]) == base)
}

@Test func stalkAndLeafPressureRecovers() async {
    let solver = PlacementSolver()
    let tall = Stem(.daisy, at: [0,6,0], seed: 42)
    let low = Stem(.peony, at: [0.3,4,0], seed: 9)
    let pressed = await solver.solve([tall,low], revision: 1)
    #expect(pressed.accepted)
    #expect((pressed.bends[tall.id]?.x ?? 0) < 0)
    let away = await solver.solve([tall], revision: 2)
    #expect(away.bends.isEmpty)
    let anchor = Vertex([0,-2,0,0], [1,0,0,0], .one)
    let stalk = Vertex([0,-1,0,0.5], [1,0,0,0], .one)
    let leaf = Vertex([1,-1,0,0.5], [0,1,0,-1], .one)
    let surface = Surface(vertices: [anchor,stalk,leaf], indices: [0,1,2])
    let bent = surface.flexed(against: [], delta: [1,0,0], bow: [0,0,0.25])
    #expect(bent[0].position == [-1,-2,0])
    #expect(bent[1].position.z == 0.25)
    #expect(bent[2].position.z == 0.5)
    #expect(surface.flexed(against: []) == surface.vertices)
}

@Test func validationAgreesWithRelease() async {
    let solver = PlacementSolver()
    var stems = Starter.stems
    for i in 0..<80 {
        stems[0].position.x = -3.4 + Float(i)*0.09
        let result = await solver.solve(stems,revision:i)
        #expect(PlacementSolver.isValid(stems) == result.accepted)
    }
}

@Test func localLeafCurlLeavesOtherAttachmentsIntact() {
    let leaf = Vertex([1,-1,0,0.5], [0,1,0,-1], .one)
    let other = Vertex([1,-1,0,0.7], [0,1,0,-1], .one)
    let root = Vertex([0,-1,0,0.5], [0,1,0,0], .one)
    let surface = Surface(vertices:[leaf,other,root],indices:[0,1,2])
    let posed = surface.flexed(against:[],curls:[[0,0,0.2,0.5]])
    #expect(posed[0].position.z == 0.2)
    #expect(posed[1] == other)
    #expect(posed[2] == root)
    #expect(surface.flexed(against:[]) == surface.vertices)
}
