import Foundation

private typealias V = SIMD3<Float>

// A blade is sampled along the midrib. Each capsule carries its attachment
// weight, also shared by the small veins that must bend with it.
private struct Capsule {
    let a, b: V
    let radius: Float
    let lower, upper: V
    let blade: Float?
    let head: Bool
    let t0, t1: Float

    init(_ a: V, _ b: V, _ radius: Float, blade: Float? = nil, head: Bool = false, t0: Float = 1, t1: Float = 1) {
        self.t0 = blade ?? t0
        self.t1 = blade ?? t1
        self.a = a
        self.b = b
        lower = pointwiseMin(a,b) - radius
        upper = pointwiseMax(a,b) + radius
        self.radius = radius
        self.blade = blade
        self.head = head
    }

    func pressure(against other: Self) -> V {
        if any(lower .> other.upper) || any(upper .< other.lower) { return .zero }
        let reach = radius + other.radius
        let span = b - a, axis = other.b - other.a
        // Closest points on two finite segments, including parallel stalks
        // and zero-length segments (flower heads).
        let r = a - other.a
        let aa = dot3(span,span), bb = dot3(axis,axis), ab = dot3(span,axis)
        let ar = dot3(span,r), br = dot3(axis,r)
        let det = aa*bb - ab*ab
        func clamp(_ x: Float) -> Float { min(1,max(0,x)) }
        var s = det > 1e-10 ? clamp((ab*br-bb*ar)/det) : 0
        let t = bb > 1e-9 ? clamp((ab*s+br)/bb) : 0
        if aa > 1e-9 { s = clamp((ab*t-ar)/aa) }
        let d = r + span*s - axis*t
        let length = sqrt(dot3(d,d))
        guard length < reach else { return .zero }
        if length < 0.0001 { return [0,0,reach] }
        return d * ((reach-length)/length)
    }
}

struct ContactForce {
    var shaft = SIMD3<Float>.zero
    var leaves: [Float: SIMD3<Float>] = [:]

    fileprivate mutating func add(_ force: V, to part: Capsule) {
        if let blade = part.blade {
            let previous = leaves[blade] ?? .zero
            if dot3(force,force) > dot3(previous,previous) { leaves[blade] = force }
        } else if !part.head && dot3(force,force) > dot3(shaft,shaft) {
            shaft = force
        }
    }

    mutating func merge(_ other: Self) {
        shaft += other.shaft
        for (t,f) in other.leaves { leaves[t,default: .zero] += f }
    }

    var curls: [SIMD4<Float>] {
        leaves.keys.sorted().map { key in
            let f = leaves[key] ?? .zero
            return SIMD4(f / max(1,sqrt(dot3(f,f))/0.42),key)
        }
    }
}

private struct PlantBody {
    private var parts: [Capsule] = []
    private struct Box {
        var low = V(repeating: Float.infinity)
        var high = V(repeating: -Float.infinity)
        mutating func add(_ p: Capsule) {
            for i in 0..<3 {
                low[i] = min(low[i],min(p.a[i],p.b[i])-p.radius)
                high[i] = max(high[i],max(p.a[i],p.b[i])+p.radius)
            }
        }
        func overlaps(_ b: Box) -> Bool {
            !any(low .> b.high) && !any(high .< b.low)
        }
    }
    private var groups: [(Box,Range<Int>)] = []
    private mutating func group() {
        var start = 0
        while start < parts.count {
            var end = start+1
            while end < min(start+5,parts.count), parts[start].head == parts[end].head,
                  parts[start].blade == parts[end].blade { end += 1 }
            let range = start..<end
            start = end
            var box = Box()
            for i in range { box.add(parts[i]) }
            groups.append((box,range))
        }
    }

