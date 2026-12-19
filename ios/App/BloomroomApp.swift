import SwiftUI

@main
struct BloomroomApp: App {
    @State private var studio: StudioModel?
    @State private var failed = false

    var body: some Scene {
        WindowGroup {
            Group {
                if let studio {
                    StudioView(model: studio)
                        .modelContainer(studio.gallery.container)
                } else if failed {
                    ContentUnavailableView {
                        Label("Can’t open your gallery", systemImage: "externaldrive.badge.exclamationmark")
                    } description: {
                        Text("Your saved recipes haven’t been changed.")
                    } actions: {
                        Button("Try again") { load() }
                    }
                } else {
                    ProgressView().task { load() }
                }
            }
            .preferredColorScheme(.light)
        }
    }

    private func load() {
        do {
            let gallery = try Gallery()
            studio = try StudioModel(gallery: gallery)
        } catch {
            failed = true
        }
    }
}
