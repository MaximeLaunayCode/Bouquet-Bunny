import Messages
import SwiftUI

/// Bouquet Bunny inside Messages. A tap on a bouquet goes straight on to the app, which has the flowers.
final class BouquetMessages: MSMessagesAppViewController {
    override func willBecomeActive(with conversation: MSConversation) {
        super.willBecomeActive(with: conversation)
        if let message = conversation.selectedMessage { open(message) } else { offer() }
    }

    override func didSelect(_ message: MSMessage, conversation: MSConversation) {
        super.didSelect(message, conversation: conversation)
        open(message)
    }

    private func open(_ message: MSMessage) {
        WidgetStore.parcel = Bubble.text(in: message) ?? "" // the game tells when it cannot read it
        show(Page(photo: nil, words: "A bouquet for you", button: "Open the bouquet") { [weak self] in self?.goToApp(WidgetStore.arrival) })
        goToApp(WidgetStore.arrival)
    }

    /// Opened from the row of apps: the last bouquet can be added to this chat.
    private func offer() {
        if let sent = WidgetStore.sent, let message = Bubble.message(for: sent) {
            show(Page(photo: UIImage(data: sent.photo), words: "Your last bouquet", button: "Add to the chat") { [weak self] in
                self?.activeConversation?.insert(message)
                self?.dismiss()
            })
        } else {
            show(Page(photo: nil, words: "Make a bouquet, then tap Send in its menu", button: "Open Bouquet Bunny") { [weak self] in self?.goToApp(WidgetStore.table) })
        }
    }

    private func goToApp(_ url: URL) { extensionContext?.open(url) }

    private func show(_ page: Page) {
        for child in children {
            child.willMove(toParent: nil)
            child.view.removeFromSuperview()
            child.removeFromParent()
        }
        let host = UIHostingController(rootView: page)
        addChild(host)
        host.safeAreaRegions = .container // a keyboard that is still closing must not push the page up
        host.view.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(host.view)
        NSLayoutConstraint.activate([
            host.view.topAnchor.constraint(equalTo: view.topAnchor), host.view.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            host.view.leadingAnchor.constraint(equalTo: view.leadingAnchor), host.view.trailingAnchor.constraint(equalTo: view.trailingAnchor),
        ])
        host.didMove(toParent: self)
    }
}

private struct Page: View {
    let photo: UIImage?
    let words: String, button: String
    let action: () -> Void

    var body: some View {
        VStack(spacing: 14) {
            if let photo { Image(uiImage: photo).resizable().scaledToFit().clipShape(.rect(cornerRadius: 16)).frame(maxHeight: 260) }
            Text(words).font(.title3.weight(.medium)).multilineTextAlignment(.center)
            Button(action: action) { Text(button).foregroundStyle(Color(red: 1, green: 0.98, blue: 0.94)) }.buttonStyle(.borderedProminent).buttonBorderShape(.capsule).controlSize(.large).tint(Color(red: 0.81, green: 0.34, blue: 0.42))
        }
        .foregroundStyle(Color(red: 0.34, green: 0.22, blue: 0.18))
        .padding(20)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(red: 1, green: 0.98, blue: 0.94))
    }
}
