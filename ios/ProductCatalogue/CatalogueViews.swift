import SwiftUI

private enum CatalogueStyle {
    static let ink = Color(red: 0.12, green: 0.19, blue: 0.18)
    static let muted = Color(red: 0.43, green: 0.49, blue: 0.47)
    static let canvas = Color(red: 0.96, green: 0.97, blue: 0.94)
    static let accent = Color(red: 0.05, green: 0.43, blue: 0.37)
    static let highlight = Color(red: 0.91, green: 0.43, blue: 0.24)
}

struct CatalogueTabs: View {
    var body: some View {
        TabView {
            NavigationStack {
                HomeView()
            }
            .tabItem { Label("Discover", systemImage: "sparkle") }

            NavigationStack {
                CategoryListView()
            }
            .tabItem { Label("Categories", systemImage: "square.grid.2x2") }

            NavigationStack {
                SearchView()
            }
            .tabItem { Label("Search", systemImage: "magnifyingglass") }
        }
        .tint(CatalogueStyle.accent)
    }
}

struct HomeView: View {
    @EnvironmentObject private var store: CatalogueStore
    @State private var products: [Product] = []
    @State private var categories: [String] = []
    @State private var error: String?
    @State private var loading = true

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 26) {
                VStack(alignment: .leading, spacing: 6) {
                    Text("FIELDWORK / OBJECTS")
                        .font(.caption.weight(.bold))
                        .tracking(1.6)
                        .foregroundStyle(CatalogueStyle.accent)
                    Text("Good things,\nwell chosen.")
                        .font(.system(size: 36, weight: .semibold, design: .serif))
                        .foregroundStyle(CatalogueStyle.ink)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.top, 14)

                if !categories.isEmpty {
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 9) {
                            ForEach(categories, id: \.self) { category in
                                NavigationLink(value: category) {
                                    Text(category.capitalized)
                                        .font(.subheadline.weight(.medium))
                                        .padding(.horizontal, 14)
                                        .padding(.vertical, 9)
                                        .background(.white, in: Capsule())
                                        .foregroundStyle(CatalogueStyle.ink)
                                }
                            }
                        }
                    }
                    .navigationDestination(for: String.self) { category in
                        CategoryProductsView(category: category)
                    }
                }

                VStack(alignment: .leading, spacing: 14) {
                    HStack(alignment: .firstTextBaseline) {
                        Text("Top rated")
                            .font(.title2.weight(.semibold))
                            .foregroundStyle(CatalogueStyle.ink)
                        Spacer()
                        Text("SELECTED FOR YOU")
                            .font(.caption2.weight(.bold))
                            .tracking(1)
                            .foregroundStyle(CatalogueStyle.muted)
                    }
                    if loading {
                        ProgressView().frame(maxWidth: .infinity).padding(.vertical, 40)
                    } else if let error {
                        ErrorNotice(message: error, retry: { Task { await load() } })
                    } else {
                        ForEach(products) { product in
                            NavigationLink(value: product) {
                                ProductRow(product: product)
                            }
                            .buttonStyle(.plain)
                        }
                        .navigationDestination(for: Product.self) { product in
                            ProductDetailView(product: product)
                        }
                    }
                }
            }
            .padding(.horizontal, 20)
            .padding(.bottom, 28)
        }
        .background(CatalogueStyle.canvas.ignoresSafeArea())
        .navigationTitle("Fieldwork")
        .navigationBarTitleDisplayMode(.inline)
        .task { await load() }
    }

    @MainActor
    private func load() async {
        loading = true
        error = nil
        do {
            async let featured = store.api.featured()
            async let allCategories = store.api.categories()
            products = try await featured
            categories = try await allCategories
        } catch {
            self.error = error.localizedDescription
        }
        loading = false
    }
}

struct CategoryListView: View {
    @EnvironmentObject private var store: CatalogueStore
    @State private var categories: [String] = []
    @State private var error: String?

    var body: some View {
        List {
            if let error {
                Text(error).foregroundStyle(.red)
            }
            ForEach(categories, id: \.self) { category in
                NavigationLink(category.capitalized, value: category)
                    .listRowBackground(CatalogueStyle.canvas)
            }
        }
        .scrollContentBackground(.hidden)
        .background(CatalogueStyle.canvas)
        .navigationTitle("Categories")
        .navigationDestination(for: String.self) { category in
            CategoryProductsView(category: category)
        }
        .task {
            do { categories = try await store.api.categories() }
            catch { self.error = error.localizedDescription }
        }
    }
}

