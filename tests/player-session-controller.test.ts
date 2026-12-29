import { describe, beforeEach, afterEach, it, expect, vi, type MockInstance } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import io from "socket.io-client";

import { PlayerSessionController } from "../src/player-session-controller.ts";
import { useGameStateStore } from "../src/stores/game-state-store.ts";
import { GamePhase, type GameState } from "../src/game-session.ts";

vi.mock("socket.io-client", () => ({
  default: vi.fn(),
}));

describe("The PlayerSessionController", () => {
  let socketOnSpy: MockInstance;
  let socketCloseSpy: MockInstance;
  let fetchMock: MockInstance;
  let socketHandlers: Record<string, (data: GameState) => void>;

  beforeEach(() => {
    setActivePinia(createPinia());

    socketHandlers = {};
    socketOnSpy = vi.fn((event: string, handler: (data: GameState) => void) => {
      socketHandlers[event] = handler;
    });
    socketCloseSpy = vi.fn();

    vi.mocked(io).mockReturnValue({
      on: socketOnSpy,
      close: socketCloseSpy,
    } as any);

    fetchMock = vi.fn(async () => ({ ok: true, json: async () => null }));

    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe("when attempting to reconnect", () => {
    it("throws an error and does not open a socket when reconnecting fails", async () => {
      fetchMock.mockResolvedValue({ ok: false });

      await expect(PlayerSessionController.reconnect()).rejects.toThrow(
        "Something went wrong while reconnecting.",
      );
      expect(io).not.toHaveBeenCalled();
    });

    it("returns null and does not open a socket when no player data is returned", async () => {
      const controller = await PlayerSessionController.reconnect();

      expect(fetchMock).toHaveBeenCalledWith("/api/get-player-data");
      expect(controller).toBeNull();
      expect(io).not.toHaveBeenCalled();
    });

    it("returns a controller and connects to the socket when player data exists", async () => {
      fetchMock.mockResolvedValue({ ok: true, json: async () => ({ name: "Alice" }) });

      const controller = await PlayerSessionController.reconnect();

      expect(controller).toBeInstanceOf(PlayerSessionController);
      expect(controller?.playerData).toEqual({ name: "Alice" });
      expect(io).toHaveBeenCalledOnce();
      expect(socketOnSpy).toHaveBeenCalledWith("update-game-state", expect.any(Function));
    });

    it("updates the game state store when receiving update-game-state", async () => {
      fetchMock.mockResolvedValue({ ok: true, json: async () => ({ name: "Alice" }) });

      await PlayerSessionController.reconnect();
      const gameStateStore = useGameStateStore();

      const updatedState: GameState = {
        name: "Test Game",
        phase: GamePhase.SignUp,
        players: ["Alice", "Bob"],
      };
      socketHandlers["update-game-state"](updatedState);

      expect(gameStateStore.gameState).toEqual(updatedState);
    });
  });

  describe("when registering and connecting", () => {
    it("registers the player, connects to the socket, and returns a controller", async () => {
      const controller = await PlayerSessionController.registerAndConnect("Alice");

      expect(fetchMock).toHaveBeenCalledWith("/api/register-player", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Alice" }),
      });
      expect(controller).toBeInstanceOf(PlayerSessionController);
      expect(controller.playerData).toEqual({ name: "Alice" });
      expect(io).toHaveBeenCalledOnce();
      expect(socketOnSpy).toHaveBeenCalledWith("update-game-state", expect.any(Function));
    });

    it("throws an error and does not open a socket when registration fails", async () => {
      fetchMock.mockResolvedValue({ ok: false });

      await expect(PlayerSessionController.registerAndConnect("Alice")).rejects.toThrow(
        "Something went wrong while registering. No connection was made.",
      );
      expect(io).not.toHaveBeenCalled();
    });
  });

  describe("when unregistering and disconneting", () => {
    it("calls /api/unregister-player and closes the socket connection", async () => {
      const controller = await PlayerSessionController.registerAndConnect("Alice");

      await controller.unregisterAndDisconnect();

      expect(fetchMock).toHaveBeenCalledWith("/api/unregister-player");
      expect(socketCloseSpy).toHaveBeenCalledOnce();
    });

    it("throws an error and keeps the socket open when unregistering fails", async () => {
      const controller = await PlayerSessionController.registerAndConnect("Alice");
      fetchMock.mockResolvedValue({ ok: false });

      await expect(controller.unregisterAndDisconnect()).rejects.toThrow(
        "Something went wrong while unregistering. The connection is still alive.",
      );
      expect(socketCloseSpy).not.toHaveBeenCalled();
    });
  });
});
