import Messages
import UIKit

/// A bouquet as a message: a picture in the chat that carries the bouquet itself in its address.
enum Bubble {
    /// Only Bouquet Bunny reads the part after the #. A Mac opens the address in a browser, where the game can be played.
    private static let page = "https://claude.ai/artifact/Vi32fiNgi4AREyRVrEHNLa"
    private static let longest = 5000 // characters, a limit set by Messages

    /// Nothing when the bouquet and its drawing are too large for a message.
    static func message(for sent: WidgetStore.Sent) -> MSMessage? {
        guard let small = try? (Data(sent.text.utf8) as NSData).compressed(using: .zlib) as Data else { return nil }
        let code = small.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
        guard page.count + 1 + code.count <= longest, let url = URL(string: "\(page)#\(code)") else { return nil }
        let layout = MSMessageTemplateLayout()
        layout.image = UIImage(data: sent.photo)
        layout.caption = sent.title
        layout.subcaption = "Tap to open it"
        let message = MSMessage()
        message.layout = layout
        message.url = url
        message.summaryText = sent.title
        message.accessibilityLabel = sent.title
        return message
    }

    static func text(in message: MSMessage) -> String? {
        guard var code = message.url?.fragment else { return nil }
        code = code.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
        code += String(repeating: "=", count: (4 - code.count % 4) % 4)
        guard let small = Data(base64Encoded: code), small.count <= longest, let data = try? (small as NSData).decompressed(using: .zlib) as Data else { return nil }
        return String(data: data, encoding: .utf8)
    }
}
