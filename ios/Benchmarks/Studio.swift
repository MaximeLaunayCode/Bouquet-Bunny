import Foundation

@main enum StudioBenchmark {
    static func main() async throws {
        let clock = ContinuousClock()
        #if BASELINE
        let solver = PlacementSolver()
        #else
        let solver = PlacementSolver(garden: try Garden(data: Data(contentsOf: URL(fileURLWithPath: "App/Resources/Botany.bin"))))
        #endif
        if let archive = CommandLine.arguments.dropFirst().first {
            let data = try Data(contentsOf:URL(fileURLWithPath:archive), options:.mappedIfSafe)
            for _ in 0..<7 {
                let start = clock.now
                let garden = try Garden(data:data)
                var count = 0
                for template in garden.models[0...38] {
                    let mesh = template.surface
                    count += mesh.vertices.count + Int(mesh.indices.last!)
                }
                print("starter", clock.now - start, count)
            }
        }
        var stems = Starter.stems
        while stems.count < 59 {
            guard let next = await solver.suggest(.daisy, seed: UInt32(stems.count), among: stems) else { fatalError() }
            stems.append(next)
        }
        let base = stems[58].position
        var checksum: Float = 0
        for trial in 0..<6 {
            let suggest = clock.now
            for i in 0..<40 {
                guard let next = await solver.suggest(.daisy, seed: UInt32(400+i), among: stems) else { fatalError() }
                checksum += next.position.x + next.position.y + next.position.z
            }
            let drag = clock.now
            for i in 0..<400 {
                stems[58].position.x = base.x + sin(Float(i) * 0.05) * 0.5
                let pose = await solver.solve(stems, revision: i)
                checksum += Float(pose.contacts.count) + (pose.accepted ? 1 : 0)
            }
            let end = clock.now
            stems[58].position = base
            print(trial, "40 suggestions", drag - suggest, "400 poses", end - drag, checksum)
        }
    }
}
