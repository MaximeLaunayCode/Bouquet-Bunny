import Foundation

// Rebuild the petals on the original parametric grids. Preserve the reference
// pigment samples, disk florets, stamens and collar where the patches join.
private struct PetalGenerator {
    typealias V = SIMD3<Float>
    let species: Species
    var state: UInt32
    let size: Float
    let facing: SIMD2<Float>
    let twist: Float
    var petal = 0

    init(_ stem: Stem) {
        species = stem.species
        state = stem.seed
        size = species == .poppy ? 0.58 : species == .lily ? 0.8 : species.radius
        let lift: Float = species == .tulip ? 1.66 : 0.42 + Float((87 &* UInt32(1664525)) &+ 1013904223) / 4294967296 * 0.23
        facing = SIMD2(lift, 0.43) / hypot(lift, 0.43)
        twist = (Float(stem.seed % 65536) * 1.22).truncatingRemainder(dividingBy: 2 * .pi)
    }

    mutating func random() -> Float {
        state = state &* 1664525 &+ 1013904223
        return Float(state >> 8) / 16777216
    }

    // Count, inner radius, outer radius, bulge, height, angular half width.
    typealias Layer = (Int, Float, Float, Float, Float, Float)
    static let peony: [Layer] = [
        (7,0.05,0.97,0.15,0.46,0.74),(8,0.11,0.82,0.22,0.66,0.64),
        (9,0.14,0.64,0.27,0.85,0.58),(10,0.13,0.52,0.24,0.93,0.51),
        (10,0.1,0.36,0.25,1.03,0.54),(9,0.06,0.22,0.24,1.06,0.62),
        (7,0.05,0.09,0.18,1.1,0.71),(5,0.02,0.025,0.11,1.13,0.91)
    ]
    static let rose: [Layer] = [
        (5,0.04,1,0.05,0.38,0.98),(5,0.09,0.78,0.13,0.61,1.05),
        (5,0.12,0.58,0.18,0.77,1),(5,0.1,0.4,0.18,0.86,1.04),
        (4,0.08,0.23,0.15,0.91,1.25),(4,0.03,0.105,0.1,0.94,1.3),(3,0.01,0.03,0.05,0.95,1.65)
    ]
    static let tulip: [Layer] = [(3,0.02,0.65,0.27,1.35,1.24),(3,0.04,0.47,0.33,1.43,1.26)]
    static let ranunculus: [Layer] = (0..<9).map { i in
        let t = Float(i)
        return (7,0.06,0.98-0.12*t,0.18,0.38+0.1*t-0.004*t*t,0.76)
    }

