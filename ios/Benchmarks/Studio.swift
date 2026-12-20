import Foundation

@main enum StudioBenchmark {
    static func main() async throws {
        let clock = ContinuousClock()
        let solver = PlacementSolver(garden: try Garden(data: Data(contentsOf: URL(fileURLWithPath: "App/Resources/Botany.bin"))))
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
