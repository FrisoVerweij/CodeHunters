import { describe, it, expect, vi, beforeEach, afterEach, MockInstance } from "vitest";

describe("The start server script", () => {
  let serverListenSpy: MockInstance;
  let createServerSpy: MockInstance;

  beforeEach(async () => {
    vi.resetModules();

    serverListenSpy = vi.fn();
    createServerSpy = vi.fn(() => ({ listen: serverListenSpy }));
    vi.doMock("../../src/api/server.ts", () => ({ createServer: createServerSpy }));

    await import("../../src/api/start");
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("calls the createServer function", () => {
    expect(createServerSpy).toHaveBeenCalledOnce();
  });

  it("listens to the server on port 8080", () => {
    expect(serverListenSpy).toHaveBeenCalledExactlyOnceWith(8080);
  });
});
