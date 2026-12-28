import io, { Socket } from "socket.io-client";
import type { PlayerData } from "./player-data";
import { useGameStateStore } from "./stores/game-state-store";
import type { GameState } from "./game-session";

export class PlayerSessionController {
  private ioConnection: Socket;

  private constructor(public playerData: PlayerData) {
    this.ioConnection = io();

    const gameStateStore = useGameStateStore();

    this.ioConnection.on("update-game-state", (gameState: GameState) => {
      gameStateStore.gameState = gameState;
    });
  }

  static async reconnect() {
    const playerData = await fetch("/api/get-player-data").then<PlayerData | null>(
      async (response) => await response.json(),
    );

    if (playerData == null) return null;

    return new PlayerSessionController(playerData);
  }

  static async registerAndConnect(playerName: string) {
    const response = await fetch("/api/register-player", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: playerName }),
    });

    if (!response.ok) {
      throw new Error("Something went wrong while registering.");
    }

    return new PlayerSessionController({ name: playerName });
  }

  async unregisterAndClose() {
    await fetch("/api/unregister-player");
    this.ioConnection?.close();
  }
}
