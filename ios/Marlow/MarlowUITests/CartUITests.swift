import XCTest

final class CartUITests: XCTestCase {
  private let marlow = MarlowApp()

  override func setUpWithError() throws {
    continueAfterFailure = false
    marlow.launch()
    marlow.openShop()
  }

  func testAddsTheClockToTheCart() throws {
    marlow.openClock()
    let add = marlow.reveal("product-add")
    XCTAssertTrue(add.exists)
    add.tap()

    marlow.openTab("tab-cart")
    let item = marlow.element("cart-item-\(MarlowApp.clockSKU)")
    XCTAssertTrue(item.waitForExistence(timeout: 15))
    XCTAssertTrue(marlow.element("cart-subtotal").waitForExistence(timeout: 5))
  }

  func testCheckoutFormShowsTheShipToFields() throws {
    marlow.openTab("tab-cart")
    let checkout = marlow.reveal("cart-checkout")
    if !checkout.exists {
      marlow.openTab("tab-shop")
      marlow.openClock()
      marlow.reveal("product-add").tap()
      marlow.openTab("tab-cart")
    }
    let ready = marlow.reveal("cart-checkout")
    XCTAssertTrue(ready.exists)
    ready.tap()

    XCTAssertTrue(marlow.element("checkout-name").waitForExistence(timeout: 10))
    XCTAssertTrue(marlow.reveal("gift-message").exists)
  }
}
