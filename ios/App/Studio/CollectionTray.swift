import BloomCore
import SwiftUI

enum Shelf: String, CaseIterable {
    case flowers = "Flowers", greenery = "Greenery", decor = "Decor", vases = "Vases"

    var icon: String {
        switch self {
        case .flowers: "camera.macro"
        case .greenery: "leaf"
        case .decor: "sparkles"
        case .vases: "cylinder"
        }
    }

    var keys: [String] {
        switch self {
        case .flowers: Catalog.flowers.map(\.rawValue)
        case .greenery: Catalog.greenery.map(\.rawValue)
        case .decor: Bouquet.Ribbon.allCases.map(\.rawValue) + Catalog.ornaments.map(\.rawValue)
        case .vases: Bouquet.Vase.allCases.map(\.rawValue)
        }
    }

    func tint(_ index: Int) -> Color {
        let palette = self == .greenery ? [0xdeeee0, 0xeaf0d7, 0xf0efcf] :
            [0xfce5e4,0xfbefd7,0xfce5d8,0xfff0bf,0xfbe1df,0xeee5fa,0xffe1ec,
             0xfff0da,0xf1e5fb,0xfde0d5,0xfbefcf,0xffdacc,0xe2effd,0xe3efdb]
        let rgb = palette[index % palette.count]
        return Color(red: Double(rgb >> 16)/255, green: Double((rgb >> 8) & 255)/255, blue: Double(rgb & 255)/255)
    }
}

struct CollectionTray: View {
    let model: StudioModel
    @Binding var shelf: Shelf
    @Binding var folded: Bool
    private let rose = Color(red: 0.86, green: 0.41, blue: 0.49)

    var body: some View {
        VStack(spacing: 2) {
            HStack(spacing: 1) {
                ForEach(Shelf.allCases, id: \.self) { item in
                    Button {
                        shelf = item
                        folded = false
                    } label: {
                        HStack(spacing: 3) {
                            Image(systemName: item.icon).font(.system(size: 14))
                            Text(item.rawValue)
                        }
                        .padding(.horizontal, 6)
                        .frame(maxWidth: .infinity, minHeight: 34)
                        .foregroundStyle(shelf == item ? Color.white : Color.brown)
                        .background(shelf == item ? rose : Color.clear, in: Capsule())
                    }
                    .accessibilityLabel(item.rawValue)
                    .accessibilityAddTraits(shelf == item ? .isSelected : [])
                }
                Button(folded ? "Expand tray" : "Collapse tray", systemImage: folded ? "chevron.up" : "chevron.down") {
                    withAnimation(.easeInOut(duration: 0.22)) { folded.toggle() }
                }
                .labelStyle(.iconOnly).frame(width: 32, height: 36)
            }
            .lineLimit(1).minimumScaleFactor(0.65)
            if !folded {
                ScrollView(.horizontal) {
                    LazyHStack(spacing: 7) {
                        ForEach(Array(shelf.keys.enumerated()), id: \.element) { index, key in
                            card(key, tint: shelf.tint(index))
                        }
                    }
                    .scrollTargetLayout()
                }
                .scrollIndicators(.hidden)
                .scrollTargetBehavior(.viewAligned)
                .frame(height: 86)
                .id(shelf)
            }
        }
        .font(.custom("DMSans-SemiBold", size: 12))
        .padding(.horizontal, 8).padding(.vertical, 5)
        .background(Color(red: 1, green: 0.98, blue: 0.94), in: RoundedRectangle(cornerRadius: 20))
        .shadow(color: .brown.opacity(0.18), radius: 9, y: 4)
        .padding(.horizontal, 6)
    }

    private func card(_ key: String, tint: Color) -> some View {
        let active = key == model.recipe.vase.rawValue || key == model.recipe.ribbon?.rawValue
        let title = Catalog.names[key] ?? key.capitalized
        return Button {
            Task {
                if let species = Species(rawValue: key) { await model.add(species) }
                else if let vase = Bouquet.Vase(rawValue: key) { await model.choose(vase) }
                else if let bow = Bouquet.Ribbon(rawValue: key) { await model.toggle(bow) }
            }
        } label: {
            VStack(spacing: 0) {
                Image(uiImage: UIImage(named: key + ".webp") ?? UIImage())
                    .resizable().scaledToFit().frame(width: 86, height: 62)
                    .shadow(color: .brown.opacity(0.14), radius: 2, y: 3)
                Text(title).lineLimit(1).minimumScaleFactor(0.72)
            }
            .frame(width: 88, height: 85)
            .background(tint, in: RoundedRectangle(cornerRadius: 14))
            .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(active ? rose : .brown.opacity(0.06), lineWidth: 1.5))
            .overlay(alignment: .topTrailing) {
                Image(systemName: active ? "checkmark" : "plus")
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(active ? .white : .brown)
                    .frame(width: 18, height: 18).background(active ? rose : Color.white.opacity(0.84), in: Circle())
                    .padding(4)
            }
        }
        .accessibilityLabel(title)
        .accessibilityIdentifier("add-" + key)
        .accessibilityAddTraits(active ? .isSelected : [])
    }
}
