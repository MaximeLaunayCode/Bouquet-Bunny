import Foundation

// Three 16-byte slots, shared with Petals.metal. Positions are local to the bloom.
public struct Vertex: Equatable, Sendable {
    let point: SIMD4<Float>
    let direction: SIMD4<Float>
    let color: SIMD4<Float>
    public var position: SIMD3<Float> { SIMD3(point.x, point.y, point.z) }
    public var normal: SIMD3<Float> { SIMD3(direction.x, direction.y, direction.z) }

    init(position: SIMD3<Float>, normal: SIMD3<Float>) {
        point = SIMD4(position, 1)
        direction = SIMD4(normal, 1)
        color = [1, 1, 1, 0]
    }

    init(_ point: SIMD4<Float>, _ direction: SIMD4<Float>, _ color: SIMD4<Float>) {
        self.point = point
        self.direction = direction
        self.color = color
    }
}

public struct Surface: Equatable, Sendable {
    public private(set) var vertices: [Vertex] = []
    public private(set) var indices: [UInt32] = []

    private init() {}
    init(vertices: [Vertex], indices: [UInt32]) {
        self.vertices = vertices
        self.indices = indices
    }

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
        default: (count, width) = (10, 0.47)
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

    // CPU fallback, also used to check the Metal equations without a GPU.
    public func flexed(against planes: [SIMD4<Float>], delta: SIMD3<Float> = .zero,
                       bow: SIMD3<Float> = .zero, curls: [SIMD4<Float>] = []) -> [Vertex] {
        vertices.map { vertex in
            let t = vertex.point.w
            let mask = vertex.direction.w
            var p = vertex.position
            var n = vertex.normal
            if mask == 1 {
                for plane in planes {
                    let axis = SIMD3(plane.x, plane.y, plane.z)
                    let d = dot3(p, axis)
                    let width = max(0.01, plane.w * 0.18)
                    if d > plane.w - width {
                        // Smoothly round the edge into the separating plane.
                        let u = min(1, (d - plane.w + width) / (2 * width))
                        p -= axis * (max(0, d - plane.w - width) + width * u * u)
                        n += axis * (u * 0.6)
                    }
                }
            }
            let curl = max(0, -mask)
            p += delta * (t - 1) + bow * (4 * t * (1 - t) + curl * curl)
            if mask < 0 {
                n -= bow * (curl * 1.5)
                for f in curls where f.w == t {
                    let push = SIMD3(f.x,f.y,f.z)
                    p += push * (curl*curl)
                    n -= push * (curl*1.5)
                }
            }
            if mask == 0 { n.y -= dot3(n, delta + bow * (4 - 8 * t)) * 0.4 }
            if n != vertex.normal { n /= max(0.00001, sqrt(dot3(n, n))) }
            return Vertex(SIMD4(p, t), SIMD4(n, mask), vertex.color)
        }
    }
}

// A template stores positions relative to its head. The fourth components
// carry bending weights and a mask for the petal contact compute pass.
public struct Garden: Sendable {
    public struct Template: Sendable {
        public let origin: SIMD3<Float>
        let patches: [SIMD2<Int>]
        let bytes: Data
        let range: Range<Int>

        // Only materialize selected plants and vessels. The mapped archive holds
        // full-precision samples, including the original sculpted starter poses.
        public var surface: Surface {
            let count = range.count / 48
            let vertices = [Vertex](unsafeUninitializedCapacity: count) { buffer, initialized in
                bytes.withUnsafeBytes { raw in
                    UnsafeMutableRawBufferPointer(buffer).copyMemory(from: UnsafeRawBufferPointer(rebasing: raw[range]))
                }
                initialized = count
            }
            var indices: [UInt32] = []
            indices.reserveCapacity(patches.reduce(0) { $0 + 6 * $1.x * $1.y })
            var first = 0
            for patch in patches {
                let step = patch.x + 1
                for row in 0..<patch.y {
                    for col in 0..<patch.x {
                        let a = UInt32(first + row * step + col)
                        let b = a + UInt32(step)
                        indices.append(a)
                        indices.append(a + 1)
                        indices.append(b + 1)
                        indices.append(a)
                        indices.append(b + 1)
                        indices.append(b)
                    }
                }
                first += step * (patch.y + 1)
            }
            return Surface(vertices: vertices, indices: indices)
        }
    }

    public let models: [Template]
    public init(data: Data) throws {
        let starter = Starter.stems
        models = try data.withUnsafeBytes { bytes in
            var offset = 0
            func read<T>(_ type: T.Type) throws -> T {
                guard offset + MemoryLayout<T>.stride <= bytes.count else { throw CocoaError(.fileReadCorruptFile) }
                defer { offset += MemoryLayout<T>.stride }
                return bytes.loadUnaligned(fromByteOffset: offset, as: T.self)
            }
            var result: [Template] = []
            for id in 0..<Catalog.count {
                let count = Int(try read(UInt32.self))
                let length = Int(try read(UInt32.self))
                guard count > 0, length > 0, length <= count / 4,
                      offset + length * 4 + count * 48 <= bytes.count else { throw CocoaError(.fileReadCorruptFile) }
                var patches: [SIMD2<Int>] = []
                var total = 0
                for _ in 0..<length {
                    let w = Int(try read(UInt16.self)), h = Int(try read(UInt16.self))
                    total += (w + 1) * (h + 1)
                    guard w > 0, h > 0, total <= count else { throw CocoaError(.fileReadCorruptFile) }
                    patches.append([w,h])
                }
                guard total == count else { throw CocoaError(.fileReadCorruptFile) }
                let origin: SIMD3<Float> = (1...starter.count).contains(id) ? starter[id - 1].position
                    : (39..<(39 + Species.tray.count)).contains(id) ? [0, 5, 0] : .zero
                result.append(Template(origin: origin, patches: patches, bytes: data, range: offset..<(offset + count * 48)))
                offset += count * 48
            }
            guard offset == bytes.count else { throw CocoaError(.fileReadCorruptFile) }
            return result
        }
    }
}

extension Surface {
    // A receiver only. The table stays fixed in world space as the vase rotates.
    public static func tabletop() -> Self {
        var table = Self()
        table.patch(columns: 192, rows: 112) { u,v in
            [12*u-6,-0.01,4-12*v]
        }
        table.vertices = table.vertices.map { Vertex($0.point,$0.direction,[0,0,0,0]) }
        return table
    }
}
