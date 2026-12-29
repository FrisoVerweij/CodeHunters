import { describe, beforeEach, afterEach, it, expect, vi, type MockInstance } from "vitest";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { createTestingPinia } from "@pinia/testing";

import MainMenu from "../../src/components/MainMenu.vue";
import { useGameStateStore } from "../../src/stores/game-state-store.ts";
import {
  ControllerError,
  ControllerErrorCode,
  PlayerSessionController,
} from "../../src/player-session-controller.ts";
import { GamePhase, type GameState } from "../../src/game-session.ts";
import StandardButton from "../../src/components/StandardButton.vue";
import TextInputField from "../../src/components/TextInputField.vue";

describe("MainMenu", () => {
  let wrapper: VueWrapper;
  let onGameStarted: MockInstance;
  let alertSpy: MockInstance;

  function findButton(text: string) {
    const button = wrapper.findAllComponents(StandardButton).find((b) => b.text().trim() === text);
    if (!button) throw new Error(`Button "${text}" not found`);
    return button;
  }

  beforeEach(() => {
    alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => null }));

    onGameStarted = vi.fn();
    wrapper = mount(MainMenu, {
      props: {
        onGameStarted: onGameStarted as unknown as (controller: PlayerSessionController) => void,
      },
      global: { plugins: [createTestingPinia({ createSpy: vi.fn })] },
    });
  });

  afterEach(() => {
    wrapper?.unmount();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("The entry screen", () => {
    it("shows no active game message and disables Play when gameState is null", () => {
      expect(wrapper.text()).toContain("There is no active game at this moment.");
      expect(findButton("Play").attributes("disabled")).toBeDefined();
    });
  });

  describe("when a game session exists", () => {
    beforeEach(() => {
      useGameStateStore().gameState = { name: "Test Game", phase: GamePhase.SignUp, players: [] };
    });

    it("enables the play button", () => {
      expect(wrapper.text()).not.toContain("There is no active game at this moment.");
      expect(findButton("Play").attributes("disabled")).toBeUndefined();
    });

    describe("when clicking Play and reconnect returns null", () => {
      beforeEach(() => {
        vi.spyOn(PlayerSessionController, "reconnect").mockResolvedValue(null);
        findButton("Play").props().onClick();
      });

      it("shows the signup screen", () => {
        expect(wrapper.text()).toContain("You are joining");
        expect(wrapper.text()).toContain("Test Game!");
        expect(findButton("Join game").attributes("disabled")).toBeDefined();
        expect(wrapper.findComponent(TextInputField).exists()).toBe(true);
      });

      describe("when filling in the name and clicking join successfully", () => {
        let registerSpy: MockInstance;
        let disconnectSpy: MockInstance;

        beforeEach(() => {
          disconnectSpy = vi.fn();

          registerSpy = vi
            .spyOn(PlayerSessionController, "registerAndConnect")
            .mockImplementation(async () => {
              useGameStateStore().gameState?.players.push("Alice");
              return {
                playerData: { name: "Alice" },
                unregisterAndDisconnect: disconnectSpy,
              } as unknown as PlayerSessionController;
            });

          wrapper.getComponent(TextInputField).setValue("   Alice   ");
          findButton("Join game").props().onClick();
        });

        it("trims the text and registers and shows the waiting screen", () => {
          expect(registerSpy).toHaveBeenCalledExactlyOnceWith("Alice");
          expect(wrapper.text()).toContain("Welcome");
          expect(wrapper.text()).toContain("Alice!");
        });

        it("shows 1 player has joined", () => {
          expect(wrapper.text()).toContain("1 player has joined already!");
        });

        describe("when the state indicates another player has joined", () => {
          beforeEach(() => {
            useGameStateStore().gameState?.players.push("Bob");
          });

          it("shows 2 player have joined", () => {
            expect(wrapper.text()).toContain("2 players have joined already!");
          });
        });

        describe("when leaving the game", () => {
          beforeEach(() => {
            findButton("Leave game").props().onClick();
          });

          it("calls to unregister and disconnect", () => {
            expect(disconnectSpy).toHaveBeenCalledOnce();
          });

          it("shows the entry screen again", () => {
            expect(wrapper.find(".entry-screen").exists()).toBe(true);
          });
        });
      });

      describe("when filling in the name and clicking join, but the name is already taken", () => {
        beforeEach(() => {
          vi.spyOn(PlayerSessionController, "registerAndConnect").mockImplementation(() => {
            throw new ControllerError(ControllerErrorCode.PlayerNameAlreadyTaken, "");
          });

          wrapper.getComponent(TextInputField).setValue("   Alice   ");
          findButton("Join game").props().onClick();
        });

        it("shows an alert", () => {
          expect(alertSpy).toHaveBeenCalledExactlyOnceWith(
            "A player with the name Alice has already joined.",
          );
        });
      });

      describe("when filling in the name and clicking join, but the game has already started", () => {
        beforeEach(() => {
          vi.spyOn(PlayerSessionController, "registerAndConnect").mockImplementation(() => {
            useGameStateStore().gameState!.phase = GamePhase.Playing;
            throw new ControllerError(ControllerErrorCode.GameAlreadyStarted, "");
          });

          wrapper.getComponent(TextInputField).setValue("   Alice   ");
          findButton("Join game").props().onClick();
        });

        it("shows that the game has already started", () => {
          expect(wrapper.text()).toContain(
            "Unfortunately, the game has already started and you can no longer join the game.",
          );
        });

        describe("when clicking the Go back button", () => {
          beforeEach(() => {
            wrapper.findComponent(StandardButton).props().onClick();
          });

          it("shows the entry again", () => {
            expect(wrapper.find(".entry-screen").exists()).toBe(true);
          });
        });
      });

      describe("when clicking back", () => {
        beforeEach(() => {
          findButton("Go back").props().onClick();
        });

        it("shows the entry again", () => {
          expect(wrapper.find(".entry-screen").exists()).toBe(true);
        });
      });
    });

    describe("when clicking Play and reconnect returns while Playing", () => {
      beforeEach(() => {
        useGameStateStore().gameState!.phase = GamePhase.Playing;

        vi.spyOn(PlayerSessionController, "reconnect").mockResolvedValue({
          playerData: { name: "Alice" },
        } as unknown as PlayerSessionController);
        findButton("Play").props().onClick();
      });

      it("calls onGameStarted when reconnect returns a controller during Playing", async () => {
        expect(onGameStarted).toHaveBeenCalledExactlyOnceWith({
          playerData: { name: "Alice" },
        });
      });
    });

    describe("when clicking Play and reconnect returns while still in sign up", () => {
      let disconnectSpy: MockInstance;

      beforeEach(() => {
        disconnectSpy = vi.fn();
        vi.spyOn(PlayerSessionController, "reconnect").mockImplementation(async () => {
          useGameStateStore().gameState?.players.push("Chris");
          return {
            playerData: { name: "Chris" },
            unregisterAndDisconnect: disconnectSpy,
          } as unknown as PlayerSessionController;
        });
        findButton("Play").props().onClick();
      });

      it("goes to the waiting screen", () => {
        expect(wrapper.text()).toContain("Welcome");
        expect(wrapper.text()).toContain("Chris!");
      });
    });
  });
});
