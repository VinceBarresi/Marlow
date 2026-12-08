Feature: Flash sale

  Scenario: A customer sees the active flash sale
    Given a customer is signed in
    And a flash sale labeled "E2E flash sale" is active
    When they open the shop
    Then they see the sale "E2E flash sale"
