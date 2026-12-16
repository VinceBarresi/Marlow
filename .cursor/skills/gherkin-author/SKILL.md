---
name: gherkin-author
description: >-
  Writes Marlow Cucumber features in declarative Gherkin for Playwright and
  Cypress. Use when the user asks for Gherkin, a Cucumber feature, a .feature
  file, a scenario, or playwright-bdd or Cypress cucumber steps. Follows
  Cucumber's "Writing better Gherkin" (describe behaviour, declarative style).
---

# Gherkin author

Write behaviour, not the procedure that implements it. Source: [Writing better Gherkin](https://cucumber.io/docs/bdd/better-gherkin/).

## Instructions

1. Follow [`.cursor/rules/tests.mdc`](../../rules/tests.mdc) for paths, seed logins, `npm run playwright:bdd`, and `npm run cypress:bdd`.
2. Features: `playwright/bdd/features/ui/*.feature` or `playwright/bdd/features/api/*.feature`. Playwright steps: `playwright/bdd/steps/ui/` or `playwright/bdd/steps/api/`. Extend the existing `createBdd` world in `fixtures.ts`. Do not import `Given` / `When` / `Then` from `@cucumber/cucumber`.
3. Cypress runs those same features. Its steps live in `cypress/bdd/steps/ui/` and `cypress/bdd/steps/api/` and import `Given` / `When` / `Then` from `@badeball/cypress-cucumber-preprocessor`. UI and API Cypress configs load one step folder each, so the same phrase can differ by layer. Use `loginAsCustomer("e2e")` in UI steps and `loginAsCustomer("api")` in API steps. Run `npm run cypress:bdd`.
4. Edit the feature and both step definitions. Never edit `playwright/bdd/.features-gen`.
5. Describe what the customer or staff member can do and what outcome they get. Hide keystrokes, selectors, URLs, status codes, JSON keys, fixture emails, and SKUs inside step definitions.
6. Ask of every line: “Will this wording need to change if the implementation does?” If yes, rewrite it.
7. One idea per step. The feature folder already says UI or API — do not repeat “over the API”, “through the login form”, or “on the page” in the scenario.
8. Keep a concrete business value in the scenario when it is the behaviour (a gift message, a sale label). Put incidental values (which in-stock product, which test card, which runner customer) in the step.
9. Double quotes only (`quotes: "double"` in `playwright.config.ts`). Tags such as `@mock-ui` and `@mode:serial` stay on the feature; they are execution, not prose.
10. After adding or renaming steps, run `npx bddgen` so generated specs match. Mention `npm run playwright:bdd` and `npm run cypress:bdd`.

## Declarative shape

```gherkin
Feature: Gift receipt

  Scenario: A customer receives a receipt that includes their gift message
    Given a customer has a product in the cart
    When they check out with a gift message
    Then the order shows that gift message
    And they can download the receipt
```

The step definition owns the message text, the product, the checkout form, and the download.

## Avoid

```gherkin
Given I am signed in as the Playwright customer
When I open "/checkout"
And I enter "With love" in the "gift message" field
And I press "Place order"
Then the URL matches /orders/.+/confirmed
And the API responds with status 201
```

That scenario breaks when the form, the path, or the status code changes, and it does not say what the customer got.

## Same behaviour, two layers

| Layer | Scenario says              | Step does                                             |
| ----- | -------------------------- | ----------------------------------------------------- |
| UI    | the customer sees the shop | page object, `data-testid`                            |
| API   | the checkout is paid       | HTTP status and body, fixtures in `cypress/fixtures/` |

Do not copy a Playwright spec line-for-line into Gherkin. Cover the same journey in business language.

## Checklist

- [ ] Scenario reads as behaviour, not a script
- [ ] No selectors, routes, status codes, or runner emails in the feature
- [ ] Incidental data lives in the step definition
- [ ] Playwright steps use the existing `createBdd` world
- [ ] Cypress steps exist for the same phrases, in the matching ui or api folder
- [ ] Generated specs were not edited
