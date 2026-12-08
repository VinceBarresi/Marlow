Feature: Back-in-stock alerts

  Scenario: A customer is notified when a watched product is received
    Given a customer is signed in
    And they are watching a product that is out of stock
    When staff receives that product
    Then the customer is notified that it is back in stock
