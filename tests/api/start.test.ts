import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createExpressServer } from "../../src/api/express-server.ts";
import { createSocketServer } from "../../src/api/socket-server.ts";
import http from "http";

vi.mock("../../src/api/express-server.ts", { spy: true });
vi.mock("../../src/api/socket-server.ts", { spy: true });
vi.mock("http", { spy: true });

describe("The start server script", () => {
  let server: http.Server;

  beforeEach(async () => {
    vi.resetModules();
    const { httpServer } = await import("../../src/api/start");
    server = httpServer;
  });

  afterEach(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    vi.restoreAllMocks();
  });

  it("calls the createServer function", () => {
    expect(createExpressServer).toHaveBeenCalledOnce();
  });

  it("creates an http server with the express server", () => {
    expect(http.createServer).toHaveBeenCalledOnce();
  });

  it("creates a socket server with the http server", () => {
    expect(createSocketServer).toHaveBeenCalledOnce();
  });
});
