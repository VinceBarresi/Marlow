Feature: Product reviews

  Scenario: A review requires a purchase and a valid rating
    Given a customer is signed in
    When they review a product they have not bought
    Then the review is refused
    When they submit a rating outside the allowed range
    Then that rating is refused

  Scenario: A customer reviews a purchase and staff can hide it
    Given a product is available that this customer has not reviewed
    And a customer is signed in
    And they have bought that product
    When they review that product
    Then the review is visible
    When they review that product again
    Then the duplicate review is refused
    When staff hides that review
    Then the customer no longer sees that review
