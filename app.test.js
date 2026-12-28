const request = require("supertest");
const app = require("./app");

describe("Backend service endpoints", () => {
  it("responds with status ok on GET /api/health", async () => {
    const response = await request(app).get("/api/health");
    expect(response.statusCode).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });

  it("exposes service metadata on GET /", async () => {
    const response = await request(app).get("/");
    expect(response.statusCode).toBe(200);
    expect(response.body.health).toBe("/api/health");
  });
});
