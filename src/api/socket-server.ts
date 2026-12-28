import { Server } from "socket.io";
import http from "http";
import { GameSession } from "../game-session";

export function createSocketServer(httpServer: http.Server): Server {
  const socketServer = new Server(httpServer, {
    cors: { origin: ["http://localhost:5173"] },
  });

  function broadcastGameState() {
    const gameSession = GameSession.get();
    if (gameSession == null) return;

    socketServer.emit("update-game-state", gameSession.getGameState());
  }

  socketServer.on("connection", (socket) => {
    broadcastGameState();

    socket.on("disconnect", () => {
      broadcastGameState();
    });
  });

  return socketServer;
}
