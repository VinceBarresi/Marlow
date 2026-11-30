import SwiftUI

struct WishlistView: View {
  @State private var items: [WishlistItem] = []
  @State private var isLoading = true
  @State private var errorMessage: String?
  @State private var pendingRemoveSku: String?

  var body: some View {
    List {
      if let errorMessage {
        Text(errorMessage)
          .foregroundStyle(.red)
          .accessibilityIdentifier("wishlist-error")
      }

      if !isLoading, items.isEmpty {
        ContentUnavailableView(
          "Your wishlist is empty",
          systemImage: "heart",
          description: Text("Browse the shop and save a product.")
        )
        .accessibilityIdentifier("wishlist-empty")
      }

      ForEach(items) { item in
        HStack {
          NavigationLink(value: item.sku) {
            VStack(alignment: .leading, spacing: 4) {
              Text(item.name)
                .font(.headline)
              Text("\(item.sku) · \(Money.format(cents: item.priceCents))")
                .font(.caption)
                .foregroundStyle(.secondary)
            }
          }
          .accessibilityIdentifier("wishlist-link-\(item.sku)")

          Spacer()

          Button("Remove") {
            pendingRemoveSku = item.sku
          }
          .accessibilityIdentifier("wishlist-remove-\(item.sku)")
        }
        .accessibilityIdentifier("wishlist-item-\(item.sku)")
      }
    }
    .navigationTitle("Wishlist")
    .accessibilityIdentifier("wishlist-title")
    .navigationDestination(for: String.self) { sku in
      ProductView(sku: sku)
    }
    .overlay {
      if isLoading {
        ProgressView()
          .accessibilityIdentifier("wishlist-loading")
      }
    }
    .refreshable { await load() }
    .task { await load() }
    .confirmationDialog(
      "Remove from wishlist?",
      isPresented: Binding(
        get: { pendingRemoveSku != nil },
        set: {
          if !$0 {
            pendingRemoveSku = nil
          }
        }
      ),
      titleVisibility: .visible
    ) {
      Button("Remove", role: .destructive) {
        if let sku = pendingRemoveSku {
          Task { await remove(sku) }
        }
        pendingRemoveSku = nil
      }
      .accessibilityIdentifier("wishlist-confirm-remove")
      Button("Cancel", role: .cancel) {
        pendingRemoveSku = nil
      }
      .accessibilityIdentifier("wishlist-confirm-cancel")
    }
  }

  private func load() async {
    isLoading = true
    defer { isLoading = false }
    do {
      let list = try await APIClient.shared.wishlist()
      items = list.items
      errorMessage = nil
    } catch let error as APIError {
      errorMessage = error.message
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  private func remove(_ sku: String) async {
    do {
      try await APIClient.shared.removeWishlistItem(sku: sku)
      await load()
    } catch let error as APIError {
      errorMessage = error.message
    } catch {
      errorMessage = error.localizedDescription
    }
  }
}
