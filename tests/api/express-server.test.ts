import { describe, beforeEach, it, expect, afterEach } from "vitest";
import request from "supertest";

import { createExpressServer } from "../../src/api/express-server.ts";
import { GamePhase, GameSession } from "../../src/game-session.ts";

describe("The express server", () => {
  let sut: ReturnType<typeof createExpressServer>;

  beforeEach(() => {
    sut = createExpressServer();
  });

  afterEach(() => {
    GameSession.dispose();
  });

  describe("when calling the '/' endpoint", () => {
    it("returns the home page", async () => {
      const response = await request(sut).get("/");
      expect(response.type).toBe("text/html");
      expect(response.text).toContain("main.ts");
    });
  });

  describe("when calling POST /api/create-new-game", () => {
    it("creates a new game and returns 200", async () => {
      const response = await request(sut).post("/api/create-new-game").send({ name: "Test Game" });

      expect(response.status).toBe(200);
      expect(GameSession.get()?.getGameState()).toEqual({
        name: "Test Game",
        phase: GamePhase.SignUp,
        players: [],
      });
    });

    it("returns 400 when a game already exists", async () => {
      GameSession.create({ name: "Existing Game" });

      const response = await request(sut)
        .post("/api/create-new-game")
        .send({ name: "Second Game" });

      expect(response.status).toBe(400);
      expect(response.text).toBe("There already exists a game!");
    });
  });

  describe("when calling GET /api/game-state", () => {
    it("returns null when no game has been created", async () => {
      const response = await request(sut).get("/api/game-state");

      expect(response.status).toBe(200);
      expect(response.body).toBeNull();
    });

    it("returns the current game state when a game exists", async () => {
      GameSession.create({ name: "Test Game" });
      GameSession.get()!.registerPlayer("Alice");

      const response = await request(sut).get("/api/game-state");

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        name: "Test Game",
        phase: GamePhase.SignUp,
        players: ["Alice"],
      });
    });
  });

  describe("when calling GET /api/get-player-data", () => {
    it("returns null when no playerName cookie is present", async () => {
      GameSession.create({ name: "Test Game" });

      const response = await request(sut).get("/api/get-player-data");

      expect(response.status).toBe(200);
      expect(response.body).toBeNull();
    });

    it("returns null when no game exists", async () => {
      const response = await request(sut)
        .get("/api/get-player-data")
        .set("Cookie", ["playerName=Alice"]);

      expect(response.status).toBe(200);
      expect(response.body).toBeNull();
    });

    it("returns null when the player is not registered", async () => {
      GameSession.create({ name: "Test Game" });

      const response = await request(sut)
        .get("/api/get-player-data")
        .set("Cookie", ["playerName=Unknown"]);

      expect(response.status).toBe(200);
      expect(response.body).toBeNull();
    });

    it("returns the player data when the player is registered", async () => {
      GameSession.create({ name: "Test Game" });
      GameSession.get()!.registerPlayer("Alice");

      const response = await request(sut)
        .get("/api/get-player-data")
        .set("Cookie", ["playerName=Alice"]);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ name: "Alice" });
    });
  });

  describe("when calling POST /api/register-player", () => {
    it("returns 503 when no game has been created", async () => {
      const response = await request(sut).post("/api/register-player").send({ name: "Alice" });

      expect(response.status).toBe(503);
      expect(response.text).toBe("No game has been created yet!");
    });

    it("registers the player and sets the playerName cookie", async () => {
      GameSession.create({ name: "Test Game" });

      const response = await request(sut).post("/api/register-player").send({ name: "Alice" });

      expect(response.status).toBe(200);
      expect(GameSession.get()!.getGameState().players).toEqual(["Alice"]);

      const cookies = response.headers["set-cookie"] as unknown as string[];
      expect(cookies[0]).toContain("playerName=Alice");
      expect(cookies[0]).toContain("HttpOnly");
      expect(cookies[0]).toContain("SameSite=Strict");
      expect(cookies[0]).toContain("Max-Age=14400");
    });

    it("returns 503 when the player name is already registered", async () => {
      GameSession.create({ name: "Test Game" });
      GameSession.get()!.registerPlayer("Alice");

      const response = await request(sut).post("/api/register-player").send({ name: "Alice" });

      expect(response.status).toBe(503);
      expect(response.text).toBe("A player with this name has already registed.");
    });

    it("unregisters the previous player when a playerName cookie is present", async () => {
      GameSession.create({ name: "Test Game" });
      GameSession.get()!.registerPlayer("Alice");

      const response = await request(sut)
        .post("/api/register-player")
        .set("Cookie", ["playerName=Alice"])
        .send({ name: "Bob" });

      expect(response.status).toBe(200);
      expect(GameSession.get()!.getGameState().players).toEqual(["Bob"]);

      const cookies = response.headers["set-cookie"] as unknown as string[];
      expect(cookies[0]).toContain("playerName=Bob");
    });
  });

  describe("when calling GET /api/unregister-player", () => {
    it("returns 503 when no game has been created", async () => {
      const response = await request(sut)
        .get("/api/unregister-player")
        .set("Cookie", ["playerName=Alice"]);

      expect(response.status).toBe(503);
      expect(response.text).toBe("No game has been created yet!");
    });

    it("returns 202 when no playerName cookie is present", async () => {
      GameSession.create({ name: "Test Game" });

      const response = await request(sut).get("/api/unregister-player");

      expect(response.status).toBe(202);
    });

    it("unregisters the player and clears the playerName cookie", async () => {
      GameSession.create({ name: "Test Game" });
      GameSession.get()!.registerPlayer("Alice");

      const response = await request(sut)
        .get("/api/unregister-player")
        .set("Cookie", ["playerName=Alice"]);

      expect(response.status).toBe(200);
      expect(GameSession.get()!.getGameState().players).toEqual([]);

      const cookies = response.headers["set-cookie"] as unknown as string[];
      expect(cookies[0]).toContain("playerName=;");
      expect(cookies[0]).toContain("Max-Age=0");
      expect(cookies[0]).toContain("HttpOnly");
      expect(cookies[0]).toContain("SameSite=Strict");
    });
  });
});
