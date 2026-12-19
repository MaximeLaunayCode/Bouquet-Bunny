import BloomCore
import CloudKit
import Foundation
import SwiftData

@Model
final class SavedRevision {
    var revisionID: UUID = UUID()
    var created: Date = Date()
    var data: Data = Data()

    init(_ recipe: Bouquet) throws {
        revisionID = recipe.revision
        data = try JSONEncoder().encode(recipe)
    }
}

@MainActor
final class Gallery {
    let container: ModelContainer

    init(inMemory: Bool = false) throws {
        let database: ModelConfiguration.CloudKitDatabase
        var storeName = "Gallery"
        #if BLOOMROOM_CLOUD
        if !inMemory, let identifier = Bundle.main.bundleIdentifier {
            // Opting into a development container must never upload a local gallery.
            storeName = "CloudGallery"
            database = .private("iCloud." + identifier)
        } else {
            database = .none
        }
        #else
        database = .none
        #endif
        if !inMemory {
            _ = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                            appropriateFor: nil, create: true)
        }
        let config = ModelConfiguration(storeName, isStoredInMemoryOnly: inMemory, cloudKitDatabase: database)
        container = try ModelContainer(for: SavedRevision.self, configurations: config)
    }

    func save(_ recipe: Bouquet) throws {
        let context = ModelContext(container)
        context.insert(try SavedRevision(recipe))
        try context.save()
    }

    func latest() throws -> Bouquet {
        var query = FetchDescriptor<SavedRevision>(sortBy: [SortDescriptor(\.created, order: .reverse)])
        query.fetchLimit = 1
        if let latest = try container.mainContext.fetch(query).first {
            return try Bouquet.read(latest.data)
        }
        let starter = Bouquet.starter()
        try save(starter)
        return starter
    }

    // Sibling edits both remain visible, even if a sync delivers them out of order.
    static func heads(_ records: [SavedRevision]) -> [Bouquet] {
        let recipes = records.compactMap { try? Bouquet.read($0.data) }
        let parents = Set(recipes.flatMap(\.parents))
        return recipes.filter { !parents.contains($0.revision) }
    }
}
