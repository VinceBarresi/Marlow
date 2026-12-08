Feature: Gift receipt

  Scenario: A customer receives a receipt that includes their gift message
    Given a customer is signed in
    And they have a product in the cart
    When they check out with the gift message "With love"
    Then the order shows the gift message "With love"
    And they can download the receipt
