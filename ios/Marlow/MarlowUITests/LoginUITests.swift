import XCTest

final class LoginUITests: XCTestCase {
  private let app = XCUIApplication()

  override func setUpWithError() throws {
    continueAfterFailure = false
    app.launch()
  }

  func testSignsInAndOpensTheShop() throws {
    openShop()
    XCTAssertTrue(element("shop-search").exists)
  }

  func testSignsOutFromAccount() throws {
    openShop()

    let account = element("tab-account")
    XCTAssertTrue(account.waitForExistence(timeout: 5))
    account.tap()

    XCTAssertTrue(element("account-email").waitForExistence(timeout: 10))
    let logout = reveal("account-logout")
    XCTAssertTrue(logout.exists)
    logout.tap()

    XCTAssertTrue(element("login-submit").waitForExistence(timeout: 10))
  }

  private func openShop() {
    XCTAssertTrue(waitForLoginOrShop(), "login or shop never appeared")
    if element("login-email").exists {
      element("login-submit").tap()
    }
    XCTAssertTrue(element("shop-search").waitForExistence(timeout: 20))
  }

  private func waitForLoginOrShop() -> Bool {
    let deadline = Date().addingTimeInterval(20)
    while Date() < deadline {
      if element("login-email").exists || element("shop-search").exists {
        return true
      }
      RunLoop.current.run(until: Date().addingTimeInterval(0.25))
    }
    return element("login-email").exists || element("shop-search").exists
  }

  private func reveal(_ identifier: String) -> XCUIElement {
    let target = element(identifier)
    var swipes = 0
    while !target.exists, swipes < 6 {
      app.swipeUp()
      swipes += 1
    }
    return target
  }

  private func element(_ identifier: String) -> XCUIElement {
    app.descendants(matching: .any)[identifier]
  }
}
