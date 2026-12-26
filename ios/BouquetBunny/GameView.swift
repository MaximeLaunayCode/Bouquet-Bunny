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
        context.coordinator.followKeyboard(in: view)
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
        private weak var page: WKWebView?
        private var opening: Task<Void, any Error>?

        /// iOS would push the whole page up behind the keyboard. The game is told how high the keyboard is instead, and moves only what is needed.
        func followKeyboard(in view: WKWebView) {
            for name in [UIResponder.keyboardWillShowNotification, UIResponder.keyboardWillHideNotification, UIResponder.keyboardWillChangeFrameNotification, UIResponder.keyboardDidChangeFrameNotification] {
                NotificationCenter.default.removeObserver(view, name: name, object: nil)
            }
            NotificationCenter.default.addObserver(self, selector: #selector(keyboardMoved), name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
            page = view
        }

        @objc private func keyboardMoved(_ notice: Notification) {
            guard let page, let window = page.window, let frame = notice.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect else { return }
            let height = max(0, page.bounds.maxY - page.convert(window.convert(frame, from: window.screen.coordinateSpace), from: window).minY)
            page.callAsyncJavaScript("window.keyboard?.(height)", arguments: ["height": Double(height)], in: nil, in: .page)
        }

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
