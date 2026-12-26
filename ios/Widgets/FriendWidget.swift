import SwiftUI
import WidgetKit

/// The last bouquet a friend sent, with its card.
struct FriendWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: WidgetStore.friend, provider: Provider()) { entry in
            FriendView(entry: entry).widgetURL(WidgetStore.friendsBouquet)
        }
        .configurationDisplayName("From a friend")
        .description("The last bouquet a friend sent you.")
        .supportedFamilies([.systemSmall, .systemLarge])
        .contentMarginsDisabled()
    }

    struct Entry: TimelineEntry {
        let date: Date
        let photo: UIImage?
        let label: String
    }

    struct Provider: TimelineProvider {
        func placeholder(in context: Context) -> Entry { Entry(date: .now, photo: nil, label: "") }

        func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) { completion(latest(context)) }

        // The app asks for a new picture itself when a bouquet has arrived.
        func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
            completion(Timeline(entries: [latest(context)], policy: .never))
        }

        private func latest(_ context: Context) -> Entry {
            guard let gift = WidgetStore.gift else { return placeholder(in: context) }
            return Entry(date: .now, photo: UIImage(data: context.family == .systemLarge ? gift.large : gift.small), label: "A bouquet from \(gift.from). \(gift.text)")
        }
    }
}

private struct FriendView: View {
    let entry: FriendWidget.Entry

    var body: some View {
        if let photo = entry.photo {
            Color.clear
                .containerBackground(for: .widget) { Image(uiImage: photo).resizable().inFullColour().scaledToFill() }
                .accessibilityLabel(entry.label)
        } else {
            VStack(spacing: 8) {
                Image(systemName: "envelope").font(.system(size: 34)).foregroundStyle(Color.rose)
                Text("A friend's bouquet will stand here").font(.custom("PatrickHand-Regular", size: 18)).multilineTextAlignment(.center).foregroundStyle(Color.ink)
            }
            .padding(16)
            .containerBackground(Color.paper, for: .widget)
        }
    }
}
