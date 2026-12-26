import SwiftUI
import WebKit

struct GameView: UIViewRepresentable {
    let visit: Visit?

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let setup = WKWebViewConfiguration()
        setup.setURLSchemeHandler(GameFiles(), forURLScheme: GameFiles.scheme)
        setup.mediaTypesRequiringUserActionForPlayback = []
        setup.allowsInlineMediaPlayback = true
        setup.userContentController.addUserScript(WKUserScript(source: PhotoSharing.script, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        setup.userContentController.addScriptMessageHandler(PhotoSharing(), contentWorld: .page, name: PhotoSharing.name)
        setup.userContentController.add(Notices(), name: Notices.name)
        setup.userContentController.add(WidgetUpdates(), name: WidgetUpdates.name)
        setup.userContentController.add(Post(), name: Post.name)

        let view = WKWebView(frame: .zero, configuration: setup)
        view.navigationDelegate = context.coordinator
        view.isOpaque = false // the launch colour shows until the game has drawn
        view.backgroundColor = .clear
        view.scrollView.backgroundColor = .clear
        view.scrollView.isScrollEnabled = false
        view.scrollView.contentInsetAdjustmentBehavior = .never // the game keeps clear of the notch itself
        view.allowsLinkPreview = false
        #if DEBUG
        view.isInspectable = true
        #endif
        view.load(URLRequest(url: GameFiles.start))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {
        guard let visit, visit != context.coordinator.visit else { return }
        context.coordinator.visit = visit
        context.coordinator.receive(visit, in: view)
    }

    @MainActor
    final class Coordinator: NSObject, WKNavigationDelegate {
        var visit: Visit?
        private var opening: Task<Void, any Error>?

        /// The game may still be starting, so this asks until it answers.
        func receive(_ visit: Visit, in view: WKWebView) {
            opening?.cancel()
            opening = Task { [weak view] in
                for _ in 0..<60 where !Task.isCancelled {
                    // What a friend sent is handed over as a value and never becomes part of the script.
                    let done = try? await view?.callAsyncJavaScript("return window[name]?.(text) ?? false", arguments: ["name": visit.function, "text": visit.text], contentWorld: .page)
                    if done as? Bool == true { return }
                    try await Task.sleep(for: .milliseconds(500))
                }
            }
        }

        // iOS may close the page to free memory while the app is in the background. The game saves as it goes, so it can start again.
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            webView.load(URLRequest(url: GameFiles.start))
        }
    }
}