    func moved(_ delta: V) -> Self {
        var result = Self()
        result.parts = parts.map { p in
            Capsule(p.a+delta*p.t0,p.b+delta*p.t1,p.radius,blade:p.blade,head:p.head,t0:p.t0,t1:p.t1)
        }
        result.group()
        return result
    }
    private init() {}
    init(_ stem: Stem, template: Garden.Template, surface: Surface) {
        let delta = stem.position - template.origin
        let vertices = surface.vertices
        func world(_ i: Int) -> V {
            let v = vertices[i]
            return template.origin + v.position + delta * v.point.w
        }
        parts.append(Capsule(stem.position,stem.position,stem.radius,head: true))
        var offset = 0
        for grid in template.patches {
            let step = grid.x+1
            defer { offset += step*(grid.y+1) }
            if offset == 0 {
                var last: V?
                var t: Float = 0
                for row in 0...grid.y {
                    let i = row*step
                    guard vertices[i].point.w > 0 else { continue }
                    var center = V.zero
                    for j in 0..<grid.x { center += world(i+j) }
                    center /= Float(grid.x)
                    if let last {
                        let d = world(i)-center
                        parts.append(Capsule(last,center,sqrt(dot3(d,d)),t0:t,t1:vertices[i].point.w))
                    }
                    last = center
                    t = vertices[i].point.w
                }
            } else if grid.y >= 3 && vertices[offset+step].direction.w < 0 {
                let t = vertices[offset+step].point.w
                var last = world(offset+grid.x/2)
                for row in 1...grid.y {
                    let i = offset + step*row
                    let center = world(i+grid.x/2)
                    let width = world(i)-world(i+grid.x)
                    parts.append(Capsule(last,center,max(0.018,sqrt(dot3(width,width))*0.37),blade: t))
                    last = center
                }
            }
        }
        group()
    }

    func contact(_ other: Self) -> (ContactForce,ContactForce) {
        var a = ContactForce(), b = ContactForce()
        for (box,left) in groups {
            for (otherBox,right) in other.groups where box.overlaps(otherBox) {
                for i in left {
                    let p = parts[i]
                    if any(p.lower .> otherBox.high) || any(p.upper .< otherBox.low) { continue }
                    for j in right {
                        let q = other.parts[j]
                        if p.head && q.head { continue }
                        let f = p.pressure(against: q)
                        guard f != .zero else { continue }
                        let shared: Float = p.head || q.head ? 0.85 : 0.5
                        a.add(f * shared,to: p)
                        b.add(-f * shared,to: q)
                    }
                }
            }
        }
        return (a,b)
    }
}

// One cache per solver actor. A drag invalidates just the pairs touching the
// moving stem. Removals and reordering invalidate the corresponding slots.
struct ContactCache {
    private var previous: [Stem] = []
    private var rest: [Int: (Stem, PlantBody)] = [:]
    private var bodies: [PlantBody] = []
    private var moving: Int?
    private var stationary: [ContactForce] = []
    private var pairs = Array<(ContactForce,ContactForce)?>(repeating: nil, count: PlacementSolver.limit * PlacementSolver.limit)

    mutating func resolve(_ stems: [Stem], garden: Garden) -> [ContactForce] {
        let changed = stems.indices.map { !previous.indices.contains($0) || previous[$0] != stems[$0] }
        var forces = Array(repeating: ContactForce(),count: stems.count)
        for i in stems.indices where changed[i] {
            let s = stems[i]
            let index = s.template ?? (39 + (Species.tray.firstIndex(of: s.species) ?? 0))
            guard garden.models.indices.contains(index) else { return forces }
            let body: PlantBody
            if let (prior,shape) = rest[i], prior.geometry == s.geometry {
                body = shape.moved(s.position - prior.position)
            } else {
                let model = garden.models[index]
                body = PlantBody(s,template: model,surface: model.plant(s))
                rest[i] = (s,body)
            }
            if bodies.indices.contains(i) { bodies[i] = body } else { bodies.append(body) }
        }
        let original = stems.map(PlacementSolver.isOriginal)
        let edits = stems.indices.filter { changed[$0] }
        let active = edits.count == 1 ? edits[0] : nil
        func merge(_ pair: (ContactForce,ContactForce)?, _ i: Int, _ j: Int) {
            guard let (a,b) = pair else { return }
            forces[i].merge(a)
            forces[j].merge(b)
        }
        // While dragging, sum stationary pairs just once. The result remains
        // valid only while exactly the same slot is the sole changing input.
        if active != moving || active == nil || previous.count != stems.count {
            for i in stems.indices where i != active {
                for j in 0..<i where j != active && !(original[i] && original[j]) {
                    let key = i * PlacementSolver.limit + j
                    if changed[i] || changed[j] {
                        let (a,b) = bodies[i].contact(bodies[j])
                        pairs[key] = a.shaft == .zero && b.shaft == .zero && a.leaves.isEmpty && b.leaves.isEmpty ? nil : (a,b)
                    }
                    merge(pairs[key],i,j)
                }
            }
            moving = active
            stationary = forces
        } else {
            forces = stationary
        }
        if let active {
            for k in stems.indices where k != active && !(original[k] && original[active]) {
                let i = max(active,k), j = min(active,k)
                let pair = bodies[i].contact(bodies[j])
                pairs[i * PlacementSolver.limit + j] = pair
                merge(pair,i,j)
            }
        }
        previous = stems
        return forces
    }
}
