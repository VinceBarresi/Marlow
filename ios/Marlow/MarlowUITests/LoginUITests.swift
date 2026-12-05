import XCTest

final class LoginUITests: XCTestCase {
  private let marlow = MarlowApp()

  override func setUpWithError() throws {
    continueAfterFailure = false
    marlow.launch()
  }

  func testSignsInAndOpensTheShop() throws {
    marlow.openShop()
    XCTAssertTrue(marlow.element("shop-search").exists)
  }

  func testSignsOutFromAccount() throws {
    marlow.openShop()
    marlow.openTab("tab-account")

    XCTAssertTrue(marlow.element("account-email").waitForExistence(timeout: 10))
    let logout = marlow.reveal("account-logout")
    XCTAssertTrue(logout.exists)
    logout.tap()

    XCTAssertTrue(marlow.element("login-submit").waitForExistence(timeout: 10))
  }
}
