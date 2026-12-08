Feature: Wishlist

  Scenario: A customer saves a product and later removes it
    Given a customer is signed in
    When they save an available product to the wishlist
    Then the wishlist includes that product
    When they remove that product from the wishlist
    Then the wishlist no longer includes that product

  Scenario: Staff cannot use the wishlist
    Given a staff member is signed in
    When they open the wishlist
    Then the wishlist is refused
