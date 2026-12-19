#include <metal_stdlib>
using namespace metal;

struct Vertex {
    float3 position;
    float3 normal;
};

// Start from immutable local coordinates so repeated drags cannot accumulate drift.
kernel void flexPetals(device const Vertex *rest [[buffer(0)]],
                       device Vertex *output [[buffer(1)]],
                       constant float4 *planes [[buffer(2)]],
                       constant uint &count [[buffer(3)]],
                       uint i [[thread_position_in_grid]]) {
    float3 p = rest[i].position;
    float factor = 1.0;
    for (uint j = 0; j < count; ++j) {
        float d = dot(p, planes[j].xyz);
        if (d > planes[j].w) factor = min(factor, planes[j].w / d);
    }
    output[i] = Vertex{p * factor, rest[i].normal};
}
