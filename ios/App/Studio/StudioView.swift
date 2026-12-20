import BloomCore
import RealityKit
import SwiftData
import SwiftUI

struct StudioView: View {
    @Bindable var model: StudioModel
    @State private var scene = BouquetScene()
    @State private var renderedIDs: [UUID]?
    @State private var vaseReady = false
    @State private var galleryVisible = false
    @State private var startAngle: Float?
    @State private var panOrigin: SIMD2<Float>?
    @State private var startZoom: Float?
    private let cream = Color(red: 1, green: 0.98, blue: 0.94)
    private let rose = Color(red: 0.85, green: 0.36, blue: 0.45)

    @State private var shelf: Shelf = .flowers
    @State private var folded = false
    @State private var confirmingClear = false
    @State private var showHelp = false
    private var vesselID: String { model.recipe.vase.rawValue + "-" + (model.recipe.ribbon?.rawValue ?? "") }

    var body: some View {
        VStack(spacing: 6) {
            header
            GeometryReader { proxy in
                let height = max(7.5, 6.32 * Float(proxy.size.height / max(1, proxy.size.width))) / model.zoom
                let unit = proxy.size.height / CGFloat(height)
                stage(height: height, pixels: max(1, proxy.size.height))
                    .background {
                        ZStack {
                            Ellipse().fill(.brown.opacity(0.24))
                                .frame(width: unit * 4.1, height: unit * 0.53)
                                .offset(x: unit * 0.48).blur(radius: 0.18 * unit)
                            Ellipse().fill(Color(red: 0.42, green: 0.17, blue: 0.06).opacity(0.61))
                                .frame(width: unit * 2.15, height: unit * 0.43)
                                .blur(radius: 0.10 * unit)
                        }
                        .offset(x: -unit * CGFloat(model.pan.x), y: unit * (3.52 + CGFloat(model.pan.y)))
                    }
                    .clipped()
                    .overlay {
                        if model.panning {
                            Color.clear.contentShape(Rectangle())
                                .gesture(DragGesture().onChanged { gesture in
                                    if panOrigin == nil { panOrigin = model.pan }
                                    let dx = Float(-gesture.translation.width / unit)
                                    let dy = Float(gesture.translation.height / unit)
                                    model.setPan((panOrigin ?? .zero) + SIMD2(dx,dy))
                                }.onEnded { _ in panOrigin = nil })
                        }
                    }
                    .overlay(alignment: .bottomLeading) {
                        if model.selected != nil { stemTools.padding(.leading, 14) }
                    }
                    .overlay(alignment: .bottomTrailing) { zoomTools.padding(.trailing, 14) }
            }
            actions
            CollectionTray(model: model, shelf: $shelf, folded: $folded)
        }
        .buttonStyle(.plain)
        .foregroundStyle(Color(red: 0.34, green: 0.22, blue: 0.18))
        .disabled(model.saving)
        .background { shop.ignoresSafeArea() }
        .task { await model.open(model.recipe) }
        .sheet(isPresented: $galleryVisible) { GalleryView(model: model) }
        .confirmationDialog("Clear this bouquet?", isPresented: $confirmingClear, titleVisibility: .visible) {
            Button("Remove all stems", role: .destructive) { Task { await model.clear() } }
        }
        .alert("How to arrange", isPresented: $showHelp) {
            Button("Got it") {}
        } message: {
            Text("Pick a flower or decoration from the tray. Drag a stem to move it. Drag the vase to rotate, or tap it to choose another vase. Pinch to zoom. Tap a bow again to untie it. Your edits save automatically in Gallery.")
        }
        .alert("Bloomroom", isPresented: Binding(get: { model.message != nil }, set: { _ in model.message = nil })) {
            Button("OK") { model.message = nil }
        } message: { Text(model.message ?? "") }
    }

    private var shop: some View {
        GeometryReader { proxy in
            let table = (proxy.size.height - (folded ? 78 : 168)) * 0.685
            let lower = proxy.size.height - table
            let width = max(proxy.size.width, table * 1.83)
            let plate = Image(uiImage: UIImage(named: "shop.webp") ?? UIImage()).resizable()
            VStack(spacing: 0) {
                plate.frame(width: width, height: table / 0.615)
                    .frame(height: table, alignment: .top).clipped()
                plate.frame(width: width, height: lower / 0.385)
                    .frame(height: lower, alignment: .bottom).clipped()
            }
            .frame(width: proxy.size.width).clipped()
            .overlay(LinearGradient(colors: [cream.opacity(0.18), .clear], startPoint: .top, endPoint: .center))
        }
        .background(cream)
    }

