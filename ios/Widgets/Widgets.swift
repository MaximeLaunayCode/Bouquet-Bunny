import SwiftUI
import WidgetKit

@main
struct BouquetBunnyWidgets: WidgetBundle {
    var body: some Widget {
        GardenWidget()
        BouquetWidget()
        FriendWidget()
    }
}

extension Color {
    static let paper = Color(red: 1, green: 0.98, blue: 0.94)
    static let ink = Color(red: 0.34, green: 0.22, blue: 0.18)
    static let rose = Color(red: 0.82, green: 0.31, blue: 0.42)
    static let track = Color(red: 0.94, green: 0.88, blue: 0.8)
    static let clay = Color(red: 0.8, green: 0.48, blue: 0.35)
    static let rim = Color(red: 0.87, green: 0.55, blue: 0.41)
}

extension Image {
    /// On a tinted Home Screen, pictures would become flat shapes. These keep their colours.
    @ViewBuilder func inFullColour() -> some View {
        if #available(iOS 18.0, *) { widgetAccentedRenderingMode(.fullColor) } else { self }
    }
}
