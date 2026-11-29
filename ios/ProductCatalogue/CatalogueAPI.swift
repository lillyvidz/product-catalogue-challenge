import Foundation

struct Product: Decodable, Hashable, Identifiable {
    struct Rating: Decodable, Hashable {
        let rate: Double
        let count: Int
    }

    let id: Int
    let title: String
    let price: Double
    let description: String
    let category: String
    let image: URL?
    let rating: Rating?
}

struct CategoryProducts: Decodable {
    let featured: [Product]
    let additional: [Product]
}

struct APIError: Decodable {
    let error: String
}

struct CatalogueAPI {
    private let baseURL: URL

    init() {
        let configuredURL = Bundle.main.object(forInfoDictionaryKey: "CATALOGUE_API_BASE_URL") as? String
        baseURL = URL(string: configuredURL ?? "http://127.0.0.1:3001/api")!
    }

    func categories() async throws -> [String] {
        try await get("categories")
    }

    func featured() async throws -> [Product] {
        try await get("products/featured")
    }

    func products(matching search: String) async throws -> [Product] {
        var components = URLComponents(url: endpoint("products"), resolvingAgainstBaseURL: false)!
        components.queryItems = [URLQueryItem(name: "search", value: search)]
        return try await get(components.url!)
    }

    func products(in category: String) async throws -> CategoryProducts {
        try await get(endpoint("categories").appending(path: category).appending(path: "products"))
    }

    func product(id: Int) async throws -> Product {
        try await get("products/\(id)")
    }

    func enquire(productID: Int, name: String, email: String, message: String) async throws -> String {
        var request = URLRequest(url: endpoint("enquiries"))
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: [
            "productId": productID,
            "name": name,
            "email": email,
            "message": message,
        ])
        let data = try await perform(request)
        return try JSONDecoder().decode(ResponseMessage.self, from: data).message
    }

    private func get<T: Decodable>(_ path: String) async throws -> T {
        try await get(endpoint(path))
    }

    private func get<T: Decodable>(_ url: URL) async throws -> T {
        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        let data = try await perform(request)
        return try JSONDecoder().decode(T.self, from: data)
    }

    private func perform(_ request: URLRequest) async throws -> Data {
        let (data, response) = try await URLSession.shared.data(for: request)
        guard let response = response as? HTTPURLResponse else {
            throw URLError(.badServerResponse)
        }
        guard (200..<300).contains(response.statusCode) else {
            let message = try? JSONDecoder().decode(APIError.self, from: data).error
            throw CatalogueRequestError(message: message ?? "Request failed (\(response.statusCode)).")
        }
        return data
    }

    private func endpoint(_ path: String) -> URL {
        baseURL.appending(path: path)
    }
}

private struct ResponseMessage: Decodable {
    let message: String
}

struct CatalogueRequestError: LocalizedError {
    let message: String
    var errorDescription: String? { message }
}