    private var header: some View {
        HStack(spacing: 8) {
            Image("Brand").resizable().accessibilityHidden(true).frame(width: 32, height: 32)
            Text("Bloomroom").font(.custom("Fraunces-SemiBold", size: 26)).tracking(-1.2)
                .lineLimit(1).minimumScaleFactor(0.75).shadow(color: cream, radius: 5)
            Spacer(minLength: 0)
            Button("How to play", systemImage: "questionmark.circle") { showHelp = true }
                .frame(width: 42, height: 42).background(cream, in: Circle())
            Button("Gallery", systemImage: "photo.on.rectangle.angled") { galleryVisible = true }
                .frame(width: 42, height: 42).foregroundStyle(.white)
                .background(rose.gradient, in: Circle()).shadow(color: rose, radius: 1, y: 2)
        }
        .labelStyle(.iconOnly).font(.system(size: 19, weight: .medium))
        .padding(.horizontal, 14)
    }

    private var zoomTools: some View {
        VStack(spacing: 0) {
            if model.zoom > 1 {
                Button("Pan view", systemImage: model.panning ? "hand.raised.fill" : "hand.raised") {
                    model.panning.toggle()
                }.frame(width: 40,height: 40)
            }
            Button("Zoom in", systemImage: "plus.magnifyingglass") { model.zoom = min(3.5, model.zoom * 1.25) }
                .disabled(model.zoom >= 3.5).frame(width: 40, height: 40)
            Button(model.zoom.formatted(.percent.precision(.fractionLength(0)))) { model.zoom = 1 }
                .font(.custom("DMSans-SemiBold", size: 12)).frame(height: 30)
                .accessibilityLabel("Reset zoom")
            Button("Zoom out", systemImage: "minus.magnifyingglass") { model.zoom = max(1, model.zoom / 1.25) }
                .disabled(model.zoom <= 1).frame(width: 40, height: 40)
        }
        .labelStyle(.iconOnly).padding(2).background(cream, in: Capsule())
        .shadow(color: .brown.opacity(0.17), radius: 5, y: 3)
    }

    private var stemTools: some View {
        HStack(spacing: 0) {
            Button("Smaller", systemImage: "minus") { Task { await model.adjust(scale: -0.15) } }
            Button("Larger", systemImage: "plus") { Task { await model.adjust(scale: 0.15) } }
            Button("Twist", systemImage: "rotate.right") { Task { await model.adjust(twist: .pi/6) } }
            Button("Move closer", systemImage: "square.2.layers.3d.top.filled") { Task { await model.adjust(depth: 0.44) } }
            Button("Move deeper", systemImage: "square.2.layers.3d.bottom.filled") { Task { await model.adjust(depth: -0.44) } }
        }
        .labelStyle(.iconOnly).buttonStyle(ToolButton())
        .background(cream, in: Capsule())
    }

    private var actions: some View {
        HStack {
            HStack(spacing: 0) {
                Button("Undo", systemImage: "arrow.uturn.backward") { Task { await model.undo() } }
                    .disabled(!model.canUndo)
                Button("Redo", systemImage: "arrow.uturn.forward") { Task { await model.redo() } }
                    .disabled(!model.canRedo)
                Divider().frame(height: 21)
                Button(model.selected == nil ? "Clear bouquet" : "Remove flower", systemImage: "trash") {
                    if model.selected == nil { confirmingClear = true }
                    else { Task { await model.removeSelected() } }
                }.foregroundStyle(rose).disabled(model.stems.isEmpty)
            }
            .background(cream, in: Capsule())
            Spacer()
            VStack(spacing: 1) {
                Text(model.selected == nil ? "Drag to rotate" : "Drag to move")
                    .font(.custom("DMSans-SemiBold", size: 13))
                if vaseReady && renderedIDs == model.recipe.stems.map(\.id) {
                    Text("\(model.recipe.stems.count) / \(PlacementSolver.limit)")
                        .font(.caption2.monospacedDigit()).accessibilityIdentifier("stemCount")
                } else { ProgressView().controlSize(.mini) }
            }
            Spacer()
            if model.selected == nil {
                Button("Surprise me", systemImage: "dice") { Task { await model.surprise() } }
                    .foregroundStyle(rose).background(cream, in: Circle())
            } else {
                Button("Done editing", systemImage: "checkmark") { model.selected = nil }
                    .foregroundStyle(.white).background(rose, in: Circle())
            }
        }
        .labelStyle(.iconOnly).buttonStyle(ToolButton())
        .padding(.horizontal, 14)
    }