struct CategoryProductsView: View {
    @EnvironmentObject private var store: CatalogueStore
    let category: String
    @State private var result: CategoryProducts?
    @State private var error: String?

    var body: some View {
        Group {
            if let result {
                List {
                    if !result.featured.isEmpty {
                        Section("Top rated") {
                            ForEach(result.featured) { product in
                                NavigationLink(value: product) { ProductRow(product: product) }
                            }
                        }
                    }
                    if !result.additional.isEmpty {
                        Section("More in \(category.capitalized)") {
                            ForEach(result.additional) { product in
                                NavigationLink(value: product) { ProductRow(product: product) }
                            }
                        }
                    }
                }
                .navigationDestination(for: Product.self) { product in
                    ProductDetailView(product: product)
                }
            } else if let error {
                ErrorNotice(message: error, retry: { Task { await load() } })
                    .padding()
            } else {
                ProgressView()
            }
        }
        .scrollContentBackground(.hidden)
        .background(CatalogueStyle.canvas)
        .navigationTitle(category.capitalized)
        .task { await load() }
    }

    @MainActor
    private func load() async {
        do { result = try await store.api.products(in: category) }
        catch { self.error = error.localizedDescription }
    }
}

struct SearchView: View {
    @EnvironmentObject private var store: CatalogueStore
    @State private var query = ""
    @State private var results: [Product] = []
    @State private var error: String?
    @State private var loading = false
    @FocusState private var searchFocused: Bool

    var body: some View {
        VStack(spacing: 12) {
            HStack(spacing: 10) {
                Image(systemName: "magnifyingglass").foregroundStyle(CatalogueStyle.muted)
                TextField("Name, description, category", text: $query)
                    .focused($searchFocused)
                    .submitLabel(.search)
                    .onSubmit { Task { await search() } }
                if !query.isEmpty {
                    Button { query = ""; results = []; error = nil } label: {
                        Image(systemName: "xmark.circle.fill").foregroundStyle(CatalogueStyle.muted)
                    }
                    .accessibilityLabel("Clear search")
                }
                Button("Search") { Task { await search() } }
                    .fontWeight(.semibold)
                    .foregroundStyle(CatalogueStyle.accent)
            }
            .padding(12)
            .background(.white, in: RoundedRectangle(cornerRadius: 12))
            .padding(.horizontal)

            if loading {
                ProgressView().frame(maxHeight: .infinity)
            } else if let error {
                Text(error).foregroundStyle(.red).padding()
                Spacer()
            } else if results.isEmpty {
                ContentUnavailableView(query.isEmpty ? "Find something" : "No matches", systemImage: "magnifyingglass", description: Text(query.isEmpty ? "Search products by name, description, or category." : "Try another search term."))
                Spacer()
            } else {
                List(results) { product in
                    NavigationLink(value: product) { ProductRow(product: product) }
                }
                .listStyle(.plain)
                .scrollContentBackground(.hidden)
                .navigationDestination(for: Product.self) { product in
                    ProductDetailView(product: product)
                }
            }
        }
        .background(CatalogueStyle.canvas.ignoresSafeArea())
        .navigationTitle("Search")
    }

    @MainActor
    private func search() async {
        searchFocused = false
        loading = true
        error = nil
        do { results = try await store.api.products(matching: query) }
        catch { self.error = error.localizedDescription }
        loading = false
    }
}

