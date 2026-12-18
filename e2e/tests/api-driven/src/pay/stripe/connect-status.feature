@stripe
Feature: Stripe Connect status

  Background:
    Given a team on Stripe with a connected account

  Scenario: A team with a single account sees it as connected
    Given I am an editor for the team
    When I check the team's Stripe Connect status
    Then the team's account is reported as connected
    And the status does not list the team's accounts
