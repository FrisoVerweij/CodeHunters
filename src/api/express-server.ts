import express, { type Express } from "express";
import cookieParser from "cookie-parser";
import path from "path";
import { type GameConfig, GamePhase, GameSession } from "../game-session.ts";

export function createExpressServer(): Express {
  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use(express.static(path.resolve(__dirname, "../")));

  app.get("/", (_, response) => {
    response.sendFile(path.resolve(__dirname, "../pages/home.html"));
  });

  app.post("/api/create-new-game", (request, response) => {
    // TODO: This endpoint may only be called from authorized users.
    const gameConfig: GameConfig = request.body;

    try {
      GameSession.create(gameConfig);
      response.sendStatus(200);
    } catch {
      response.status(400).send("There already exists a game!");
    }
  });

  app.get("/api/game-state", (_, response) => {
    response.status(200).json(GameSession.get()?.getGameState() ?? null);
  });

  app.get("/api/get-player-data", (request, response) => {
    const playerName = request.cookies.playerName as string | undefined;
    if (playerName == undefined) {
      response.status(200).json(null);
      return;
    }

    response.status(200).json(GameSession.get()?.getPlayerData(playerName) ?? null);
  });

  app.post("/api/register-player", (request, response) => {
    // TODO: Verify body
    const session = GameSession.get();
    if (session == null) {
      response.status(503).send("No game has been created yet!");
      return;
    }

    if (session.getGameState().phase != GamePhase.SignUp) {
      response.status(403).send("Cannot register, game has already started");
      return;
    }

    // If requesting device already has a player associated, unregister that player.
    const playerNameInCookie = request.cookies.playerName as string | undefined;
    if (playerNameInCookie != undefined) session.unregisterPlayer(playerNameInCookie);

    const playerName = request.body.name;
    try {
      session.registerPlayer(playerName);
    } catch {
      response.status(503).send("A player with this name has already registed.");
      return;
    }

    const fourHours = 1000 * 60 * 60 * 4;
    response.cookie("playerName", playerName, {
      maxAge: fourHours,
      httpOnly: true,
      sameSite: true,
    });
    response.sendStatus(200);
  });

  app.get("/api/unregister-player", (request, response) => {
    const session = GameSession.get();
    if (session == null) {
      response.status(503).send("No game has been created yet!");
      return;
    }

    const playerName = request.cookies.playerName as string | undefined;
    if (playerName == undefined) {
      response.sendStatus(202);
      return;
    }

    session.unregisterPlayer(playerName);
    response.cookie("playerName", "", { maxAge: 0, httpOnly: true, sameSite: true });
    response.sendStatus(200);
  });

  return app;
}
