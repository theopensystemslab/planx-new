@payment-invoices
Feature: Payment invoice numbering

  Invoice numbers are allocated by the set_payment_invoice_number trigger, as <PX|OSL>-<year>-INV-<reference>-<number>

  Scenario: Invoices are numbered in sequence under the team reference code, with a sequence per kind
    Given a team with slug "e2e-payment-invoices" and reference code "E2EPI"
    When the team invoices these payments:
      | payment  | kind            |
      | pi_e2e_1 | payer_invoice   |
      | pi_e2e_2 | payer_invoice   |
      | pi_e2e_1 | council_invoice |
    Then the invoice numbers are:
      | invoice number           |
      | PX-2026-INV-E2EPI-00001  |
      | PX-2026-INV-E2EPI-00002  |
      | OSL-2026-INV-E2EPI-00001 |

  Scenario: Invoicing a payment again reuses its number
    Given a team with slug "e2e-payment-invoices" and reference code "E2EPI"
    When the team invoices these payments:
      | payment  | kind          |
      | pi_e2e_1 | payer_invoice |
      | pi_e2e_1 | payer_invoice |
      | pi_e2e_2 | payer_invoice |
    Then the invoice numbers are:
      | invoice number          |
      | PX-2026-INV-E2EPI-00001 |
      |                         |
      | PX-2026-INV-E2EPI-00002 |
    And payment "pi_e2e_1" has one "payer_invoice", numbered "PX-2026-INV-E2EPI-00001"

  Scenario: Invoices for a team without a reference code are numbered under its slug
    Given a team with slug "e2e-payment-invoices-no-ref" and no reference code
    When the team invoices these payments:
      | payment         | kind          |
      | pi_e2e_no_ref_1 | payer_invoice |
      | pi_e2e_no_ref_2 | payer_invoice |
    Then the invoice numbers are:
      | invoice number                                |
      | PX-2026-INV-E2E-PAYMENT-INVOICES-NO-REF-00001 |
      | PX-2026-INV-E2E-PAYMENT-INVOICES-NO-REF-00002 |
