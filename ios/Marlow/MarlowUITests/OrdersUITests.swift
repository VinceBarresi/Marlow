import XCTest

final class OrdersUITests: XCTestCase {
  private let marlow = MarlowApp()

  override func setUpWithError() throws {
    continueAfterFailure = false
    marlow.launch()
    marlow.openShop()
  }

  func testShowsOrdersOrTheEmptyState() throws {
    marlow.openTab("tab-orders")
    let empty = marlow.element("orders-empty")
    let order = marlow.app.descendants(matching: .any).matching(
      NSPredicate(format: "identifier BEGINSWITH 'order-'")
    ).firstMatch
    let deadline = Date().addingTimeInterval(15)
    while Date() < deadline {
      if empty.exists || order.exists {
        return
      }
      RunLoop.current.run(until: Date().addingTimeInterval(0.25))
    }
    XCTAssertTrue(empty.exists || order.exists)
  }
}
