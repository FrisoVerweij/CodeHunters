import { createServer } from "./server.ts";
import { createSocketServer } from "./socket-server.ts";
import http from "http";

const expressServer = createServer();
const httpServer = http.createServer(expressServer);
createSocketServer(httpServer);
httpServer.listen(8080);
