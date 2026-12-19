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
    @State private var startZoom: Float?
    private let cream = Color(red: 1, green: 0.98, blue: 0.94)
    private let rose = Color(red: 0.85, green: 0.36, blue: 0.45)

    var body: some View {
        VStack(spacing: 10) {
            HStack {
                Image(systemName: "camera.macro").foregroundStyle(rose)
                Text("Bloomroom").font(.system(.title, design: .serif).bold())
                Spacer()
                Button("Gallery", systemImage: "photo.on.rectangle.angled") {
                    galleryVisible = true
                }
                .labelStyle(.iconOnly)
                .frame(width: 44, height: 44)
                .background(cream, in: Circle())
            }
            .padding(.horizontal)
            GeometryReader { proxy in
                let height = max(8, 7.7 * Float(proxy.size.height / max(1, proxy.size.width))) / model.zoom
                let unit = proxy.size.height / CGFloat(height)
                stage(height: height, pixels: max(1, proxy.size.height))
                    .background {
                        Ellipse()
                            .fill(.brown.opacity(0.42))
                            .frame(width: unit * 2.3, height: unit * 0.42)
                            .blur(radius: 0.12 * unit)
                            .offset(y: unit * 3.55)
                    }
                    .clipped()
            }
            HStack {
                HStack(spacing: 0) {
                    Button("Undo", systemImage: "arrow.uturn.backward") { Task { await model.undo() } }
                        .disabled(!model.canUndo)
                    Button("Redo", systemImage: "arrow.uturn.forward") { Task { await model.redo() } }
                        .disabled(!model.canRedo)
                    Button("Remove flower", systemImage: "trash") { Task { await model.removeSelected() } }
                        .disabled(model.selected == nil)
                }
                .labelStyle(.iconOnly)
                .buttonStyle(ToolButton())
                .background(cream, in: Capsule())
                Spacer()
                Button(model.zoom.formatted(.percent.precision(.fractionLength(0)))) { model.zoom = 1 }
                    .font(.subheadline.monospacedDigit().bold())
                    .padding(.horizontal).frame(height: 44)
                    .background(cream, in: Capsule())
                    .accessibilityLabel("Reset zoom")
            }
            .padding(.horizontal)
            VStack(spacing: 6) {
                HStack {
                    Text("Flowers").font(.headline)
                    Spacer()
                    if vaseReady && renderedIDs == model.recipe.stems.map(\.id) {
                        Text("\(model.recipe.stems.count) / \(PlacementSolver.limit)")
                            .font(.caption.monospacedDigit())
                            .accessibilityIdentifier("stemCount")
                    } else {
                        ProgressView().controlSize(.small).accessibilityLabel("Arranging flowers")
                    }
                }
                HStack {
                    ForEach(Species.allCases, id: \.self) { species in
                        Button {
                            Task { await model.add(species) }
                        } label: {
                            VStack(spacing: 0) {
                                artwork(species.rawValue).scaledToFit().frame(height: 56)
                                Text(species.rawValue.capitalized).font(.caption.bold())
                            }
                            .frame(maxWidth: .infinity).padding(.vertical, 6)
                            .background(.white.opacity(0.75), in: RoundedRectangle(cornerRadius: 16))
                        }
                        .accessibilityLabel("Add " + species.rawValue)
                        .accessibilityIdentifier("add-" + species.rawValue)
                    }
                }
            }
            .padding(14)
            .background(cream, in: RoundedRectangle(cornerRadius: 26))
            .padding(.horizontal)
            .padding(.bottom, 4)
        }
        .buttonStyle(.plain)
        .foregroundStyle(Color(red: 0.34, green: 0.22, blue: 0.18))
        .disabled(model.saving)
        .background {
            GeometryReader { proxy in
                artwork("shop").scaledToFill()
                    .frame(width: proxy.size.width, height: proxy.size.height)
                    .clipped().overlay(cream.opacity(0.15))
            }
            .background(cream).ignoresSafeArea()
        }
        .task { await model.open(model.recipe) }
        .sheet(isPresented: $galleryVisible) { GalleryView(model: model) }
        .alert("Bloomroom", isPresented: Binding(get: { model.message != nil }, set: { _ in model.message = nil })) {
            Button("OK") { model.message = nil }
        } message: { Text(model.message ?? "") }
    }

    private func artwork(_ name: String) -> Image {
        Image(uiImage: UIImage(named: name + ".webp") ?? UIImage()).resizable()
    }

    private func stage(height: Float, pixels: CGFloat) -> some View {
        RealityView { content in
            content.camera = .virtual
            content.add(scene.camera)
            content.add(scene.root)
            do {
                try await scene.installVase()
                vaseReady = true
            } catch { model.message = "Couldn’t load the vase." }
        } update: { _ in
            scene.update(model, height: height)
        }
        .task(id: model.recipe.stems.map(\.id)) {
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
                    model.yaw = (startAngle ?? 0) + Float(value.translation.width) * 0.012
                } else if let id = UUID(uuidString: value.entity.name) {
                    move(id, value.translation, height / Float(pixels), finished: false)
                }
            }
            .onEnded { value in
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
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.frame(width: 44, height: 44).opacity(configuration.isPressed ? 0.5 : 1)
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
