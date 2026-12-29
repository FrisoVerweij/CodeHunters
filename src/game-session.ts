import type { PlayerData } from "./player-data";

export enum GamePhase {
  SignUp,
  Playing,
}

export type GameState = {
  name: string;
  phase: GamePhase;
  players: string[];
};

export type GameConfig = {
  name: string;
};

export class GameSession {
  private static shared: GameSession | null = null;

  private readonly name: string;

  private phase: GamePhase = GamePhase.SignUp;
  private players: string[] = [];

  constructor(config: GameConfig) {
    this.name = config.name;
  }

  static get(): GameSession | null {
    return this.shared;
  }

  static create(config: GameConfig) {
    if (this.shared != null) throw new Error("Game client has already been created.");
    this.shared = new GameSession(config);
  }

  static dispose() {
    GameSession.shared = null;
  }

  getGameState(): GameState {
    return {
      name: this.name,
      phase: this.phase,
      players: [...this.players],
    };
  }

  getPlayerData(playerName: string): PlayerData | null {
    if (!this.players.includes(playerName)) return null;
    return { name: playerName };
  }

  registerPlayer(playerName: string) {
    if (this.phase != GamePhase.SignUp)
      throw new Error("Cannot sign up, the game has already started.");

    if (this.players.includes(playerName)) throw new Error("This username is already taken.");

    this.players.push(playerName);
  }

  unregisterPlayer(playerName: string) {
    if (this.phase != GamePhase.SignUp)
      throw new Error("Cannot remove player, the game has already started.");

    if (!this.players.includes(playerName))
      throw new Error("Cannot remove player, this player does not exist.");

    this.players.splice(this.players.indexOf(playerName), 1);
  }
}