struct ProductDetailView: View {
    let product: Product

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                ProductImage(url: product.image)
                    .frame(height: 300)
                    .frame(maxWidth: .infinity)
                    .background(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 16))

                Text(product.category.uppercased())
                    .font(.caption.weight(.bold))
                    .tracking(1.4)
                    .foregroundStyle(CatalogueStyle.accent)
                Text(product.title)
                    .font(.system(size: 28, weight: .semibold, design: .serif))
                    .foregroundStyle(CatalogueStyle.ink)
                HStack {
                    Text(product.price, format: .currency(code: "USD"))
                        .font(.title3.weight(.semibold))
                    if let rating = product.rating {
                        Label(String(format: "%.1f  (%d)", rating.rate, rating.count), systemImage: "star.fill")
                            .font(.subheadline)
                            .foregroundStyle(CatalogueStyle.highlight)
                    }
                }
                Text(product.description)
                    .font(.body)
                    .foregroundStyle(CatalogueStyle.muted)
                    .lineSpacing(4)

                NavigationLink {
                    EnquiryView(product: product)
                } label: {
                    Label("Enquire about this product", systemImage: "envelope")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 15)
                        .foregroundStyle(.white)
                        .background(CatalogueStyle.accent, in: RoundedRectangle(cornerRadius: 12))
                }
                .padding(.top, 8)
            }
            .padding(20)
        }
        .background(CatalogueStyle.canvas.ignoresSafeArea())
        .navigationTitle("Product")
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct EnquiryView: View {
    @EnvironmentObject private var store: CatalogueStore
    let product: Product
    @State private var name = ""
    @State private var email = ""
    @State private var message = ""
    @State private var error: String?
    @State private var submitting = false
    @State private var submitted = false

    var body: some View {
        Form {
            Section("Your enquiry") {
                Text(product.title).font(.headline)
                TextField("Full name", text: $name)
                    .textContentType(.name)
                    .textInputAutocapitalization(.words)
                TextField("Email address", text: $email)
                    .textContentType(.emailAddress)
                    .keyboardType(.emailAddress)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                TextField("What would you like to know?", text: $message, axis: .vertical)
                    .lineLimit(4...8)
            }
            Section {
                Button {
                    Task { await submit() }
                } label: {
                    HStack {
                        Spacer()
                        if submitting { ProgressView() }
                        Text("Send enquiry").fontWeight(.semibold)
                        Spacer()
                    }
                }
                .disabled(submitting || name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || email.isEmpty || message.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            }
        }
        .navigationTitle("Enquiry")
        .alert("Thank you", isPresented: $submitted) {
            Button("Done", role: .cancel) { }
        } message: {
            Text("Your enquiry has been received.")
        }
        .alert("Could not send enquiry", isPresented: Binding(get: { error != nil }, set: { if !$0 { error = nil } })) {
            Button("OK", role: .cancel) { error = nil }
        } message: {
            Text(error ?? "Please try again.")
        }
    }

    @MainActor
    private func submit() async {
        submitting = true
        defer { submitting = false }
        do {
            _ = try await store.api.enquire(
                productID: product.id,
                name: name.trimmingCharacters(in: .whitespacesAndNewlines),
                email: email.trimmingCharacters(in: .whitespacesAndNewlines),
                message: message.trimmingCharacters(in: .whitespacesAndNewlines)
            )
            submitted = true
        } catch {
            self.error = error.localizedDescription
        }
    }
}

private struct ProductRow: View {
    let product: Product

    var body: some View {
        HStack(spacing: 14) {
            ProductImage(url: product.image)
                .frame(width: 82, height: 92)
                .background(.white)
                .clipShape(RoundedRectangle(cornerRadius: 10))
            VStack(alignment: .leading, spacing: 6) {
                Text(product.category.capitalized.uppercased())
                    .font(.caption2.weight(.bold))
                    .tracking(0.8)
                    .foregroundStyle(CatalogueStyle.accent)
                Text(product.title)
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(CatalogueStyle.ink)
                    .lineLimit(2)
                HStack {
                    Text(product.price, format: .currency(code: "USD"))
                        .font(.subheadline.weight(.medium))
                        .foregroundStyle(CatalogueStyle.ink)
                    Spacer()
                    if let rate = product.rating?.rate {
                        Label(String(format: "%.1f", rate), systemImage: "star.fill")
                            .font(.caption.weight(.medium))
                            .foregroundStyle(CatalogueStyle.highlight)
                    }
                }
            }
            Spacer(minLength: 0)
            Image(systemName: "chevron.right")
                .font(.caption.weight(.bold))
                .foregroundStyle(CatalogueStyle.muted)
        }
        .padding(10)
        .background(.white, in: RoundedRectangle(cornerRadius: 12))
    }
}

private struct ProductImage: View {
    let url: URL?

    var body: some View {
        AsyncImage(url: url) { phase in
            if let image = phase.image {
                image.resizable().scaledToFit().padding(10)
            } else if phase.error != nil {
                Image(systemName: "photo").foregroundStyle(CatalogueStyle.muted)
            } else {
                ProgressView()
            }
        }
    }
}

private struct ErrorNotice: View {
    let message: String
    let retry: () -> Void

    var body: some View {
        ContentUnavailableView {
            Label("Catalogue unavailable", systemImage: "wifi.exclamationmark")
        } description: {
            Text(message)
        } actions: {
            Button("Try again", action: retry)
                .buttonStyle(.borderedProminent)
        }
    }
}