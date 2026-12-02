import SwiftUI

struct OrderDetailView: View {
  let number: String

  @State private var order: OrderDetail?
  @State private var tracking: TrackingInfo?
  @State private var isLoading = true
  @State private var errorMessage: String?
  @State private var receiptText: String?
  @State private var showReceipt = false
  @State private var returnReason = ""
  @State private var returnStatus: String?

  var body: some View {
    Group {
      if isLoading {
        ProgressView()
      } else if let order {
        List {
          Section("Status") {
            Text(order.status.replacingOccurrences(of: "_", with: " ").capitalized)
              .accessibilityIdentifier("order-status")
            Text("Placed \(order.placedAt)")
              .font(.caption)
              .foregroundStyle(.secondary)
          }

          Section("Ship to") {
            Text(order.shipTo.name)
            Text(order.shipTo.line1)
            Text("\(order.shipTo.city), \(order.shipTo.region) \(order.shipTo.postalCode)")
          }

          if let tracking {
            Section("Tracking") {
              Text("\(tracking.carrier) \(tracking.service)")
                .accessibilityIdentifier("order-tracking-carrier")
              Text(tracking.trackingNumber)
                .font(.caption.monospaced())
                .accessibilityIdentifier("order-tracking-number")
              Text(tracking.status.replacingOccurrences(of: "_", with: " ").capitalized)
                .accessibilityIdentifier("order-tracking-status")
              ForEach(tracking.scans) { scan in
                VStack(alignment: .leading, spacing: 2) {
                  Text(scan.message)
                    .font(.subheadline)
                  Text("\(scan.location) · \(scan.happenedAt)")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                }
              }
            }
          }

          Section("Items") {
            ForEach(order.lines) { line in
              HStack {
                VStack(alignment: .leading) {
                  Text(line.name)
                  Text("Qty \(line.quantity)")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                }
                Spacer()
                Text(Money.format(cents: line.lineTotalCents))
              }
            }
          }

          Section("Totals") {
            labeled("Subtotal", order.subtotalCents)
            if let discount = order.discountCents, discount > 0 {
              labeled("Promo \(order.promoCode ?? "")", -discount)
                .accessibilityIdentifier("order-promo")
            }
            labeled("Shipping", order.shippingCents)
            labeled("Tax", order.taxCents)
            labeled("Total", order.totalCents)
          }

          if let gift = order.giftMessage, !gift.isEmpty {
            Section("Gift message") {
              Text(gift)
                .accessibilityIdentifier("order-gift-message")
            }
          }

          if order.status == "delivered" {
            Section("Return") {
              if let returnStatus {
                Text("Return \(returnStatus)")
                  .accessibilityIdentifier("order-return-status")
              } else {
                TextField("Reason", text: $returnReason)
                  .accessibilityIdentifier("order-return-reason")
                Button("Request return") {
                  Task {
                    do {
                      try await APIClient.shared.requestReturn(number: order.number, reason: returnReason)
                      returnStatus = "requested"
                    } catch let error as APIError {
                      errorMessage = error.message
                    }
                  }
                }
                .accessibilityIdentifier("order-return-submit")
              }
            }
          }

          Section {
            Button("Download receipt") {
              Task { await loadReceipt() }
            }
            .accessibilityIdentifier("order-download-receipt")
          }

          if !order.events.isEmpty {
            Section("Timeline") {
              ForEach(order.events) { event in
                VStack(alignment: .leading, spacing: 2) {
                  Text(event.status.replacingOccurrences(of: "_", with: " ").capitalized)
                    .font(.subheadline.bold())
                  Text(event.note)
                    .font(.caption)
                  Text(event.createdAt)
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                }
              }
            }
          }
        }
      } else {
        ContentUnavailableView(
          "Order not found",
          systemImage: "shippingbox",
          description: Text(errorMessage ?? "Unknown error")
        )
      }
    }
    .navigationTitle(number)
    .navigationBarTitleDisplayMode(.inline)
    .task { await load() }
    .sheet(isPresented: $showReceipt) {
      NavigationStack {
        ScrollView {
          Text(receiptText ?? "")
            .font(.body.monospaced())
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding()
            .accessibilityIdentifier("order-receipt-body")
        }
        .navigationTitle("Receipt")
        .toolbar {
          ToolbarItem(placement: .cancellationAction) {
            Button("Close") { showReceipt = false }
              .accessibilityIdentifier("order-receipt-close")
          }
        }
      }
    }
  }

  private func labeled(_ title: String, _ cents: Int) -> some View {
    HStack {
      Text(title)
      Spacer()
      Text(Money.format(cents: cents))
        .font(title == "Total" ? .headline : .body)
    }
  }

  private func load() async {
    isLoading = true
    defer { isLoading = false }
    do {
      let detail = try await APIClient.shared.order(number: number)
      order = detail
      returnStatus = try? await APIClient.shared.orderReturn(number: number)?.status
      errorMessage = nil
      tracking = nil
      if let shipment = detail.shipment {
        let token = try await APIClient.shared.shippingAccessToken()
        tracking = try await APIClient.shared.tracking(
          trackingNumber: shipment.trackingNumber,
          bearerToken: token.accessToken
        )
      }
    } catch let error as APIError {
      errorMessage = error.message
      order = nil
      tracking = nil
    } catch {
      errorMessage = error.localizedDescription
      order = nil
      tracking = nil
    }
  }

  private func loadReceipt() async {
    do {
      receiptText = try await APIClient.shared.orderReceipt(number: number)
      showReceipt = true
    } catch let error as APIError {
      errorMessage = error.message
    } catch {
      errorMessage = error.localizedDescription
    }
  }
}
