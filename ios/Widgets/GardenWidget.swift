import SwiftUI
import WidgetKit

/// Three plants and how long each still needs.
struct GardenWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: WidgetStore.garden, provider: Provider()) { entry in
            GardenView(entry: entry).containerBackground(Color.paper, for: .widget).widgetURL(WidgetStore.greenhouse)
        }
        .configurationDisplayName("My garden")
        .description("What is growing, and when it blooms.")
        .supportedFamilies([.systemMedium])
        .contentMarginsDisabled()
    }

    struct Entry: TimelineEntry {
        let date: Date
        let plants: [WidgetStore.Plant]
    }

    struct Provider: TimelineProvider {
        func placeholder(in context: Context) -> Entry { sample }

        func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
            let plants = WidgetStore.plants
            completion(context.isPreview && plants.isEmpty ? sample : Entry(date: .now, plants: Self.choose(plants, at: .now)))
        }

        func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
            let plants = WidgetStore.plants
            let entries = Self.moments(for: plants, from: .now).map { Entry(date: $0, plants: Self.choose(plants, at: $0)) }
            // With everything in bloom, nothing changes until somebody plays. Otherwise carry on where this plan ends.
            completion(Timeline(entries: entries, policy: plants.contains { $0.end > entries.last!.date } ? .atEnd : .never))
        }

        private var sample: Entry {
            let now = Date.now
            return Entry(date: now, plants: [
                .init(flower: "rose", end: now, time: 1200),
                .init(flower: "peony", end: now + 24 * 60, time: 3600),
                .init(flower: "sunflower", end: now + 70 * 60, time: 6000)
            ])
        }

        /// One that is ready if there is any, then those that bloom next. Different flowers come before several of the same.
        static func choose(_ plants: [WidgetStore.Plant], at date: Date) -> [WidgetStore.Plant] {
            func varied(_ list: [WidgetStore.Plant]) -> [WidgetStore.Plant] {
                var seen = Set<String>()
                let sorted = list.sorted { $0.end < $1.end }
                let first = sorted.filter { seen.insert($0.flower).inserted }
                var rest = sorted
                for plant in first { if let i = rest.firstIndex(of: plant) { rest.remove(at: i) } }
                return first + rest
            }
            let ready = varied(plants.filter { $0.isReady(at: date) }), growing = varied(plants.filter { !$0.isReady(at: date) })
            let picked = min(ready.count, max(1, 3 - growing.count))
            return Array(ready.prefix(picked)) + growing.prefix(3 - picked).sorted { $0.end < $1.end }
        }

        /// The moments at which something on the widget changes: every minute in a plant's last hour, every ten before that.
        static func moments(for plants: [WidgetStore.Plant], from now: Date) -> [Date] {
            var all: Set<Date> = [now]
            for plant in plants where plant.end > now {
                let left = plant.end.timeIntervalSince(now)
                for minute in stride(from: 0.0, through: 59, by: 1) where minute * 60 < left { all.insert(plant.end - minute * 60) }
                for minute in stride(from: 60.0, through: 1200, by: 10) where minute * 60 < left { all.insert(plant.end - minute * 60) }
            }
            // Several plants change at slightly different seconds. Five seconds apart is close enough, except when one blooms.
            let blooms = Set(plants.map(\.end))
            var kept: [Date] = []
            for date in all.sorted() where kept.isEmpty || blooms.contains(date) || date.timeIntervalSince(kept.last!) >= 5 { kept.append(date) }
            return Array(kept.prefix(150))
        }
    }
}

private struct GardenView: View {
    let entry: GardenWidget.Entry

    var body: some View {
        if entry.plants.isEmpty {
            HStack(spacing: 22) {
                Pot(flower: nil).scaleEffect(1.7)
                Text("Nothing is growing.\nTime to sow something?").font(.hand(20))
            }
            .foregroundStyle(Color.ink)
        } else {
            HStack(alignment: .bottom, spacing: 0) {
                ForEach(Array(entry.plants.enumerated()), id: \.offset) { _, plant in
                    PlantView(plant: plant, date: entry.date).frame(maxWidth: .infinity)
                }
            }
            .padding(.horizontal, 12)
            .foregroundStyle(Color.ink)
        }
    }
}

private struct PlantView: View {
    let plant: WidgetStore.Plant
    let date: Date

    var body: some View {
        VStack(spacing: 5) {
            Pot(flower: plant.flower)
            Text(label).font(.hand(19)).lineLimit(1).minimumScaleFactor(0.8)
            Capsule().fill(Color.track).frame(width: 88, height: 7)
                .overlay(alignment: .leading) { Capsule().fill(Color.rose).frame(width: max(7, 88 * plant.growth(at: date)), height: 7).widgetAccentable() }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(plant.flower), \(label)")
    }

    private var label: String {
        let minutes = Int((plant.end.timeIntervalSince(date) / 60).rounded(.up))
        if minutes <= 0 { return "Ready" }
        if minutes < 60 { return "\(minutes) min" }
        let tens = Int((Double(minutes) / 10).rounded(.up)) * 10 // changes every ten minutes
        return tens % 60 == 0 ? "\(tens / 60) h" : "\(tens / 60) h \(tens % 60)"
    }
}

/// The game's own sticker of a flower, standing in a clay pot.
private struct Pot: View {
    let flower: String?

    var body: some View {
        ZStack(alignment: .bottom) {
            if let flower, let file = Bundle.main.url(forResource: "i-\(flower)", withExtension: "webp", subdirectory: "ui"), let sticker = UIImage(contentsOfFile: file.path) {
                Image(uiImage: sticker).resizable().inFullColour().frame(width: 104, height: 104).offset(y: -14)
            }
            VStack(spacing: 0) {
                RoundedRectangle(cornerRadius: 4).fill(Color.rim).frame(width: 42, height: 11)
                Sides().fill(Color.clay).frame(width: 36, height: 22)
            }
        }
        .frame(width: flower == nil ? 64 : 84, height: flower == nil ? 34 : 100, alignment: .bottom)
    }

    private struct Sides: Shape {
        func path(in r: CGRect) -> Path {
            Path { p in
                p.move(to: CGPoint(x: r.minX, y: r.minY)); p.addLine(to: CGPoint(x: r.maxX, y: r.minY))
                p.addLine(to: CGPoint(x: r.maxX - 5, y: r.maxY)); p.addLine(to: CGPoint(x: r.minX + 5, y: r.maxY)); p.closeSubpath()
            }
        }
    }
}

private extension Font {
    static func hand(_ size: CGFloat) -> Font { .custom("PatrickHand-Regular", size: size) }
}
