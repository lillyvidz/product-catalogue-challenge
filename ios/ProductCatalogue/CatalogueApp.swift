import SwiftUI

@main
struct CatalogueApp: App {
    @StateObject private var store = CatalogueStore()

    var body: some Scene {
        WindowGroup {
            CatalogueTabs()
                .environmentObject(store)
                .tint(.teal)
        }
    }
}

@MainActor
final class CatalogueStore: ObservableObject {
    let api = CatalogueAPI()
}