    private func stage(height: Float, pixels: CGFloat) -> some View {
        RealityView { content in
            content.camera = .virtual
            content.add(scene.camera)
            content.add(scene.root)
            content.add(scene.floorRoot)
            try? await scene.installTable()
            scene.update(model, height: height)
        } update: { _ in
            scene.update(model, height: height)
        }
        .task(id: vesselID) {
            vaseReady = false
            do {
                try await scene.installVase(model.recipe.vase, ribbon: model.recipe.ribbon)
                scene.update(model, height: height)
                vaseReady = true
            } catch is CancellationError {
                return
            } catch { model.message = "Couldn’t load the vase." }
        }
        .task(id: model.recipe.stems.map(\.geometry)) {
            do {
                let stems = model.recipe.stems
                try await scene.reconcile(stems)
                scene.update(model, height: height)
                renderedIDs = stems.map(\.id)
            } catch is CancellationError {
                return
            } catch { model.message = "Couldn’t load the flower meshes." }
        }
        .gesture(DragGesture(minimumDistance: 0).targetedToAnyEntity()
            .onChanged { value in
                if value.entity.name == "vase" {
                    if startAngle == nil { startAngle = model.yaw }
                    model.yaw = (startAngle ?? 0) + Float(value.translation.width) * 0.009
                } else if let id = UUID(uuidString: value.entity.name) {
                    move(id, value.translation, height / Float(pixels), finished: false)
                }
            }
            .onEnded { value in
                if value.entity.name == "vase", abs(value.translation.width) < 4, abs(value.translation.height) < 4 {
                    shelf = .vases
                    folded = false
                    model.selected = nil
                }
                startAngle = nil
                if let id = UUID(uuidString: value.entity.name) {
                    move(id, value.translation, height / Float(pixels), finished: true)
                }
            })
        .simultaneousGesture(MagnifyGesture()
            .onChanged { value in
                if startZoom == nil { startZoom = model.zoom }
                model.zoom = min(3.5, max(1, (startZoom ?? 1) * Float(value.magnification)))
            }
            .onEnded { _ in startZoom = nil })
        .accessibilityLabel("Bouquet. Drag flowers to arrange, drag the vase to rotate, or pinch to zoom.")
    }

    private func move(_ id: UUID, _ translation: CGSize, _ units: Float, finished: Bool) {
        let dx = Float(translation.width) * units
        let delta = SIMD3(dx * cos(model.yaw), -Float(translation.height) * units, dx * sin(model.yaw))
        Task { await model.drag(id: id, translation: delta, finished: finished) }
    }
}

private struct ToolButton: ButtonStyle {
    @Environment(\.isEnabled) private var enabled
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.frame(width: 44, height: 44).opacity(!enabled ? 0.32 : configuration.isPressed ? 0.5 : 1)
    }
}

private struct GalleryView: View {
    let model: StudioModel
    @Environment(\.dismiss) private var dismiss
    @Query(sort: \SavedRevision.created, order: .reverse) private var records: [SavedRevision]

    var body: some View {
        NavigationStack {
            List {
                Button("New bouquet", systemImage: "plus") {
                    dismiss()
                    Task { await model.create() }
                }
                ForEach(Gallery.heads(records), id: \.revision) { bouquet in
                    Button {
                        dismiss()
                        Task { await model.open(bouquet) }
                    } label: {
                        VStack(alignment: .leading) {
                            Text(bouquet.title)
                            Text("\(bouquet.stems.count) stems · \(bouquet.revision.uuidString.prefix(6))")
                                .font(.caption).foregroundStyle(.secondary)
                        }
                    }
                }
            }
            .navigationTitle("Gallery")
            .toolbar { Button("Done") { dismiss() } }
        }
    }
}
