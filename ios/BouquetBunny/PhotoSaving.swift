import Photos
import WebKit

/// Puts a photo of a bouquet into the iPhone's own photos, and tells the game whether that worked.
final class PhotoSaving: NSObject, WKScriptMessageHandlerWithReply {
    static let name = "savePhoto"

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        guard let text = message.body as? String, let photo = Data(base64Encoded: text) else { return (false, nil) }
        return (await Self.save(photo), nil)
    }

    private nonisolated static func save(_ photo: Data) async -> Bool {
        guard await PHPhotoLibrary.requestAuthorization(for: .addOnly) == .authorized else { return false }
        do {
            try await PHPhotoLibrary.shared().performChanges { PHAssetCreationRequest.forAsset().addResource(with: .photo, data: photo, options: nil) }
            return true
        } catch { return false }
    }
}
