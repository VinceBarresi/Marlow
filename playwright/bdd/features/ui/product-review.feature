@mock-ui
Feature: Product review

  Scenario: A customer posts a review
    Given a customer is signed in
    And a product is ready for a review
    When they post a review of that product
    Then they see that the review was posted
