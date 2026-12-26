import Foundation

/// What the app, its widgets and its part in Messages leave for each other, in a folder they can all read. The game itself runs only in the app.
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
    static let arrival = URL(string: "bouquetbunny://parcel")! // a bouquet was tapped in Messages
    static let table = URL(string: "bouquetbunny://table")! // just the app, as it was left
    static let garden = "MyGarden", bouquet = "MyBouquet", friend = "FromAFriend" // the widgets' kinds

    private static let folder = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: "group.com.maximelaunay.bouquetbunny")
    private static var plantsFile: URL? { folder?.appendingPathComponent("plants.json") }
    private static var photoFile: URL? { folder?.appendingPathComponent("bouquet.jpg") }
    private static var giftFile: URL? { folder?.appendingPathComponent("friend.plist") }
    private static var parcelFile: URL? { folder?.appendingPathComponent("parcel.json") }
    private static var sentFile: URL? { folder?.appendingPathComponent("sent.plist") }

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

    /// The bouquet that was tapped in Messages, on its way into the app.
    static var parcel: String? {
        get { parcelFile.flatMap { try? String(contentsOf: $0, encoding: .utf8) } }
        set { if let file = parcelFile, let newValue { try? Data(newValue.utf8).write(to: file, options: .atomic) } }
    }

    /// The last bouquet that was sent, so that it can also be added from inside Messages.
    struct Sent: Codable {
        let text: String, title: String
        let photo: Data
    }

    static var sent: Sent? {
        get { sentFile.flatMap { try? Data(contentsOf: $0) }.flatMap { try? PropertyListDecoder().decode(Sent.self, from: $0) } }
        set {
            let encoder = PropertyListEncoder()
            encoder.outputFormat = .binary
            if let file = sentFile, let newValue, let data = try? encoder.encode(newValue) { try? data.write(to: file, options: .atomic) }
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
