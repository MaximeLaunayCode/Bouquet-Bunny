import LinkPresentation
import UIKit
import WebKit

/// Sends a bouquet to a friend: a small file, through whichever app the player picks in the share sheet.
final class Post: NSObject, WKScriptMessageHandler {
    static let name = "post"
    private static let limit = 100_000 // bytes. The fullest vase needs about a tenth of this.

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: String], let text = body["file"], let view = message.webView, var top = view.window?.rootViewController else { return }
        let from = (body["from"] ?? "").components(separatedBy: CharacterSet(charactersIn: "/:\\").union(.controlCharacters)).joined(separator: " ")
        let title = from.isEmpty ? "A bouquet for you" : "A bouquet from \(from)"
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let file = folder.appendingPathComponent("\(title).bouquet")
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            try Data(text.utf8).write(to: file)
        } catch { return }

        while let next = top.presentedViewController { top = next }
        let sheet = UIActivityViewController(activityItems: [Parcel(file: file, title: title)], applicationActivities: nil)
        sheet.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: folder) }
        // On an iPad the sheet has to point at something.
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        sheet.popoverPresentationController?.permittedArrowDirections = []
        top.present(sheet, animated: true)
    }

    /// Reads a bouquet that was opened in the app. Files from other apps arrive as copies in the inbox, which are cleared away afterwards.
    static func open(_ url: URL) -> String {
        let guarded = url.startAccessingSecurityScopedResource()
        defer {
            if guarded { url.stopAccessingSecurityScopedResource() }
            if url.deletingLastPathComponent().lastPathComponent == "Inbox" { try? FileManager.default.removeItem(at: url) }
        }
        guard let size = try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize, size <= limit, let data = try? Data(contentsOf: url) else { return "" }
        return String(data: data, encoding: .utf8) ?? ""
    }
}

/// The file, with a title for the top of the share sheet.
private final class Parcel: NSObject, UIActivityItemSource {
    private let file: URL, title: String

    init(file: URL, title: String) {
        self.file = file
        self.title = title
    }

    func activityViewControllerPlaceholderItem(_ controller: UIActivityViewController) -> Any { file }
    func activityViewController(_ controller: UIActivityViewController, itemForActivityType type: UIActivity.ActivityType?) -> Any? { file }
    func activityViewController(_ controller: UIActivityViewController, subjectForActivityType type: UIActivity.ActivityType?) -> String { title }
    func activityViewControllerLinkMetadata(_ controller: UIActivityViewController) -> LPLinkMetadata? {
        let data = LPLinkMetadata()
        data.title = title
        if let icon = Bundle.main.resourceURL?.appendingPathComponent("web/assets/icon-180.png") { data.iconProvider = NSItemProvider(contentsOf: icon) }
        return data
    }
}
