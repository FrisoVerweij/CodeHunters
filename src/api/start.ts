import { createServer } from "./server.ts";

const port = 8080;
export const server = createServer().listen(port);
