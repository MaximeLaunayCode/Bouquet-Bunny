import UniformTypeIdentifiers
import WebKit

/// Serves the game's own files from the app, so it plays without a connection.
/// The game is made of JavaScript modules, which a web view refuses to load from file addresses.
final class GameFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "bouquetbunny"
    static let start = URL(string: "\(scheme)://game/index.html")!

    private let root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL

    func webView(_ webView: WKWebView, start task: any WKURLSchemeTask) {
        guard let url = task.request.url else { return task.didFailWithError(URLError(.badURL)) }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: [
            "Content-Type": type(of: file),
            "Content-Length": String(data.count),
            "Cache-Control": "no-cache" // an app update must never play old files
        ])!
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    // Every file is answered at once, so there is never a load left to stop.
    func webView(_ webView: WKWebView, stop task: any WKURLSchemeTask) {}

    private func type(of file: URL) -> String {
        switch file.pathExtension {
        case "html": "text/html; charset=utf-8"
        case "js": "text/javascript; charset=utf-8"
        case "css": "text/css; charset=utf-8"
        case "woff2": "font/woff2"
        default: UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        }
    }
}
