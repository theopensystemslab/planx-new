import supertest from "supertest";

import app from "../../server.js";
import { queryMock } from "../../tests/graphqlQueryMock.js";

const ENDPOINT = "/resolve-notification";

// Triggered via Hasura scheduled event, so wrapped in `payload` with Hasura auth headers
const validBody = {
  payload: {
    flowId: "1",
    type: "updated_templated_flow",
    resolvedBy: 1,
  },
};

describe("authentication, validation and error handling", () => {
  it("fails without correct authentication", async () => {
    await supertest(app)
      .post(ENDPOINT)
      .send(validBody)
      .expect(401)
      .then((res) => {
        expect(res.body).toEqual({ error: "Unauthorised" });
      });
  });

  it("returns an error if required properties are missing in the request body", async () => {
    await supertest(app)
      .post(ENDPOINT)
      .set({ Authorization: process.env.HASURA_PLANX_API_KEY! })
      .send({ payload: {} })
      .expect(400)
      .then((res) => {
        expect(res.body.issues).toContainEqual(
          expect.objectContaining({
            path: ["body", "payload", "flowId"],
            code: "invalid_type",
          }),
        );
        expect(res.body.issues).toContainEqual(
          expect.objectContaining({
            path: ["body", "payload", "type"],
            code: "invalid_type",
          }),
        );
      });
  });

  it("returns an error if the update fails", async () => {
    queryMock.mockQuery({
      name: "UpdateNotifications",
      matchOnVariables: false,
      data: {},
      graphqlErrors: [{ message: "Something went wrong" }],
    });

    await supertest(app)
      .post(ENDPOINT)
      .set({ Authorization: process.env.HASURA_PLANX_API_KEY! })
      .send(validBody)
      .expect(500)
      .then((res) => {
        expect(res.body.error).toMatch(
          /Failed to resolve updated_templated_flow notification/,
        );
      });
  });
});

describe("success", () => {
  it("resolves a flow's open notifications of the given type", async () => {
    queryMock.mockQuery({
      name: "UpdateNotifications",
      matchOnVariables: false,
      data: {
        notifications: {
          returning: [{ id: 1 }, { id: 2 }],
        },
      },
    });

    await supertest(app)
      .post(ENDPOINT)
      .set({ Authorization: process.env.HASURA_PLANX_API_KEY! })
      .send(validBody)
      .expect(200)
      .then((res) => {
        expect(res.body).toEqual({
          message:
            "Successfully resolved updated_templated_flow notification(s) for flow ID 1",
          data: [{ id: 1 }, { id: 2 }],
        });
      });
  });
});
