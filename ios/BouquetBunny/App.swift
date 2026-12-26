import SwiftUI

@main
struct BouquetBunnyApp: App {
    @State private var visits = 0 // how often the garden widget was tapped

    var body: some Scene {
        WindowGroup {
            GameView(visits: visits)
                .ignoresSafeArea()
                .background(Color("Launch").ignoresSafeArea())
                .onOpenURL { if $0 == WidgetStore.greenhouse { visits += 1 } }
        }
    }
}
