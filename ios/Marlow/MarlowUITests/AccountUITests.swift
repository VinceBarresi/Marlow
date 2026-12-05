import XCTest

final class AccountUITests: XCTestCase {
  private let marlow = MarlowApp()

  override func setUpWithError() throws {
    continueAfterFailure = false
    marlow.launch()
    marlow.openShop()
  }

  func testShowsTheSignedInEmail() throws {
    marlow.openTab("tab-account")
    let email = marlow.element("account-email")
    XCTAssertTrue(email.waitForExistence(timeout: 10))
    XCTAssertTrue(email.label.localizedCaseInsensitiveContains("marlow.test"))
  }
}
