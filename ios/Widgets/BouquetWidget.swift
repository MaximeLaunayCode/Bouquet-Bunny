import SwiftUI
import WidgetKit

/// The last bouquet, like a photo.
struct BouquetWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: WidgetStore.bouquet, provider: Provider()) { entry in
            Color.clear.containerBackground(for: .widget) {
                if let photo = entry.photo {
                    Image(uiImage: photo).resizable().inFullColour().scaledToFill()
                }
            }
            .accessibilityLabel("Your last bouquet")
        }
        .configurationDisplayName("My bouquet")
        .description("The last bouquet you made.")
        .supportedFamilies([.systemSmall, .systemLarge])
        .contentMarginsDisabled()
    }

    struct Entry: TimelineEntry {
        let date: Date
        let photo: UIImage?
    }

    struct Provider: TimelineProvider {
        private var sample: UIImage? { UIImage(named: "sample.jpg") }

        func placeholder(in context: Context) -> Entry { Entry(date: .now, photo: sample) }

        func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) { completion(latest) }

        // The app asks for a new picture itself when a bouquet has changed.
        func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
            completion(Timeline(entries: [latest], policy: .never))
        }

        private var latest: Entry { Entry(date: .now, photo: WidgetStore.photo.flatMap(UIImage.init(data:)) ?? sample) }
    }
}
