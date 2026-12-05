import XCTest

final class ShopUITests: XCTestCase {
  private let marlow = MarlowApp()

  override func setUpWithError() throws {
    continueAfterFailure = false
    marlow.launch()
    marlow.openShop()
  }

  func testShowsTheSaleBanner() throws {
    let banner = marlow.reveal("sale-banner")
    if banner.exists {
      XCTAssertTrue(marlow.element("sale-label").exists)
      XCTAssertTrue(marlow.element("sale-countdown").exists)
      return
    }
    XCTAssertTrue(marlow.element("sale-ended").exists)
  }

  func testSearchFindsTheClock() throws {
    marlow.searchShop("clock")
    XCTAssertTrue(marlow.element("product-\(MarlowApp.clockSKU)").waitForExistence(timeout: 15))
  }
}
