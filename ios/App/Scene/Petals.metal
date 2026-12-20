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
                       constant float3 &bow [[buffer(5)]],
                       constant float4 *curls [[buffer(6)]],
                       constant uint &curlCount [[buffer(7)]],
                       uint i [[thread_position_in_grid]]) {
    Vertex v = rest[i];
    float mask = v.normal.w, t = v.position.w;
    float3 p = v.position.xyz, n = v.normal.xyz;
    for (uint j = 0; j < count && mask == 1; ++j) {
        float3 axis = planes[j].xyz;
        float limit = planes[j].w;
        float d = dot(p, axis);
        float width = max(.01f, limit * .18f);
        float u = saturate((d - limit + width) / (2 * width));
        p -= axis * (max(0.f, d - limit - width) + width*u*u);
        n += axis * (u * .6f);
    }
    float curl = max(0.f, -mask);
    p += delta * (t - 1) + bow * (4 * t * (1 - t) + curl * curl);
    if (mask < 0) {
        n -= bow * (curl * 1.5);
        for (uint j = 0; j < curlCount; ++j) {
            if (curls[j].w != t) continue;
            p += curls[j].xyz * (curl * curl);
            n -= curls[j].xyz * (curl * 1.5);
        }
    }
    if (mask == 0) n.y -= dot(n, delta + bow * (4 - 8*t)) * .4;
    v.position.xyz = p;
    v.normal.xyz = n / max(.00001f, length(n));
    output[i] = v;
}

// xyz is the entity's local translation, w is the bouquet yaw. Orthographic
// projection keeps the light stationary when the player rotates the vase.
static float3 projectLight(float3 local, float4 pose) {
    float3 p = local + pose.xyz;
    float c = cos(pose.w), s = sin(pose.w);
    p = float3(c*p.x + s*p.z, p.y - 3.8, c*p.z - s*p.x);
    float3 light = normalize(float3(-.72,.87,.53));
    float3 right = normalize(cross(float3(0,1,0),light));
    float3 up = cross(light,right);
    return float3(dot(p,right)/5, dot(p,up)/5, .5 - dot(p,light)/16);
}

vertex float4 shadowPosition(device const Vertex *points [[buffer(0)]],
                             constant float4 &pose [[buffer(1)]],
                             uint i [[vertex_id]]) {
    return float4(projectLight(points[i].position.xyz, pose), 1);
}

kernel void applyShadows(device const Vertex *posed [[buffer(0)]],
                         device Vertex *output [[buffer(1)]],
                         constant float4 &pose [[buffer(2)]],
                         depth2d<float> depths [[texture(0)]],
                         uint i [[thread_position_in_grid]]) {
    constexpr sampler compare(coord::normalized, address::clamp_to_edge,
                              filter::linear, compare_func::less_equal);
    Vertex v = posed[i];
    float3 clip = projectLight(v.position.xyz, pose);
    float2 uv = clip.xy * float2(.5,-.5) + .5;
    float visible = 0;
    float2 offset = float2(0,1);
    for (int j=1; j<=16; ++j) {
        offset = float2(-.73737*offset.x-.67549*offset.y, .67549*offset.x-.73737*offset.y);
        float2 sampleUV = uv + offset * sqrt(float(j)) * .00114;
        visible += depths.sample_compare(compare, sampleUV, clip.z - .0025f, level(0));
    }
    float fade = 1 - smoothstep(.96f,1.f,max(abs(clip.x),abs(clip.y)));
    v.color.w = (1 - visible / 16) * fade;
    output[i] = v;
}

// Port of view.js. RealityKit takes linear emissive colour, whereas the
// reference shader writes display RGB directly into the WebGL framebuffer.
[[visible]]
void gardenSurface(realitykit::surface_parameters params) {
    float4 pigment = params.geometry().color();
    float4 controls = params.uniforms().custom_parameter();
    if (controls.z > .5) {
        params.surface().set_emissive_color(half3(.11h,.035h,.012h));
        params.surface().set_opacity(half(pigment.a * .14f));
        return;
    }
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
