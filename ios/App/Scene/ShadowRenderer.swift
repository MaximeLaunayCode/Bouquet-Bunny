import Metal
import RealityKit

@MainActor
final class ShadowRenderer {
    private let queue: any MTLCommandQueue
    private let depth: any MTLTexture
    private let caster: any MTLRenderPipelineState
    private let receiver: any MTLComputePipelineState
    private let depthState: any MTLDepthStencilState
    private let bend: any MTLComputePipelineState

    init?() {
        guard let device = MTLCreateSystemDefaultDevice(),
              let queue = device.makeCommandQueue(),
              let library = device.makeDefaultLibrary(),
              let flex = library.makeFunction(name: "flexPetals"),
              let apply = library.makeFunction(name: "applyShadows") else { return nil }
        let pass = MTLRenderPipelineDescriptor()
        pass.vertexFunction = library.makeFunction(name: "shadowPosition")
        pass.depthAttachmentPixelFormat = .depth32Float
        let texture = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .depth32Float,
                                                              width: 1536, height: 1536, mipmapped: false)
        texture.usage = [.renderTarget, .shaderRead]
        texture.storageMode = .private
        let state = MTLDepthStencilDescriptor()
        state.depthCompareFunction = .less
        state.isDepthWriteEnabled = true
        guard let depth = device.makeTexture(descriptor: texture),
              let depthState = device.makeDepthStencilState(descriptor: state),
              let caster = try? device.makeRenderPipelineState(descriptor: pass),
              let receiver = try? device.makeComputePipelineState(function: apply),
              let bend = try? device.makeComputePipelineState(function: flex) else { return nil }
        self.queue = queue
        self.depth = depth
        self.depthState = depthState
        self.caster = caster
        self.receiver = receiver
        self.bend = bend
    }

    var device: any MTLDevice { queue.device }

    // One command buffer orders deformation, light-space depth, and the final
    // vertex writes. RealityKit waits for this buffer before consuming the mesh.
    func render(_ meshes: [PetalMesh], yaw: Float, table: PetalMesh? = nil) -> (any MTLCommandBuffer)? {
        let receivers = meshes + (table.map { [$0] } ?? [])
        guard !meshes.isEmpty, receivers.allSatisfy({ $0.buffers != nil }),
              let command = queue.makeCommandBuffer(),
              let flex = command.makeComputeCommandEncoder() else { return nil }
        flex.setComputePipelineState(bend)
        for part in receivers where part.needsFlex {
            guard let buffers = part.buffers else { continue }
            flex.setBuffer(buffers.rest, offset: 0, index: 0)
            flex.setBuffer(buffers.posed, offset: 0, index: 1)
            var count = UInt32(part.planes.count)
            let input = part.planes.isEmpty ? [SIMD4<Float>.zero] : part.planes
            input.withUnsafeBytes { bytes in
                flex.setBytes(bytes.baseAddress!, length: bytes.count, index: 2)
            }
            flex.setBytes(&count, length: 4, index: 3)
            var delta = part.delta
            var bow = part.bow
            flex.setBytes(&delta, length: 16, index: 4)
            flex.setBytes(&bow, length: 16, index: 5)
            var curlCount = UInt32(part.curls.count)
            let curls = part.curls.isEmpty ? [SIMD4<Float>.zero] : part.curls
            curls.withUnsafeBytes { bytes in
                flex.setBytes(bytes.baseAddress!, length: bytes.count, index: 6)
            }
            flex.setBytes(&curlCount, length: 4, index: 7)
            dispatch(flex, part.mesh.vertexCapacity, bend)
        }
        flex.endEncoding()

        let pass = MTLRenderPassDescriptor()
        pass.depthAttachment.texture = depth
        pass.depthAttachment.loadAction = .clear
        pass.depthAttachment.storeAction = .store
        pass.depthAttachment.clearDepth = 1
        guard let draw = command.makeRenderCommandEncoder(descriptor: pass) else { return nil }
        draw.setRenderPipelineState(caster)
        draw.setDepthStencilState(depthState)
        draw.setCullMode(.none)
        for part in meshes {
            guard let buffers = part.buffers else { continue }
            var pose = SIMD4(part.position, yaw)
            draw.setVertexBuffer(buffers.posed, offset: 0, index: 0)
            draw.setVertexBytes(&pose, length: 16, index: 1)
            draw.drawIndexedPrimitives(type: .triangle, indexCount: part.mesh.indexCapacity, indexType: .uint32,
                                       indexBuffer: buffers.indices, indexBufferOffset: 0)
        }
        draw.endEncoding()

        guard let shade = command.makeComputeCommandEncoder() else { return nil }
        shade.setComputePipelineState(receiver)
        shade.setTexture(depth, index: 0)
        for part in receivers {
            guard let buffers = part.buffers else { continue }
            var pose = SIMD4(part.position, part === table ? 0 : yaw)
            shade.setBuffer(buffers.posed, offset: 0, index: 0)
            shade.setBuffer(part.mesh.replace(bufferIndex: 0, using: command), offset: 0, index: 1)
            shade.setBytes(&pose, length: 16, index: 2)
            dispatch(shade, part.mesh.vertexCapacity, receiver)
        }
        shade.endEncoding()
        // The private posed buffers survive between frames on the same queue.
        // Visibility is still recomputed for every receiver at full resolution.
        for part in receivers { part.needsFlex = false }
        command.commit()
        return command
    }

    private func dispatch(_ encoder: any MTLComputeCommandEncoder, _ count: Int,
                          _ pipeline: any MTLComputePipelineState) {
        encoder.dispatchThreads(.init(width: count, height: 1, depth: 1),
                                threadsPerThreadgroup: .init(width: pipeline.threadExecutionWidth, height: 1, depth: 1))
    }
}
