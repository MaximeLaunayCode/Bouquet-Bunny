import Foundation

func dot3(_ a: SIMD3<Float>, _ b: SIMD3<Float>) -> Float {
    let v = a * b
    return v.x + v.y + v.z
}

// Match garden.js's seeded generator. Never use Swift's randomized hash values.
struct Growth {
    let turn, scale, tilt, phase, warmth, arc: Float

    init(seed: UInt32) {
        var state = seed
        func sample() -> Float {
            state = state &* 1664525 &+ 1013904223
            return Float(state >> 8) / 8_388_608 - 1
        }
        phase = sample() * .pi
        turn = sample() * 0.48
        tilt = sample() * 0.24
        scale = 1 + sample() * 0.09
        warmth = sample() * 0.06
        arc = sample() * 0.18
    }
}

extension Surface {
    // Deform the actual full-detail template once. Use continuous fields so
    // coincident vertices on separate patches do not split at the seams.
    public func grown(for stem: Stem) -> Surface {
        guard stem.growthVersion == 1 || stem.growthVersion == 2 else { return self }
        let growth = Growth(seed: stem.seed)
        let rigid = [.monarch, .heart, .star, .pearl].contains(stem.species)
        let clustered = vertices.contains { $0.direction.w == 2 }
        let branch = stem.growthVersion == 2 && (Catalog.greenery.contains(stem.species) || stem.species == .pearl)
        let turn = stem.turn
        let tilt = rigid ? 0 : growth.tilt
        let c = cos(turn), s = sin(turn), a = cos(tilt), b = sin(tilt)
        func rotated(_ p: SIMD3<Float>) -> SIMD3<Float> {
            let x = c * p.x - s * p.y
            let y = s * p.x + c * p.y
            return [x, a * y - b * p.z, b * y + a * p.z]
        }
        let tint = SIMD3<Float>(1 + growth.warmth, 1 + growth.warmth * 0.4, 1 - growth.warmth)
        let grown = vertices.map { v -> Vertex in
            let t = v.point.w
            if t == 0 { return v }
            var p = v.position
            var n = v.normal
            let mask = v.direction.w
            if branch || (clustered && !rigid) {
                // Branches and their multi-flower heads share a single twist
                // about the stalk, keeping the attachment points together.
                if stem.growthVersion == 2 {
                    p.x *= stem.scale
                    p.z *= stem.scale
                    n.y *= stem.scale
                    n /= max(0.00001,sqrt(dot3(n,n)))
                }
                let angle = turn * t
                let u = cos(angle), v = sin(angle)
                p = [u * p.x + v * p.z, p.y, u * p.z - v * p.x]
                n = [u * n.x + v * n.z, n.y, u * n.z - v * n.x]
            } else if mask > 0 {
                p = rotated(p) * stem.scale
                n = rotated(n)
                if !rigid && mask == 1 {
                    let r = sqrt(p.x * p.x + p.y * p.y)
                    let wave = sin(5 * atan2(p.y, p.x) + growth.phase)
                    p *= 1 + wave * 0.055 * r
                    p.z += (wave * 0.06 + growth.arc * 0.5) * r * r
                }
            } else if mask < 0 {
                p.z += mask * mask * growth.arc
            }
            if !rigid { p.x += growth.arc * (4 * t * (1 - t)) }
            let pigment = SIMD3(v.color.x, v.color.y, v.color.z)
            let color = rigid ? pigment : pigment * tint
            return Vertex(SIMD4(p, t), SIMD4(n, mask), SIMD4(color, v.color.w))
        }
        return Surface(vertices: grown, indices: indices)
    }
}

extension Surface {
    // Editing an archived stem changes its transform relative to the saved
    // reference, without applying the new generator to old bouquets.
    func adjusted(_ stem: Stem) -> Surface {
        let reference = stem.template.flatMap { (1...37).contains($0) ? PlacementSolver.starter[$0-1] : nil }
        let ratio = stem.scale / (reference?.scale ?? 1)
        let angle = stem.turn - (reference?.turn ?? 0)
        guard ratio != 1 || angle != 0 else { return self }
        let c = cos(angle), s = sin(angle)
        func rotate(_ p: SIMD3<Float>) -> SIMD3<Float> {
            [p.x*c-p.y*s,p.y*c+p.x*s,p.z]
        }
        let origin = reference?.position ?? SIMD3<Float>(0,5,0)
        let hasHead = vertices.contains { $0.direction.w == 1 }
        var anchor = SIMD3<Float>.zero
        var attachment: Float?
        let transformed = vertices.map { v -> Vertex in
            let t = v.point.w
            guard t > 0 else { return v }
            if !hasHead {
                let pivot = (1-t) * SIMD3<Float>(-origin.x,2.56-origin.y,-origin.z)
                let offset = v.position - pivot
                let u = cos(angle*t), w = sin(angle*t)
                let p = pivot + SIMD3(u*offset.x+w*offset.z,offset.y/ratio,u*offset.z-w*offset.x)*ratio
                let n = SIMD3(u*v.normal.x+w*v.normal.z,v.normal.y*ratio,u*v.normal.z-w*v.normal.x)
                return Vertex(SIMD4(p,t),SIMD4(n/max(0.00001,sqrt(dot3(n,n))),v.direction.w),v.color)
            }
            if v.direction.w == 0 {
                anchor = v.position
                attachment = t
                return v
            }
            let pivot = v.direction.w < 0 && attachment == t ? anchor : .zero
            let p = pivot + rotate(v.position-pivot)*ratio
            return Vertex(SIMD4(p,t),SIMD4(rotate(v.normal),v.direction.w),v.color)
        }
        return Surface(vertices: transformed,indices:indices)
    }
}
