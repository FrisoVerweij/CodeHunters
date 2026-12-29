import { defineStore } from "pinia";
import { ref } from "vue";

import type { GameState } from "../game-session.ts";

export const useGameStateStore = defineStore("game-state-store", () => {
  const gameState = ref<GameState | null>(null);

  const initStore = () => {
    fetch("/api/game-state").then(async (response) => (gameState.value = await response.json()));
  };

  initStore();

  return { gameState };
});
