import { describe, beforeEach, afterEach, it, expect, vi } from "vitest";
import { flushPromises, mount, VueWrapper } from "@vue/test-utils";
import { createTestingPinia } from "@pinia/testing";

import App from "../src/App.vue";
import { PlayerSessionController } from "../src/player-session-controller.ts";
import { useGameStateStore } from "../src/stores/game-state-store.ts";
import { GamePhase } from "../src/game-session.ts";
import StandardButton from "../src/components/StandardButton.vue";

describe("App", () => {
  let wrapper: VueWrapper;

  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ name: "Test Game", phase: GamePhase.Playing, players: ["Alice"] }),
      }),
    );

    wrapper = mount(App, {
      global: { plugins: [createTestingPinia({ createSpy: vi.fn })] },
    });

    const store = useGameStateStore();
    store.gameState = { name: "Test Game", phase: GamePhase.Playing, players: ["Alice"] };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders MainMenu initially", () => {
    expect(wrapper.text()).toContain("CodeHunters");
    expect(wrapper.text()).not.toContain("The game is currently playing.");
  });

  it("switches to the playing view with the player's nickname when the game starts", async () => {
    const controller = Object.assign(Object.create(PlayerSessionController.prototype), {
      playerData: { name: "Alice" },
    }) as PlayerSessionController;
    vi.spyOn(PlayerSessionController, "reconnect").mockResolvedValue(controller);

    wrapper.findComponent(StandardButton).props().onClick();
    await flushPromises();

    expect(wrapper.text()).toContain("The game is currently playing.");
    expect(wrapper.text()).toContain("Your nickname is Alice!");
  });
});
