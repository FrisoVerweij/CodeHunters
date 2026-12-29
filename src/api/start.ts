import { createExpressServer } from "./express-server.ts";
import { createSocketServer } from "./socket-server.ts";
import http from "http";

const expressServer = createExpressServer();
export const httpServer = http.createServer(expressServer);
createSocketServer(httpServer);
httpServer.listen(8080);
