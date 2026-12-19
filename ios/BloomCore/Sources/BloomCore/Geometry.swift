import Foundation

// Two 16-byte slots, shared with Petals.metal. Positions are local to the bloom.
public struct Vertex: Equatable, Sendable {
    public var position: SIMD3<Float>
    public var normal: SIMD3<Float>
}

public struct Surface: Equatable, Sendable {
    public private(set) var vertices: [Vertex] = []
    public private(set) var indices: [UInt32] = []

    mutating func patch(columns: Int, rows: Int, point: (Float, Float) -> SIMD3<Float>) {
        let start = UInt32(vertices.count)
        let stride = UInt32(columns + 1)
        for row in 0...rows {
            let v = Float(row) / Float(rows)
            for column in 0...columns {
                let u = Float(column) / Float(columns)
                let du = point(min(1, u + 0.001), v) - point(max(0, u - 0.001), v)
                let dv = point(u, min(1, v + 0.001)) - point(u, max(0, v - 0.001))
                let n = SIMD3(du.y * dv.z - du.z * dv.y, du.z * dv.x - du.x * dv.z, du.x * dv.y - du.y * dv.x)
                let length = sqrt(n.x * n.x + n.y * n.y + n.z * n.z)
                vertices.append(Vertex(position: point(u, v), normal: length > 0 ? n / length : [0, 0, 1]))
                if row > 0 && column > 0 {
                    let i = start + UInt32(row) * stride + UInt32(column)
                    indices += [i - stride - 1, i - stride, i, i - stride - 1, i, i - 1]
                }
            }
        }
    }

    public static func petals(for stem: Stem) -> Self {
        var surface = Self()
        let count: Int
        let width: Float
        switch stem.species {
        case .daisy: (count, width) = (18, 0.19)
        case .cosmos: (count, width) = (8, 0.44)
        case .peony: (count, width) = (10, 0.47)
        }
        let layers = stem.species == .peony ? 4 : 1
        for layer in 0..<layers {
            let depth = Float(layer)
            for i in 0..<count {
                let angle = Float(i) * 2 * .pi / Float(count) + stem.turn + depth * 2.399
                let variation = sin(Float(stem.seed % 1024) + Float(i) * 47) * 0.035
                surface.patch(columns: 8, rows: 10) { u, v in
                    let across = u * 2 - 1
                    let span = width * (0.07 + sin(.pi * v * 0.94)) * across
                    let r = (0.09 + v * (0.86 + variation - depth * 0.19)) * (1 - 0.1 * across * across)
                    let cup: Float = stem.species == .peony ? 0.32 : 0.12
                    let z = depth * 0.09 + cup * v * v + 0.09 * across * across * v + variation * v
                    let x = cos(angle) * r + sin(angle) * span
                    let y = sin(angle) * r - cos(angle) * span
                    return SIMD3(x, y, z) * stem.radius
                }
            }
        }
        return surface
    }

    public static func flute() -> Self {
        var surface = Self()
        let profile: [(Float, Float)] = [
            (0.75, 0), (0.94, 0.22), (1.04, 0.52), (1.07, 0.86), (1.04, 1.21),
            (0.94, 1.56), (0.74, 1.86), (0.62, 2.13), (0.635, 2.4),
            (0.66, 2.455), (0.607, 2.49), (0.55, 2.455), (0.50, 1.65), (0, 1.58)
        ]
        surface.patch(columns: 156, rows: profile.count - 1) { u, v in
            let t = v * Float(profile.count - 1)
            let i = min(Int(t), profile.count - 2)
            let mix = t - Float(i)
            let (r, h) = profile[i]
            let y = h + mix * (profile[i + 1].1 - h)
            let angle = 2 * Float.pi * u
            let ridge = 0.032 * cos(26 * angle) * max(0, min(1, (2 - y) * 4))
            let radius = r + mix * (profile[i + 1].0 - r) + (i < 8 ? ridge : 0)
            return [sin(angle) * radius, y, cos(angle) * radius]
        }
        return surface
    }

    // CPU fallback and reference for the Metal kernel. Always start at rest.
    public func flexed(against planes: [SIMD4<Float>]) -> [Vertex] {
        vertices.map { vertex in
            let p = vertex.position
            var factor: Float = 1
            for plane in planes {
                let d = p.x * plane.x + p.y * plane.y + p.z * plane.z
                if d > plane.w { factor = min(factor, plane.w / d) }
            }
            return Vertex(position: p * factor, normal: vertex.normal)
        }
    }
}
