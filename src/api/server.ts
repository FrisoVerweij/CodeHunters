import express, { type Express } from "express";
import path from "path";

export function createServer(): Express {
  const server = express();
  server.use(express.static(path.resolve(__dirname, "../")));

  server.get("/", (_, response) => {
    response.sendFile(path.resolve(__dirname, "../pages/home.html"));
  });

  server.get("/api/test", (_, response) => {
    response.send("This is some return text");
  });

  return server;
}
