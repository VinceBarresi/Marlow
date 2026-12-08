Feature: Shipping

  Scenario: A customer can track a shipment they are allowed to see
    Given a customer has a shipped order
    When they track that shipment
    Then they see the shipment is in transit

  Scenario: Tracking requires a signed-in customer
    When someone who is not signed in asks to track a shipment
    Then tracking is refused
