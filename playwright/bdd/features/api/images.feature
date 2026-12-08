@mode:serial
Feature: Product images

  Scenario: A catalog photo can be viewed by anyone
    Given a customer is signed in
    When they look at a product that has a photo
    Then anyone can view that photo

  Scenario: Staff adds a catalog photo
    Given a staff member is signed in
    When they add a photo of the Black Analog Alarm Clock
    Then that photo is shown on the product

  Scenario: Staff removes a catalog photo
    Given a staff member is signed in
    When they remove the photo of the Black Analog Alarm Clock
    Then that photo is no longer shown

  Scenario: A customer cannot change catalog photos
    Given a customer is signed in
    When they try to add a product photo
    Then the photo change is refused
