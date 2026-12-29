import io, { type Socket } from "socket.io-client";
import type { PlayerData } from "./player-data";
import { useGameStateStore } from "./stores/game-state-store";
import type { GameState } from "./game-session";

export enum ControllerErrorCode {
  PlayerNameAlreadyTaken,
  GameAlreadyStarted,
}

export class ControllerError extends Error {
  constructor(
    public readonly code: ControllerErrorCode,
    message: string,
  ) {
    super(message);
  }
}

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
    const response = await fetch("/api/get-player-data");
    if (!response.ok) throw new Error("Something went wrong while reconnecting.");

    const playerData: PlayerData | null = await response.json();
    return playerData != null ? new PlayerSessionController(playerData) : null;
  }

  static async registerAndConnect(playerName: string) {
    const response = await fetch("/api/register-player", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: playerName }),
    });

    if (response.status == 403) {
      throw new ControllerError(
        ControllerErrorCode.GameAlreadyStarted,
        "Unfortunately, the game has already started and you can no longer join the game.",
      );
    } else if (response.status == 503) {
      throw new ControllerError(
        ControllerErrorCode.PlayerNameAlreadyTaken,
        `A player with the name ${playerName} has already joined.`,
      );
    } else if (!response.ok) {
      throw new Error("Something went wrong while registering. No connection was made.");
    }

    return new PlayerSessionController({ name: playerName });
  }

  async unregisterAndDisconnect() {
    const response = await fetch("/api/unregister-player");
    if (!response.ok)
      throw new Error("Something went wrong while unregistering. The connection is still alive.");

    this.ioConnection.close();
  }
}
