import SwiftUI

struct ProductView: View {
  let sku: String

  @State private var product: Product?
  @State private var quantity = 1
  @State private var isLoading = true
  @State private var isAdding = false
  @State private var wishlisted = false
  @State private var message: String?
  @State private var wishlistMessage: String?
  @State private var errorMessage: String?
  @State private var confirmRemove = false

  var body: some View {
    Group {
      if isLoading {
        ProgressView()
      } else if let product {
        List {
          Section {
            if let url = product.absoluteImageURL {
              AsyncImage(url: url) { phase in
                switch phase {
                case let .success(image):
                  image
                    .resizable()
                    .scaledToFit()
                default:
                  Color.secondary.opacity(0.15)
                }
              }
              .frame(maxWidth: .infinity)
              .accessibilityIdentifier("product-image")
            }
            Text(product.name)
              .font(.title2.bold())
              .accessibilityIdentifier("product-name")
            Text(product.category)
              .foregroundStyle(.secondary)
            Text(product.description)
            Text(Money.format(cents: product.priceCents))
              .font(.headline)
              .accessibilityIdentifier("product-price")
            Text("\(product.available) available")
              .font(.subheadline)
              .foregroundStyle(.secondary)
          }

          Section("Add to cart") {
            Stepper("Quantity: \(quantity)", value: $quantity, in: 1 ... max(1, product.available))
              .accessibilityIdentifier("product-qty")
            Button {
              Task { await addToCart() }
            } label: {
              if isAdding {
                ProgressView()
              } else {
                Text("Add to cart")
              }
            }
            .disabled(isAdding || product.available < 1)
            .accessibilityIdentifier("product-add")

            Button {
              if wishlisted {
                confirmRemove = true
              } else {
                Task { await addToWishlist() }
              }
            } label: {
              Text(wishlisted ? "Remove from wishlist" : "Save to wishlist")
            }
            .accessibilityIdentifier(wishlisted ? "product-wishlist-remove" : "product-wishlist-add")
          }

          if let message {
            Section {
              Text(message)
                .foregroundStyle(.green)
            }
          }
          if let wishlistMessage {
            Section {
              Text(wishlistMessage)
                .accessibilityIdentifier("product-wishlist-message")
            }
          }
          if let errorMessage {
            Section {
              Text(errorMessage)
                .foregroundStyle(.red)
            }
          }
        }
      } else {
        ContentUnavailableView("Product not found", systemImage: "bag")
      }
    }
    .navigationTitle(sku)
    .navigationBarTitleDisplayMode(.inline)
    .task { await load() }
    .confirmationDialog("Remove from wishlist?", isPresented: $confirmRemove, titleVisibility: .visible) {
      Button("Remove", role: .destructive) {
        Task { await removeFromWishlist() }
      }
      .accessibilityIdentifier("wishlist-confirm-remove")
      Button("Cancel", role: .cancel) {}
        .accessibilityIdentifier("wishlist-confirm-cancel")
    }
  }

  private func load() async {
    isLoading = true
    defer { isLoading = false }
    do {
      product = try await APIClient.shared.product(sku: sku)
      let list = try await APIClient.shared.wishlist()
      wishlisted = list.items.contains { $0.sku == sku }
      errorMessage = nil
    } catch let error as APIError {
      errorMessage = error.message
      product = nil
    } catch {
      errorMessage = error.localizedDescription
      product = nil
    }
  }

  private func addToCart() async {
    isAdding = true
    message = nil
    errorMessage = nil
    defer { isAdding = false }
    do {
      try await APIClient.shared.setCartItem(sku: sku, quantity: quantity)
      message = "Added to cart."
    } catch let error as APIError {
      errorMessage = error.message
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  private func addToWishlist() async {
    wishlistMessage = nil
    do {
      try await APIClient.shared.addWishlistItem(sku: sku)
      wishlisted = true
      wishlistMessage = "Saved to wishlist."
    } catch let error as APIError {
      wishlistMessage = error.message
    } catch {
      wishlistMessage = error.localizedDescription
    }
  }

  private func removeFromWishlist() async {
    wishlistMessage = nil
    do {
      try await APIClient.shared.removeWishlistItem(sku: sku)
      wishlisted = false
      wishlistMessage = "Removed from wishlist."
    } catch let error as APIError {
      wishlistMessage = error.message
    } catch {
      wishlistMessage = error.localizedDescription
    }
  }
}
