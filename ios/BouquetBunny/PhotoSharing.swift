import UIKit
import WebKit

/// Opens the iPhone's own share sheet when the game shares a photo of a bouquet.
final class PhotoSharing: NSObject, WKScriptMessageHandlerWithReply {
    static let name = "sharePhoto"

    /// The game already calls the browser's share function. In the app, that call comes here.
    static let script = """
    navigator.canShare = data => !!data?.files?.length;
    navigator.share = async ({ files: [file] }) => {
      const address = await new Promise((done, fail) => {
        const reader = new FileReader(); reader.onload = () => done(reader.result); reader.onerror = () => fail(reader.error); reader.readAsDataURL(file);
      });
      const shared = await webkit.messageHandlers.\(name).postMessage(address.split(',')[1]);
      if (!shared) throw new DOMException('Closed without sharing', 'AbortError');
      return shared; // what was chosen, so that the game can say whether the photo was saved or shared
    };
    """

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping @MainActor @Sendable (Any?, String?) -> Void) {
        guard let text = message.body as? String, let data = Data(base64Encoded: text), let photo = UIImage(data: data),
              let view = message.webView, var top = view.window?.rootViewController else {
            return replyHandler(nil, "This photo could not be opened")
        }
        while let next = top.presentedViewController { top = next }
        let sheet = UIActivityViewController(activityItems: [photo], applicationActivities: nil)
        sheet.completionWithItemsHandler = { activity, finished, _, error in
            if let error { replyHandler(nil, error.localizedDescription) } else { replyHandler(finished ? (activity?.rawValue ?? "shared") : nil, nil) }
        }
        // On an iPad the sheet has to point at something.
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        sheet.popoverPresentationController?.permittedArrowDirections = []
        top.present(sheet, animated: true)
    }
}
