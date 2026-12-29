<script setup lang="ts">
import { shallowRef } from "vue";
import MainMenu from "./components/MainMenu.vue";
import { PlayerSessionController } from "./player-session-controller.ts";

const playerSessionController = shallowRef<PlayerSessionController | null>(null);

function onGameStarted(controller: PlayerSessionController) {
  playerSessionController.value = controller;
}
</script>

<template>
  <div class="game-container">
    <MainMenu v-if="playerSessionController == null" :on-game-started="onGameStarted" />

    <template v-else>
      The game is currently playing.<br />
      Your nickname is {{ playerSessionController.playerData.name }}!
    </template>
  </div>
</template>

<style scoped>
.game-container {
  position: fixed;
  padding: var(--spacing-6x);
  height: 100svh;
  width: 100vw;
  box-sizing: border-box;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  gap: var(--spacing-4x);
}
</style>
