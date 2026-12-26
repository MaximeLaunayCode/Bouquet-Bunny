import WebKit
import WidgetKit

/// Keeps the widgets up to date: the game sends its plants when it saves, and a picture when a bouquet has changed.
final class WidgetUpdates: NSObject, WKScriptMessageHandler {
    static let name = "widgets"

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any] else { return }
        if let list = body["plants"] as? [[String: Any]] {
            let plants = list.compactMap { value -> WidgetStore.Plant? in
                guard let flower = value["flower"] as? String, let end = value["end"] as? Double, let time = value["time"] as? Double else { return nil }
                return .init(flower: flower, end: Date(timeIntervalSince1970: end / 1000), time: time / 1000)
            }
            if plants != WidgetStore.plants {
                WidgetStore.plants = plants
                WidgetCenter.shared.reloadTimelines(ofKind: WidgetStore.garden)
            }
        }
        if let text = body["photo"] as? String, let photo = Data(base64Encoded: text) {
            WidgetStore.photo = photo
            WidgetCenter.shared.reloadTimelines(ofKind: WidgetStore.bouquet)
        }
        if let gift = body["friend"] as? [String: String],
           let large = gift["large"].flatMap({ Data(base64Encoded: $0) }), let small = gift["small"].flatMap({ Data(base64Encoded: $0) }) {
            WidgetStore.gift = .init(large: large, small: small, text: gift["text"] ?? "", from: gift["from"] ?? "")
            WidgetCenter.shared.reloadTimelines(ofKind: WidgetStore.friend)
        }
    }
}
