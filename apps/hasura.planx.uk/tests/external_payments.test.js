import { introspectAs } from "./utils.js";

describe("external_payments", () => {
  describe("public", () => {
    let i;
    beforeAll(async () => {
      i = await introspectAs("public");
    });

    test("cannot query external payments", () => {
      expect(i.queries).not.toContain("external payments");
    });

    test("cannot update external payments", () => {
      expect(i.mutations).not.toContain("update_external_payments");
    });

    test("cannot delete external payments", async () => {
      expect(i.mutations).not.toContain("delete_external_payments");
    });

    test("cannot insert external payments", async () => {
      expect(i.mutations).not.toContain("insert_external_payments");
      expect(i.mutations).not.toContain("insert_external_payments_one");
    });
  });

  describe("admin", () => {
    let i;
    beforeAll(async () => {
      i = await introspectAs("admin");
    });

    test("has full access to query and mutate external payments", () => {
      expect(i.mutations).toContain("insert_external_payments");
      expect(i.mutations).toContain("insert_external_payments_one");
      expect(i.mutations).toContain("update_external_payments");
      expect(i.mutations).toContain("update_external_payments_many");
      expect(i.mutations).toContain("delete_external_payments");
    });
  });

  describe("platformAdmin", () => {
    let i;
    beforeAll(async () => {
      i = await introspectAs("platformAdmin");
    });

    test("cannot query external payments", () => {
      expect(i.queries).not.toContain("external payments");
    });

    test("cannot insert external payments", async () => {
      expect(i.mutations).not.toContain("insert_external_payments");
      expect(i.mutations).not.toContain("insert_external_payments_one");
    });

    test("cannot delete external payments", async () => {
      expect(i.mutations).not.toContain("delete_external_payments");
    });

    test("cannot update external payments", async () => {
      expect(i.mutations).not.toContain("update_external_payments");
      expect(i.mutations).not.toContain("update_external_payments_many");
    });
  });

  describe("teamEditor", () => {
    let i;
    beforeAll(async () => {
      i = await introspectAs("teamEditor");
    });

    test("cannot query external payments", () => {
      expect(i.queries).not.toContain("external payments");
    });

    test("cannot insert external payments", async () => {
      expect(i.mutations).not.toContain("insert_external_payments");
      expect(i.mutations).not.toContain("insert_external_payments_one");
    });

    test("cannot delete external payments", async () => {
      expect(i.mutations).not.toContain("delete_external_payments");
    });

    test("cannot update external payments", async () => {
      expect(i.mutations).not.toContain("update_external_payments");
      expect(i.mutations).not.toContain("update_external_payments_many");
    });
  });

  describe("teamAdmin", () => {
    let i;
    beforeAll(async () => {
      i = await introspectAs("teamAdmin");
    });

    test("cannot query external payments", () => {
      expect(i.queries).not.toContain("external payments");
    });

    test("cannot insert external payments", async () => {
      expect(i.mutations).not.toContain("insert_external_payments");
      expect(i.mutations).not.toContain("insert_external_payments_one");
    });

    test("cannot delete external payments", async () => {
      expect(i.mutations).not.toContain("delete_external_payments");
    });

    test("cannot update external payments", async () => {
      expect(i.mutations).not.toContain("update_external_payments");
      expect(i.mutations).not.toContain("update_external_payments_many");
    });
  });

  describe("api", () => {
    let i;
    beforeAll(async () => {
      i = await introspectAs("api");
    });

    test("cannot query external payments", () => {
      expect(i.queries).not.toContain("external payments");
    });

    test("cannot insert external payments", async () => {
      expect(i.mutations).not.toContain("insert_external_payments");
      expect(i.mutations).not.toContain("insert_external_payments_one");
    });

    test("cannot delete external payments", async () => {
      expect(i.mutations).not.toContain("delete_external_payments");
    });

    test("cannot update external payments", async () => {
      expect(i.mutations).not.toContain("update_external_payments");
      expect(i.mutations).not.toContain("update_external_payments_many");
    });
  });
});
