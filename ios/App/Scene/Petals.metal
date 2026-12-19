#include <metal_stdlib>
#include <RealityKit/RealityKit.h>
using namespace metal;

struct Vertex {
    float4 position;
    float4 normal;
    float4 color;
};

kernel void flexPetals(device const Vertex *rest [[buffer(0)]],
                       device Vertex *output [[buffer(1)]],
                       constant float4 *planes [[buffer(2)]],
                       constant uint &count [[buffer(3)]],
                       constant float3 &delta [[buffer(4)]],
                       uint i [[thread_position_in_grid]]) {
    Vertex v = rest[i];
    float factor = 1.0;
    for (uint j = 0; j < count && v.normal.w > 0; ++j) {
        float d = dot(v.position.xyz, planes[j].xyz);
        if (d > planes[j].w) factor = min(factor, planes[j].w / d);
    }
    // The entity follows the head. Counteract its translation at the vase rim.
    v.position.xyz = v.position.xyz * factor + delta * (v.position.w - 1);
    output[i] = v;
}

// Port of view.js. RealityKit takes linear emissive colour, whereas the
// reference shader writes display RGB directly into the WebGL framebuffer.
[[visible]]
void gardenSurface(realitykit::surface_parameters params) {
    float4 pigment = params.geometry().color();
    float4 controls = params.uniforms().custom_parameter();
    float3 n = normalize(params.geometry().normal());
    float3 eye = float3(0,.208,.978);
    float3 light = normalize(float3(-.72,.87,.53));
    if (dot(n, eye) < 0) n = -n;
    float sky = .5 + .5*n.y;
    float lit = dot(n,light);
    float diff = .769 + .151*sky + .21*lit + .045*abs(lit);
    float spec = pow(max(0.f,dot(n,normalize(eye+light))),controls.x>.5 ? 54.f : 13.f);
    float3 c = pigment.rgb*(float3(.99,.949,.968)*diff + float3(.04,.035,.01)*sky);
    c += float3(1,.91,.73)*(.055+controls.x*.34)*spec;
    c += pow(max(0.f,1.f-dot(n,eye)),3.f)*float3(.19,.132,.102)*(.6+sky);
    c *= mix(float3(1),float3(.79,.705,.766),pigment.a);
    c += float3(.074,.042,.032)*(1-sky);
    c -= max(c-float3(.9),float3(0))*.44;
    c += controls.y * float3(.09,.072,.054);
    // RealityView boosts chroma and compresses bright whites relative to
    // the web framebuffer. Preserve the lighter petal edges and ceramic.
    float peak = max(c.r, max(c.g, c.b));
    float luma = dot(c, float3(.2126, .7152, .0722));
    c = mix(c, float3(luma), .055f);
    c = mix(c, float3(peak), controls.x > .1 && controls.x < .5 ? .19f : .115f);
    float3 linear = pow(saturate((c + .055) / 1.055),float3(2.4));
    float whites = smoothstep(.60f, .92f, min(c.r, min(c.g, c.b)));
    params.surface().set_emissive_color(half3(linear * (1.07 + .24 * linear + .23 * whites)));
}
