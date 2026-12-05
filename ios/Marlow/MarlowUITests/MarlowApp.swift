import XCTest

struct MarlowApp {
  let app = XCUIApplication()

  /// In-stock catalog row. Search "clock" returns this SKU.
  static let clockSKU = "BED-10331"

  func launch() {
    app.launch()
  }

  func element(_ identifier: String) -> XCUIElement {
    app.descendants(matching: .any)[identifier]
  }

  func openShop() {
    XCTAssertTrue(waitForLoginOrShop(), "login or shop never appeared")
    if element("login-email").exists {
      element("login-submit").tap()
    }
    XCTAssertTrue(element("shop-search").waitForExistence(timeout: 20))
  }

  func openTab(_ identifier: String) {
    let tab = element(identifier)
    XCTAssertTrue(tab.waitForExistence(timeout: 5))
    tab.tap()
  }

  func searchShop(_ text: String) {
    let prompted = app.searchFields["Search products"]
    let field = prompted.exists ? prompted : app.searchFields.firstMatch
    if !field.exists {
      element("shop-search").tap()
    }
    let target = field.exists ? field : app.searchFields.firstMatch
    XCTAssertTrue(target.waitForExistence(timeout: 5), "shop search field")
    target.tap()
    target.typeText(text)
  }

  func openClock() {
    let row = element("product-\(Self.clockSKU)")
    if !row.exists {
      searchShop("clock")
    }
    XCTAssertTrue(row.waitForExistence(timeout: 15))
    row.tap()
    XCTAssertTrue(element("product-name").waitForExistence(timeout: 15))
  }

  func reveal(_ identifier: String) -> XCUIElement {
    let target = element(identifier)
    var swipes = 0
    while !target.exists, swipes < 6 {
      app.swipeUp()
      swipes += 1
    }
    return target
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
}
