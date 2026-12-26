import SwiftUI

@main
struct BouquetBunnyApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                .background(Color("Launch").ignoresSafeArea())
        }
    }
}
