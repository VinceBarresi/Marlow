Feature: Payments

  Scenario: A customer saves a card and later removes it
    Given a customer is signed in
    When they save a card
    Then that card is saved and they can remove it

  Scenario: A customer pays for an order
    Given a customer is signed in
    And they have a product in the cart
    When they pay with a valid card
    Then the order is paid

  Scenario: A declined card does not complete the order
    Given a customer is signed in
    And they have a product in the cart
    When they pay with a declined card
    Then the payment is declined

  Scenario: Saved cards require a signed-in customer
    When someone who is not signed in asks for saved cards
    Then saved cards are refused
