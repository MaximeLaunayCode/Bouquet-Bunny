import Foundation

/// What the app leaves for its widgets, in a folder both can read. The game itself cannot run inside a widget.
enum WidgetStore {
    struct Plant: Codable, Equatable {
        let flower: String
        let end: Date
        let time: TimeInterval

        func growth(at date: Date) -> Double { time > 0 ? min(1, max(0, 1 - end.timeIntervalSince(date) / time)) : 1 }
        func isReady(at date: Date) -> Bool { end <= date }
    }

    static let greenhouse = URL(string: "bouquetbunny://greenhouse")! // where a tap on the garden widget leads
    static let friendsBouquet = URL(string: "bouquetbunny://friend")! // and one on the widget from a friend
    static let garden = "MyGarden", bouquet = "MyBouquet", friend = "FromAFriend" // the widgets' kinds

    private static let folder = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.com.maximelaunay.bouquetbunny")
    private static var plantsFile: URL? { folder?.appendingPathComponent("plants.json") }
    private static var photoFile: URL? { folder?.appendingPathComponent("bouquet.jpg") }
    private static var giftFile: URL? { folder?.appendingPathComponent("friend.plist") }

    /// A bouquet from a friend. The game has already drawn the card or the name into its pictures.
    struct Gift: Codable {
        let large: Data, small: Data
        let text: String, from: String
    }

    static var gift: Gift? {
        get { giftFile.flatMap { try? Data(contentsOf: $0) }.flatMap { try? PropertyListDecoder().decode(Gift.self, from: $0) } }
        set {
            let encoder = PropertyListEncoder()
            encoder.outputFormat = .binary
            if let file = giftFile, let newValue, let data = try? encoder.encode(newValue) { try? data.write(to: file, options: .atomic) }
        }
    }

    static var plants: [Plant] {
        get { plantsFile.flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode([Plant].self, from: $0) } ?? [] }
        set { if let file = plantsFile, let data = try? JSONEncoder().encode(newValue) { try? data.write(to: file, options: .atomic) } }
    }

    static var photo: Data? {
        get { photoFile.flatMap { try? Data(contentsOf: $0) } }
        set { if let file = photoFile, let newValue { try? newValue.write(to: file, options: .atomic) } }
    }
}
