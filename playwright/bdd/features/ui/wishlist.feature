Feature: Wishlist

  Scenario: A customer saves a product and later removes it
    Given a customer is signed in
    And a product is available
    When they save that product to the wishlist
    Then the save is confirmed
    And the wishlist includes that product
    When they remove that product from the wishlist
    Then the wishlist no longer includes that product
