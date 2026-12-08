@mock-ui
Feature: Orders

  Scenario: A customer with no orders sees an empty list
    Given a customer is signed in
    And they have no orders
    When they view their orders
    Then they see that they have no orders
