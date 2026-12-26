import LinkPresentation
import MessageUI
import UIKit
import WebKit

/// Sends a bouquet to a friend: in Messages as a picture that opens in the app, or as just the picture through any other app.
final class Post: NSObject, WKScriptMessageHandler, MFMessageComposeViewControllerDelegate {
    static let name = "post"
    private static let limit = 100_000 // bytes. The fullest vase needs about a tenth of this.

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: String], let text = body["file"], let view = message.webView, var top = view.window?.rootViewController else { return }
        let from = (body["from"] ?? "").components(separatedBy: CharacterSet(charactersIn: "/:\\").union(.controlCharacters)).joined(separator: " ")
        let title = from.isEmpty ? "A bouquet for you" : "A bouquet from \(from)"
        while let next = top.presentedViewController { top = next }
        let photo = body["photo"].flatMap { Data(base64Encoded: $0) } ?? Data()
        let sent = WidgetStore.Sent(text: text, title: title, photo: photo)
        WidgetStore.sent = sent
        if body["way"] == "share", let picture = UIImage(data: photo) { return share(Parcel(item: picture, title: title, photo: picture), from: view, on: top) }
        // Without Messages, or with a drawing too large for it, the bouquet goes as a file.
        if MFMessageComposeViewController.canSendText(), let message = Bubble.message(for: sent) {
            let composer = MFMessageComposeViewController()
            composer.message = message
            composer.messageComposeDelegate = self
            return top.present(composer, animated: true)
        }

        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let file = folder.appendingPathComponent("\(title).bouquet")
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            try Data(text.utf8).write(to: file)
        } catch { return }

        share(Parcel(item: file, title: title, photo: UIImage(data: photo)), from: view, on: top) { try? FileManager.default.removeItem(at: folder) }
    }

    private func share(_ parcel: Parcel, from view: UIView, on top: UIViewController, done: @escaping () -> Void = {}) {
        let sheet = UIActivityViewController(activityItems: [parcel], applicationActivities: nil)
        view.isUserInteractionEnabled = false // the tap that closes the sheet would reach the game as well
        sheet.completionWithItemsHandler = { _, _, _, _ in
            done()
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { view.isUserInteractionEnabled = true }
        }
        // On an iPad the sheet has to point at something.
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        sheet.popoverPresentationController?.permittedArrowDirections = []
        top.present(sheet, animated: true)
    }

    func messageComposeViewController(_ controller: MFMessageComposeViewController, didFinishWith result: MessageComposeResult) { controller.dismiss(animated: true) }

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

/// The picture or the file, with a title and a picture for the top of the share sheet.
private final class Parcel: NSObject, UIActivityItemSource {
    private let item: Any, title: String, photo: UIImage?

    init(item: Any, title: String, photo: UIImage?) {
        self.item = item
        self.title = title
        self.photo = photo
    }

    func activityViewControllerPlaceholderItem(_ controller: UIActivityViewController) -> Any { item }
    func activityViewController(_ controller: UIActivityViewController, itemForActivityType type: UIActivity.ActivityType?) -> Any? { item }
    func activityViewController(_ controller: UIActivityViewController, subjectForActivityType type: UIActivity.ActivityType?) -> String { title }
    func activityViewControllerLinkMetadata(_ controller: UIActivityViewController) -> LPLinkMetadata? {
        let data = LPLinkMetadata()
        data.title = title
        if let photo { data.iconProvider = NSItemProvider(object: photo) }
        return data
    }
}
