import BloomCore
import Metal
import RealityKit

@MainActor
final class PetalMesh {
    struct Buffers {
        let rest: any MTLBuffer
        let posed: any MTLBuffer
        let indices: any MTLBuffer

        init?(_ surface: Surface, device: any MTLDevice) {
            func buffer<T>(_ values: [T]) -> (any MTLBuffer)? {
                values.withUnsafeBytes { bytes in
                    device.makeBuffer(bytes: bytes.baseAddress!, length: bytes.count, options: .storageModeShared)
                }
            }
            guard let rest = buffer(surface.vertices), let indices = buffer(surface.indices),
                  let posed = device.makeBuffer(length: rest.length, options: .storageModePrivate) else { return nil }
            self.rest = rest
            self.posed = posed
            self.indices = indices
        }
    }

    let mesh: LowLevelMesh
    private let surface: Surface
    let buffers: Buffers?
    var position = SIMD3<Float>.zero
    var needsFlex = true
    var delta = SIMD3<Float>.zero { didSet { if delta != oldValue { needsFlex = true } } }
    var bow = SIMD3<Float>.zero { didSet { if bow != oldValue { needsFlex = true } } }
    var planes: [SIMD4<Float>] = [] { didSet { if planes != oldValue { needsFlex = true } } }
    var curls: [SIMD4<Float>] = [] { didSet { if curls != oldValue { needsFlex = true } } }

    init(surface: Surface, renderer: ShadowRenderer?) throws {
        self.surface = surface
        buffers = renderer.flatMap { Buffers(surface, device: $0.device) }
        let descriptor = LowLevelMesh.Descriptor(
            vertexCapacity: surface.vertices.count,
            vertexAttributes: [
                .init(semantic: .position, format: .float3, offset: 0),
                .init(semantic: .normal, format: .float3, offset: 16),
                .init(semantic: .color, format: .float4, offset: 32)
            ],
            vertexLayouts: [.init(bufferIndex: 0, bufferStride: MemoryLayout<Vertex>.stride)],
            indexCapacity: surface.indices.count,
            indexType: .uint32
        )
        mesh = try LowLevelMesh(descriptor: descriptor)
        mesh.withUnsafeMutableIndices { target in
            surface.indices.withUnsafeBytes { target.copyMemory(from: $0) }
        }
        mesh.withUnsafeMutableBytes(bufferIndex: 0) { target in
            surface.vertices.withUnsafeBytes { target.copyMemory(from: $0) }
        }
        mesh.parts.replaceAll([.init(indexCount: surface.indices.count,
                                     bounds: BoundingBox(min: [-9, -9, -9], max: [9, 9, 9]))])
    }

    func updateCPU() {
        let vertices = surface.flexed(against: planes, delta: delta, bow: bow, curls: curls)
        mesh.withUnsafeMutableBytes(bufferIndex: 0) { target in
            vertices.withUnsafeBytes { target.copyMemory(from: $0) }
        }
    }
}
