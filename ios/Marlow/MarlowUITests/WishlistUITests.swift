import XCTest

final class WishlistUITests: XCTestCase {
  private let marlow = MarlowApp()

  override func setUpWithError() throws {
    continueAfterFailure = false
    marlow.launch()
    marlow.openShop()
  }

  func testSavesTheClock() throws {
    marlow.openClock()
    if marlow.element("product-wishlist-add").exists {
      marlow.element("product-wishlist-add").tap()
      XCTAssertTrue(marlow.element("product-wishlist-message").waitForExistence(timeout: 10))
    } else {
      XCTAssertTrue(marlow.reveal("product-wishlist-remove").exists)
    }

    marlow.openTab("tab-wishlist")
    let item = marlow.element("wishlist-item-\(MarlowApp.clockSKU)")
    XCTAssertTrue(item.waitForExistence(timeout: 15))
  }
}
