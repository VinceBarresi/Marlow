Feature: Sale

  Scenario: A customer can see the current sale
    Given a customer is signed in
    When they look up the current sale
    Then they see whether the sale is active, when it ends, and what it is called
