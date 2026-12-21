import { introspectAs } from "./utils.js";

describe("payment_refunds", () => {
  describe("public", () => {
    let i;
    beforeAll(async () => {
      i = await introspectAs("public");
    });

    test("cannot query payment_refunds", () => {
      expect(i.queries).not.toContain("payment_refunds");
    });

    test("cannot create, update, or delete payment_refunds", () => {
      expect(i).toHaveNoMutationsFor("payment_refunds");
    });
  });

  describe("admin", () => {
    let i;
    beforeAll(async () => {
      i = await introspectAs("admin");
    });

    test("has full access to query and mutate payment_refunds", () => {
      expect(i.queries).toContain("payment_refunds");
      expect(i.mutations).toContain("insert_payment_refunds");
      expect(i.mutations).toContain("update_payment_refunds");
      expect(i.mutations).toContain("delete_payment_refunds");
    });
  });

  // Refunds are shown to editors in the submissions log views
  describe.each([
    "platformAdmin",
    "teamAdmin",
    "teamEditor",
    "teamViewer",
    "analyst",
  ])("%s", (role) => {
    let i;
    beforeAll(async () => {
      i = await introspectAs(role);
    });

    test("cannot query payment_refunds", () => {
      expect(i.queries).not.toContain("payment_refunds");
    });

    test("cannot create, update, or delete payment_refunds", () => {
      expect(i).toHaveNoMutationsFor("payment_refunds");
    });
  });

  describe("api", () => {
    let i;
    beforeAll(async () => {
      i = await introspectAs("api");
    });

    test("can query payment_refunds", () => {
      expect(i.queries).toContain("payment_refunds");
    });

    // Recorded by the Stripe webhook
    test("can insert payment_refunds", () => {
      expect(i.mutations).toContain("insert_payment_refunds");
    });

    // To record the refund to the payer, and its status
    test("can update payment_refunds", () => {
      expect(i.mutations).toContain("update_payment_refunds");
    });

    test("cannot delete payment_refunds", () => {
      expect(i.mutations).not.toContain("delete_payment_refunds");
    });
  });
});
