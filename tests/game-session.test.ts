import { describe, afterEach, it, expect } from "vitest";
import { GamePhase, GameSession } from "../src/game-session.ts";

describe("The GameSession", () => {
  afterEach(() => {
    GameSession.dispose();
  });

  it("returns null from get() when no session has been created", () => {
    expect(GameSession.get()).toBeNull();
  });

  it("creates and returns a shared session with create()", () => {
    GameSession.create({ name: "Test Game" });

    expect(GameSession.get()).toBeInstanceOf(GameSession);
    expect(GameSession.get()?.getGameState()).toEqual({
      name: "Test Game",
      phase: GamePhase.SignUp,
      players: [],
    });
  });

  it("throws when create() is called while a session already exists", () => {
    GameSession.create({ name: "First Game" });

    expect(() => GameSession.create({ name: "Second Game" })).toThrow(
      "Game client has already been created.",
    );
  });

  it("clears the shared session with dispose()", () => {
    GameSession.create({ name: "Test Game" });
    GameSession.dispose();

    expect(GameSession.get()).toBeNull();

    GameSession.create({ name: "New Game" });
    expect(GameSession.get()?.getGameState().name).toBe("New Game");
  });

  describe("when getting the game state", () => {
    it("returns the current name, phase, and a copy of players", () => {
      const session = new GameSession({ name: "Test Game" });
      session.registerPlayer("Alice");

      const state = session.getGameState();
      expect(state).toEqual({
        name: "Test Game",
        phase: GamePhase.SignUp,
        players: ["Alice"],
      });

      state.players.push("Mutated");
      expect(session.getGameState().players).toEqual(["Alice"]);
    });
  });

  describe("when getting a specific player's data", () => {
    it("returns null when the player is not registered", () => {
      const session = new GameSession({ name: "Test Game" });

      expect(session.getPlayerData("Unknown")).toBeNull();
    });

    it("returns the player data when the player is registered", () => {
      const session = new GameSession({ name: "Test Game" });
      session.registerPlayer("Alice");

      expect(session.getPlayerData("Alice")).toEqual({ name: "Alice" });
    });
  });

  describe("when registering a player", () => {
    it("adds a new player to the session", () => {
      const session = new GameSession({ name: "Test Game" });

      session.registerPlayer("Alice");
      session.registerPlayer("Bob");

      expect(session.getGameState().players).toEqual(["Alice", "Bob"]);
    });

    it("throws when registering a duplicate player name", () => {
      const session = new GameSession({ name: "Test Game" });
      session.registerPlayer("Alice");

      expect(() => session.registerPlayer("Alice")).toThrow("This username is already taken.");
    });

    it("throws when the game phase is not SignUp", () => {
      const session = new GameSession({ name: "Test Game" });
      (session as any).phase = GamePhase.Playing;

      expect(() => session.registerPlayer("Alice")).toThrow(
        "Cannot sign up, the game has already started.",
      );
    });
  });

  describe("when unregistering a player", () => {
    it("removes an existing player from the session", () => {
      const session = new GameSession({ name: "Test Game" });
      session.registerPlayer("Alice");
      session.registerPlayer("Bob");

      session.unregisterPlayer("Alice");

      expect(session.getGameState().players).toEqual(["Bob"]);
    });

    it("throws when removing a player that does not exist", () => {
      const session = new GameSession({ name: "Test Game" });

      expect(() => session.unregisterPlayer("Unknown")).toThrow(
        "Cannot remove player, this player does not exist.",
      );
    });

    it("throws when the game phase is not SignUp", () => {
      const session = new GameSession({ name: "Test Game" });
      session.registerPlayer("Alice");
      (session as any).phase = GamePhase.Playing;

      expect(() => session.unregisterPlayer("Alice")).toThrow(
        "Cannot remove player, the game has already started.",
      );
    });
  });
});
