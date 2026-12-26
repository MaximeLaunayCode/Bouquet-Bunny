import SwiftUI

@main
struct BouquetBunnyApp: App {
    @State private var visit: Visit?

    var body: some Scene {
        WindowGroup {
            GameView(visit: visit)
                .ignoresSafeArea()
                .background(Color("Launch").ignoresSafeArea())
                .onOpenURL { if let next = Visit($0) { visit = next } }
        }
    }
}

/// Someone came in through a widget or a friend's bouquet: which of the game's functions to call, and with what.
struct Visit: Equatable {
    let id = UUID() // the same bouquet can be opened twice
    let function: String, text: String

    init?(_ url: URL) {
        if url == WidgetStore.greenhouse {
            (function, text) = ("openGreenhouse", "")
        } else if url == WidgetStore.friendsBouquet {
            (function, text) = ("openFriend", "")
        } else if url == WidgetStore.arrival {
            (function, text) = ("openBouquet", WidgetStore.parcel ?? "")
        } else if url.isFileURL {
            (function, text) = ("openBouquet", Post.open(url)) // the game tells when it cannot read it
        } else {
            return nil
        }
    }
}
