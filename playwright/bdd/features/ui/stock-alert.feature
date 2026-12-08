Feature: Back-in-stock notice

  Scenario: A customer sees a notice when a watched product is back
    Given a customer has a back-in-stock notice
    When they sign in
    Then they see that notice
