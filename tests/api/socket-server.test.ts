import { describe, beforeEach, afterEach, it, expect, vi, MockInstance } from "vitest";
import http from "http";
import { io as createClient, type Socket as ClientSocket } from "socket.io-client";

import { createSocketServer } from "../../src/api/socket-server.ts";
import { GamePhase, GameSession } from "../../src/game-session.ts";

describe("The socket server", () => {
  let httpServer: http.Server;
  let socketServer: ReturnType<typeof createSocketServer>;
  let serverUrl: string;
  let clients: ClientSocket[];
  let broadcastSpy: MockInstance;

  beforeEach(async () => {
    clients = [];
    httpServer = http.createServer();
    socketServer = createSocketServer(httpServer);

    broadcastSpy = vi.spyOn(socketServer, "emit");

    await new Promise<void>((resolve) => {
      httpServer.listen(6000, () => resolve());
    });
    serverUrl = `http://localhost:6000`;
  });

  afterEach(async () => {
    for (const client of clients) {
      if (client.connected) client.disconnect();
      else client.close();
    }

    await new Promise<void>((resolve, reject) => {
      socketServer.close((err) => (err ? reject(err) : resolve()));
    });

    GameSession.dispose();
    vi.restoreAllMocks();
  });

  function connectClient(): Promise<ClientSocket> {
    return new Promise((resolve) => {
      const client = createClient(serverUrl);
      clients.push(client);
      client.on("connect", () => resolve(client));
    });
  }

  describe("when a client connects", () => {
    it("does not emit update-game-state when no game session exists", async () => {
      await connectClient();
      expect(broadcastSpy).not.toHaveBeenCalled();
    });

    it("broadcasts the current game state when a game session exists", async () => {
      GameSession.create({ name: "Test Game" });
      GameSession.get()!.registerPlayer("Alice");

      await connectClient();

      expect(broadcastSpy).toHaveBeenCalledExactlyOnceWith("update-game-state", {
        name: "Test Game",
        phase: GamePhase.SignUp,
        players: ["Alice"],
      });
    });

    it("broadcasts the updated game state to already connected clients", async () => {
      GameSession.create({ name: "Test Game" });
      GameSession.get()!.registerPlayer("Alice");

      const firstClient = await connectClient();
      const nextStatePromise = new Promise((resolve) => {
        firstClient.once("update-game-state", resolve);
      });

      GameSession.get()!.registerPlayer("Bob");
      await connectClient();

      expect(await nextStatePromise).toEqual({
        name: "Test Game",
        phase: GamePhase.SignUp,
        players: ["Alice", "Bob"],
      });

      expect(broadcastSpy).toHaveBeenNthCalledWith(1, "update-game-state", {
        name: "Test Game",
        phase: GamePhase.SignUp,
        players: ["Alice"],
      });

      expect(broadcastSpy).toHaveBeenNthCalledWith(2, "update-game-state", {
        name: "Test Game",
        phase: GamePhase.SignUp,
        players: ["Alice", "Bob"],
      });
    });
  });

  describe("when a client disconnects", () => {
    it("does not emit update-game-state when no game session exists", async () => {
      const leavingClient = await connectClient();
      leavingClient.disconnect();

      expect(broadcastSpy).not.toHaveBeenCalled();
    });

    it("broadcasts the updated game state to remaining clients", async () => {
      GameSession.create({ name: "Test Game" });
      GameSession.get()!.registerPlayer("Alice");
      GameSession.get()!.registerPlayer("Bob");

      const remainingClient = await connectClient();
      const leavingClient = await connectClient();

      const nextStatePromise = new Promise((resolve) => {
        remainingClient.once("update-game-state", resolve);
      });

      GameSession.get()!.unregisterPlayer("Bob");
      leavingClient.disconnect();

      expect(await nextStatePromise).toEqual({
        name: "Test Game",
        phase: GamePhase.SignUp,
        players: ["Alice"],
      });

      expect(broadcastSpy).toHaveBeenLastCalledWith("update-game-state", {
        name: "Test Game",
        phase: GamePhase.SignUp,
        players: ["Alice"],
      });
    });
  });
});
