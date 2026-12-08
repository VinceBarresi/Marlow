Feature: Gift receipt

  Scenario: An order keeps the gift message and the receipt includes it
    Given a customer is signed in
    And they have a product in the cart
    When they check out with the gift message "Happy birthday"
    Then the order keeps the gift message "Happy birthday"
    And the receipt includes the gift message "Happy birthday"