    mutating func shape(_ grid: SIMD2<Int>) -> ((Float, Float) -> V)? {
        let kind = species
        let layers: [Layer]
        switch kind {
        case .peony: layers = Self.peony
        case .rose: layers = Self.rose
        case .ranunculus: layers = Self.ranunculus
        case .tulip: layers = Self.tulip
        default: layers = []
        }
        let axis = facing, scale = size
        func local(_ x: Float, _ h: Float, _ z: Float) -> V {
            V(x, axis.x*h-axis.y*z, axis.y*h+axis.x*z) * scale
        }
        if !layers.isEmpty {
            guard grid.x == (kind == .peony ? 12 : 16), grid.y == (kind == .rose || kind == .tulip ? 13 : 9) else { return nil }
            var i = petal
            petal += 1
            for (layer, values) in layers.enumerated() {
                let (count,start,end,bump,height,span) = values
                if i >= count { i -= count; continue }
                let k = Float(layer), rose = kind == .rose
                let a = twist + Float(i)*2*Float.pi/Float(count) + k*2.399 + random()*0.16
                let ph = random()*2*Float.pi, alt = height*(0.94+0.115*random())
                let edge: Float = kind == .tulip ? 0.27 : kind == .peony ? 0.064 : 0.16
                return { x,t in
                    let xx = x*x, u = t*(1-edge*xx)
                    let wave = sin(8*x+ph)+0.51*sin(18*x+ph*2)
                    if kind == .peony {
                        let curl = t*t*t*t, radius = max(0.018,end)
                        let angle = a+span*x*(0.87+0.09*sin(t*Float.pi))+t*0.22
                        var r = radius*u+bump*sin(u*Float.pi)+0.027*(1-u)
                        r = max(0.008,r+(0.048*x+0.009*wave)*curl*min(1,radius*6))
                        let h = (height+0.024*k)*u+(0.024*sin(ph)+0.009*wave-0.048*xx*xx)*curl
                        return local(r*sin(angle),h,r*cos(angle))
                    }
                    let angle = a+span*x*(0.65+0.35*sin(t*Float.pi*0.77))+t*(rose ? 0.58 : 0.07)
                    let wobble = wave*(rose ? 0.017 : 0.009)
                    var r = start+(end-start)*u+bump*sin(u*Float.pi)
                    r += t*t*(wobble+span*(rose ? 0.14 : 0.041)*x)
                    var h = alt*u+t*t*(wobble+0.037*x)+0.024*k*t
                    if rose {
                        r += 0.13*pow(t,6)*(1-xx)*(1-k*0.13)
                        h -= 0.08*pow(t,5)*(1-xx)
                    }
                    return local(r*sin(angle),h,r*cos(angle))
                }
            }
        }
        guard grid.x == 8, grid.y == 9 || grid.y == 14 else { return nil }
        let count: Int, width: Float
        switch kind {
        case .daisy: (count,width) = (14,0.134)
        case .sunflower: (count,width) = (18,0.158)
        case .aster: (count,width) = (14,0.16)
        case .gerbera: (count,width) = (22,0.108)
        case .lily: (count,width) = (6,0.29)
        case .cosmos: (count,width) = (9,0.36)
        case .poppy: (count,width) = (7,0.51)
        default: return nil
        }
        let k = Float(petal/count), i = petal%count
        petal += 1
        let a = twist + 2*Float.pi*(Float(i)+k*0.54)/Float(count)
        let short = grid.y == 9, pointed = kind == .lily || kind == .sunflower
        let length = short ? (0.83+random()*0.11)*(1-k*(kind == .gerbera ? 0.14 : 0.103)) : 0.93+random()*0.12
        let tilt: Float = short ? 0.37+random()*0.26+0.045*k : kind == .lily ? 1.7 : 0.6+random()*0.28
        let drop: Float = short ? -0.49+k*0.11 : kind == .lily ? -1.31 : -0.29+0.12*Float(i%2)
        let ph = random()*6
        return { x,t in
            let wide = width*pow(max(0,sin(Float.pi*t)),pointed ? 0.62 : 0.39)*(0.55+t*0.8)
            let ripple = 0.015*sin(x*9+ph)-(pointed ? 0.023 : 0.06)*x*x
            let r = (short ? 0.09 : 0) + length*(t+ripple*t*t)
            let h = tilt*t+drop*t*t+wide*(0.35*x*x+0.17*x*sin(ph+t*3)+0.052*cos(x*8))
            return local(r*sin(a)+wide*x*cos(a),h,r*cos(a)-wide*x*sin(a))
        }
    }
}

extension Garden.Template {
    public func plant(_ stem: Stem) -> Surface {
        let base = surface
        if stem.growthVersion == nil, stem.template != nil { return base.adjusted(stem) }
        guard stem.growthVersion == 2 else { return base.grown(for: stem) }
        var vertices = base.vertices
        var generator = PetalGenerator(stem)
        var offset = 0
        for grid in patches {
            let step = grid.x+1, count = step*(grid.y+1)
            defer { offset += count }
            guard vertices[offset].direction.w == 1, let point = generator.shape(grid) else { continue }
            for row in 0...grid.y {
                for col in 0...grid.x {
                    let i = offset + row*step + col
                    let p = point(2*Float(col)/Float(grid.x)-1,Float(row)/Float(grid.y))
                    vertices[i] = Vertex(SIMD4(p,1),vertices[i].direction,vertices[i].color)
                }
            }
            for row in 0...grid.y {
                for col in 0...grid.x {
                    let i = offset + row*step + col
                    let u = vertices[col == grid.x ? i : i+1].position - vertices[col == 0 ? i : i-1].position
                    let v = vertices[row == grid.y ? i : i+step].position - vertices[row == 0 ? i : i-step].position
                    let n = SIMD3(u.y*v.z-u.z*v.y,u.z*v.x-u.x*v.z,u.x*v.y-u.y*v.x)
                    let length = sqrt(dot3(n,n))
                    if length > 1e-8 {
                        vertices[i] = Vertex(vertices[i].point,SIMD4(n/length,1),vertices[i].color)
                    }
                }
            }
        }
        return Surface(vertices: vertices, indices: base.indices).grown(for: stem)
    }
}
