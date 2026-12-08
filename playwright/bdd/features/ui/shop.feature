Feature: Shop

  Scenario: A signed-in customer sees the shop
    Given a customer is signed in
    When they open the shop
    Then they see the shop
    And the shop shows they are signed in
