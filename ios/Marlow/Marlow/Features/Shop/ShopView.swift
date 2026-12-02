import SwiftUI

struct ShopView: View {
  @State private var products: [Product] = []
  @State private var query = ""
  @State private var isLoading = false
  @State private var errorMessage: String?
  @State private var total = 0
  @State private var sale: SaleWindow?
  @State private var countdown = ""

  var body: some View {
    List {
      if let sale, sale.active {
        Section {
          VStack(alignment: .leading, spacing: 6) {
            Text(sale.label)
              .font(.headline)
              .accessibilityIdentifier("sale-label")
            Text(countdown.isEmpty ? "…" : countdown)
              .font(.subheadline.monospacedDigit())
              .accessibilityIdentifier("sale-countdown")
          }
          .accessibilityElement(children: .contain)
          .accessibilityIdentifier("sale-banner")
        }
      } else if let sale, !sale.active {
        Text("Sale ended")
          .foregroundStyle(.secondary)
          .accessibilityIdentifier("sale-ended")
      }

      if let errorMessage {
        Text(errorMessage)
          .foregroundStyle(.red)
      }

      ForEach(products) { product in
        NavigationLink(value: product.sku) {
          HStack(alignment: .center, spacing: 12) {
            productThumb(product)
            VStack(alignment: .leading, spacing: 4) {
              Text(product.name)
                .font(.headline)
              Text(product.category)
                .font(.subheadline)
                .foregroundStyle(.secondary)
              HStack {
                Text(Money.format(cents: product.priceCents))
                Spacer()
                Text("\(product.available) available")
                  .font(.caption)
                  .foregroundStyle(.secondary)
              }
            }
          }
          .padding(.vertical, 4)
        }
        .accessibilityIdentifier("product-\(product.sku)")
      }
    }
    .navigationTitle("Shop")
    .accessibilityIdentifier("shop-title")
    .navigationDestination(for: String.self) { sku in
      ProductView(sku: sku)
    }
    .searchable(text: $query, prompt: "Search products")
    .accessibilityIdentifier("shop-search")
    .overlay {
      if isLoading, products.isEmpty {
        ProgressView()
      }
    }
    .refreshable { await load() }
    .task(id: query) {
      try? await Task.sleep(for: .milliseconds(300))
      guard !Task.isCancelled else { return }
      await load()
    }
    .task { await loadSale() }
    .onReceive(Timer.publish(every: 1, on: .main, in: .common).autoconnect()) { _ in
      tickCountdown()
    }
    .toolbar {
      if total > 0 {
        ToolbarItem(placement: .topBarTrailing) {
          Text("\(total)")
            .foregroundStyle(.secondary)
            .accessibilityIdentifier("shop-total")
        }
      }
    }
  }

  @ViewBuilder
  private func productThumb(_ product: Product) -> some View {
    if let url = product.absoluteImageURL {
      AsyncImage(url: url) { phase in
        switch phase {
        case let .success(image):
          image
            .resizable()
            .scaledToFill()
        default:
          Color.secondary.opacity(0.15)
        }
      }
      .frame(width: 64, height: 48)
      .clipShape(RoundedRectangle(cornerRadius: 6))
      .accessibilityIdentifier("product-image-\(product.sku)")
    }
  }

  private func load() async {
    isLoading = true
    defer { isLoading = false }
    do {
      let list = try await APIClient.shared.products(q: query.isEmpty ? nil : query)
      products = list.products
      total = list.total
      errorMessage = nil
    } catch let error as APIError {
      errorMessage = error.message
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  private func loadSale() async {
    do {
      sale = try await APIClient.shared.sale()
      tickCountdown()
    } catch {
      sale = nil
    }
  }

  private func tickCountdown() {
    guard var current = sale, current.active else {
      countdown = ""
      return
    }
    let formatter = ISO8601DateFormatter()
    formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    let end = formatter.date(from: current.endsAt)
      ?? {
        formatter.formatOptions = [.withInternetDateTime]
        return formatter.date(from: current.endsAt)
      }()
    guard let end else {
      countdown = ""
      return
    }
    let ms = end.timeIntervalSinceNow
    if ms <= 0 {
      current.active = false
      sale = current
      countdown = "Sale ended"
      return
    }
    let sec = Int(ms)
    let h = sec / 3600
    let m = (sec % 3600) / 60
    let s = sec % 60
    countdown = "\(h)h \(m)m \(s)s"
  }
}
