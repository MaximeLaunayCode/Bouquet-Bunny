import BloomCore
import Metal
import RealityKit

@MainActor
final class PetalCompute {
    let queue: any MTLCommandQueue
    let pipeline: any MTLComputePipelineState

    init?() {
        guard let device = MTLCreateSystemDefaultDevice(),
              let queue = device.makeCommandQueue(),
              let function = device.makeDefaultLibrary()?.makeFunction(name: "flexPetals"),
              let pipeline = try? device.makeComputePipelineState(function: function) else { return nil }
        self.queue = queue
        self.pipeline = pipeline
    }

    func update(mesh: LowLevelMesh, rest: any MTLBuffer, planes: [SIMD4<Float>], delta: SIMD3<Float>) -> Bool {
        guard let command = queue.makeCommandBuffer(),
              let encoder = command.makeComputeCommandEncoder() else { return false }
        let output = mesh.replace(bufferIndex: 0, using: command)
        encoder.setComputePipelineState(pipeline)
        encoder.setBuffer(rest, offset: 0, index: 0)
        encoder.setBuffer(output, offset: 0, index: 1)
        var count = UInt32(planes.count)
        // Bind a dummy plane for a recovery pass with no neighbours.
        let input = planes.isEmpty ? [SIMD4<Float>.zero] : planes
        input.withUnsafeBytes { bytes in
            encoder.setBytes(bytes.baseAddress!, length: bytes.count, index: 2)
        }
        encoder.setBytes(&count, length: MemoryLayout<UInt32>.size, index: 3)
        var translation = delta
        encoder.setBytes(&translation, length: 16, index: 4)
        encoder.dispatchThreads(
            MTLSize(width: mesh.vertexCapacity, height: 1, depth: 1),
            threadsPerThreadgroup: MTLSize(width: pipeline.threadExecutionWidth, height: 1, depth: 1)
        )
        encoder.endEncoding()
        command.commit()
        return true
    }
}

@MainActor
final class PetalMesh {
    let mesh: LowLevelMesh
    private let surface: Surface
    private let rest: (any MTLBuffer)?
    private var displacement = SIMD3<Float>.zero
    private var contacts: [SIMD4<Float>] = []

    init(surface: Surface, compute: PetalCompute?) throws {
        self.surface = surface
        rest = surface.vertices.withUnsafeBytes { bytes in
            compute?.queue.device.makeBuffer(bytes: bytes.baseAddress!, length: bytes.count, options: .storageModeShared)
        }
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

    func update(_ planes: [SIMD4<Float>], delta: SIMD3<Float>, compute: PetalCompute?) {
        guard contacts != planes || displacement != delta else { return }
        displacement = delta
        contacts = planes
        if let rest, let compute, compute.update(mesh: mesh, rest: rest, planes: planes, delta: delta) { return }
        mesh.withUnsafeMutableBytes(bufferIndex: 0) { target in
            surface.flexed(against: planes, delta: delta).withUnsafeBytes { target.copyMemory(from: $0) }
        }
    }
}
