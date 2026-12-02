import SwiftUI

struct AccountView: View {
  @Environment(SessionStore.self) private var session
  @State private var isSigningOut = false
  @State private var cards: [PaymentMethod] = []
  @State private var cardNumber = "4242424242424242"
  @State private var expMonth = "12"
  @State private var expYear = String(Calendar.current.component(.year, from: Date()) + 2)
  @State private var cvc = "123"
  @State private var errorMessage: String?
  @State private var statusMessage: String?
  @State private var isSaving = false
  @State private var addresses: [SavedAddress] = []
  @State private var notices: [ShopNotice] = []
  @State private var addrLine1 = ""
  @State private var addrCity = ""
  @State private var addrRegion = ""
  @State private var addrPostal = ""

  var body: some View {
    List {
      if let user = session.user {
        Section("Signed in") {
          LabeledContent("Name", value: user.name)
            .accessibilityIdentifier("account-name")
          LabeledContent("Email", value: user.email)
            .accessibilityIdentifier("account-email")
          LabeledContent("Role", value: user.role)
        }
      }

      Section("Saved cards") {
        if cards.isEmpty {
          Text("No cards on file.")
            .accessibilityIdentifier("account-cards-empty")
        } else {
          ForEach(cards) { method in
            HStack {
              Text("\(method.card.brand.uppercased()) ···· \(method.card.last4)")
              Spacer()
              Button("Remove", role: .destructive) {
                Task { await removeCard(method.id) }
              }
              .accessibilityIdentifier("account-card-remove-\(method.id)")
            }
            .accessibilityIdentifier("account-card-\(method.id)")
          }
        }
      }

      Section("Add card") {
        TextField("Card number", text: $cardNumber)
          .keyboardType(.numberPad)
          .accessibilityIdentifier("account-card-number")
        TextField("Exp month", text: $expMonth)
          .keyboardType(.numberPad)
          .accessibilityIdentifier("account-card-exp-month")
        TextField("Exp year", text: $expYear)
          .keyboardType(.numberPad)
          .accessibilityIdentifier("account-card-exp-year")
        SecureField("CVC", text: $cvc)
          .keyboardType(.numberPad)
          .accessibilityIdentifier("account-card-cvc")
        Button {
          Task { await saveCard() }
        } label: {
          if isSaving {
            ProgressView()
          } else {
            Text("Save card")
          }
        }
        .disabled(isSaving)
        .accessibilityIdentifier("account-card-save")
        if let errorMessage {
          Text(errorMessage)
            .foregroundStyle(.red)
            .accessibilityIdentifier("account-cards-error")
        }
        if let statusMessage {
          Text(statusMessage)
            .accessibilityIdentifier("account-cards-message")
        }
      }

      Section("Saved addresses") {
        if addresses.isEmpty {
          Text("No saved addresses.")
            .accessibilityIdentifier("account-addresses-empty")
        } else {
          ForEach(addresses) { address in
            VStack(alignment: .leading) {
              Text("\(address.name) · \(address.line1), \(address.city)")
                .accessibilityIdentifier("account-address-\(address.id)")
              if !address.isDefault {
                Button("Make default") {
                  Task { await makeDefault(address.id) }
                }
                .accessibilityIdentifier("account-address-default-\(address.id)")
              }
              Button("Delete", role: .destructive) {
                Task { await deleteAddress(address.id) }
              }
              .accessibilityIdentifier("account-address-delete-\(address.id)")
            }
          }
        }
        TextField("Street", text: $addrLine1)
          .accessibilityIdentifier("account-address-line1")
        TextField("City", text: $addrCity)
          .accessibilityIdentifier("account-address-city")
        TextField("State", text: $addrRegion)
          .accessibilityIdentifier("account-address-region")
        TextField("ZIP", text: $addrPostal)
          .accessibilityIdentifier("account-address-postal")
        Button("Save address") {
          Task { await saveAddress() }
        }
        .accessibilityIdentifier("account-address-save")
      }

      Section("Notices") {
        if notices.isEmpty {
          Text("No notices.")
            .accessibilityIdentifier("account-notifications-empty")
        } else {
          ForEach(notices) { notice in
            VStack(alignment: .leading) {
              Text(notice.title)
                .font(.headline)
                .accessibilityIdentifier("account-notice-\(notice.id)")
              Text(notice.body)
            }
          }
        }
      }

      Section {
        Button(role: .destructive) {
          Task {
            isSigningOut = true
            defer { isSigningOut = false }
            await session.signOut()
          }
        } label: {
          if isSigningOut {
            ProgressView()
          } else {
            Text("Sign out")
          }
        }
        .disabled(isSigningOut)
        .accessibilityIdentifier("account-logout")
      }

      Section {
        Text("API \(AppConfig.apiBaseURL.absoluteString)")
          .font(.footnote)
          .foregroundStyle(.secondary)
      }
    }
    .navigationTitle("Account")
    .task {
      await loadCards()
      addresses = await (try? APIClient.shared.addresses()) ?? []
      notices = await (try? APIClient.shared.notifications()) ?? []
    }
  }

  private func loadCards() async {
    do {
      cards = try await APIClient.shared.paymentMethods()
    } catch let error as APIError {
      errorMessage = error.message
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  private func saveCard() async {
    isSaving = true
    errorMessage = nil
    statusMessage = nil
    defer { isSaving = false }
    let card = CardInput(
      number: cardNumber.trimmingCharacters(in: .whitespacesAndNewlines),
      expMonth: Int(expMonth) ?? 0,
      expYear: Int(expYear) ?? 0,
      cvc: cvc.trimmingCharacters(in: .whitespacesAndNewlines)
    )
    do {
      _ = try await APIClient.shared.createPaymentMethod(card: card)
      statusMessage = "Card saved."
      cvc = ""
      await loadCards()
    } catch let error as APIError {
      errorMessage = error.message
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  private func saveAddress() async {
    let name = session.user?.name ?? "Marlow"
    do {
      try await APIClient.shared.createAddress(
        AddressInput(name: name, line1: addrLine1, city: addrCity, region: addrRegion, postalCode: addrPostal)
      )
      addrLine1 = ""
      addrCity = ""
      addrRegion = ""
      addrPostal = ""
      addresses = await (try? APIClient.shared.addresses()) ?? addresses
    } catch let error as APIError {
      errorMessage = error.message
    } catch {
      errorMessage = error.localizedDescription
    }
  }

  private func deleteAddress(_ id: String) async {
    try? await APIClient.shared.deleteAddress(id: id)
    addresses = await (try? APIClient.shared.addresses()) ?? []
  }

  private func makeDefault(_ id: String) async {
    try? await APIClient.shared.makeDefaultAddress(id: id)
    addresses = await (try? APIClient.shared.addresses()) ?? []
  }

  private func removeCard(_ id: String) async {
    errorMessage = nil
    statusMessage = nil
    do {
      try await APIClient.shared.deletePaymentMethod(id: id)
      statusMessage = "Card removed."
      await loadCards()
    } catch let error as APIError {
      errorMessage = error.message
    } catch {
      errorMessage = error.localizedDescription
    }
  }
}
