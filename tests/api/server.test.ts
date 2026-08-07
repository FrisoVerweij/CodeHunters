import { describe, beforeEach, it, expect } from "vitest";
import request, { type Response } from "supertest";

import { createServer } from "../../src/api/server";

describe("The backend server", () => {
  let sut: ReturnType<typeof createServer>;

  beforeEach(() => {
    sut = createServer();
  });

  describe("when calling the '/' endpoint", () => {
    let response: Response;

    beforeEach(async () => {
      response = await request(sut).get("/");
    });

    it("returns the home page", () => {
      expect(response.type).toBe("text/html");
      expect(response.text).toContain("main.ts");
    });
  });

  describe("when calling the /api/test endpoint", () => {
    let response: Response;

    beforeEach(async () => {
      response = await request(sut).get("/api/test");
    });

    it("returns the test string", () => {
      expect(response.text).toBe("This is some return text");
    });
  });
});
