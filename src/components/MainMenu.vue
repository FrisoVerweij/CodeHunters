<script setup lang="ts">
import StandardButton from "./StandardButton.vue";
import TextInputField from "./TextInputField.vue";
import { ref, computed, watch } from "vue";
import { useGameStateStore } from "../stores/game-state-store.ts";
import {
  ControllerError,
  ControllerErrorCode,
  PlayerSessionController,
} from "../player-session-controller.ts";
import { GamePhase } from "../game-session.ts";

const props = defineProps<{ onGameStarted: (controller: PlayerSessionController) => void }>();

const gameStore = useGameStateStore();
watch(
  () => gameStore.gameState?.phase,
  () => {
    if (
      gameStore.gameState?.phase == GamePhase.Playing &&
      playerSessionController.value instanceof PlayerSessionController
    )
      props.onGameStarted(playerSessionController.value);
  },
);

const showEntry = ref(true);
const nickNameFieldValue = ref("");
const isValidName = computed(() => nickNameFieldValue.value.trim() != "");

const playerSessionController = ref<PlayerSessionController | null>(null);

async function onPlayClicked() {
  const phase = gameStore.gameState?.phase;
  const controller = await PlayerSessionController.reconnect();
  playerSessionController.value = controller;

  if (controller && phase == GamePhase.Playing) props.onGameStarted(controller);

  showEntry.value = false;
}

async function onRegister() {
  // Push name to server, check if player already exists.
  // If successful, player is added to client and cookie is placed
  const name = nickNameFieldValue.value.trim();

  try {
    playerSessionController.value = await PlayerSessionController.registerAndConnect(name);
  } catch (error) {
    if (error instanceof ControllerError) {
      if (error.code == ControllerErrorCode.PlayerNameAlreadyTaken)
        alert(`A player with the name ${name} has already joined.`);
    }
  }
}

async function onUnregister() {
  await playerSessionController.value?.unregisterAndDisconnect();
  playerSessionController.value = null;
  showEntry.value = true;
}
</script>

<template>
  <div class="main-menu-container">
    <div class="entry-screen" v-if="showEntry || gameStore.gameState == null">
      <div class="spacer" />
      <div class="card-stack">
        <div class="card" style="rotate: -20deg" />
        <div class="card" style="rotate: -8deg" />
        <div class="card" style="rotate: 2deg">Code<br />Hunters</div>
      </div>

      <div class="spacer" />

      <div v-if="gameStore.gameState == null">There is no active game at this moment.</div>
      <StandardButton
        :is-disabled="gameStore.gameState == null"
        :on-click="onPlayClicked"
        style="width: 180px"
      >
        Play
      </StandardButton>
      <div class="spacer" />
    </div>

    <template v-else-if="playerSessionController">
      <div class="spacer" />
      <div>
        Welcome
        <div class="bold">{{ playerSessionController.playerData.name }}!</div>
      </div>
      <div class="spacer" />
      <span>
        <strong>{{ gameStore.gameState.players.length }}</strong>
        <template v-if="gameStore.gameState.players.length > 1"> players have</template>
        <template v-else> player has</template> joined already!
      </span>
      <div class="spacer" />
      Waiting for the host<br />to start the game...
      <div class="spacer" />
      <StandardButton :on-click="onUnregister">Leave game</StandardButton>
    </template>

    <template v-else-if="gameStore.gameState.phase != GamePhase.SignUp">
      Unfortunately, the game has already started and you can no longer join the game.
      <StandardButton :on-click="() => (showEntry = true)">Go back</StandardButton>
    </template>

    <template v-else>
      You are joining
      <br />
      <div class="bold">{{ gameStore.gameState.name }}!</div>
      <div class="spacer" />

      <div class="nickname-instructions">
        <div class="nickname-instructions-header">Create a nickname</div>
        This nickname is unique for this game.
      </div>
      <TextInputField
        placeholder="Type in your nickname"
        style="width: 100%"
        v-model="nickNameFieldValue"
      />
      <StandardButton :is-disabled="!isValidName" :on-click="onRegister">Join game</StandardButton>
      <div class="spacer" />
      <StandardButton :on-click="() => (showEntry = true)">Go back</StandardButton>
    </template>
  </div>
</template>

<style scoped>
.main-menu-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: var(--spacing-4x);
  font-size: 24px;
  text-align: center;
}

.entry-screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-6x);
  height: 100%;
}

.card-stack {
  position: relative;
  width: 320px;
  height: 180px;
}

.card {
  position: absolute;
  top: 0;
  left: 0;
  width: 320px;
  height: 180px;
  background-color: white;
  border-radius: var(--spacing-3x);
  border: solid var(--primary-dark) 2px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  color: var(--primary-dark);
  font-size: 48px;
  text-align: center;
  font-weight: bold;
  box-shadow: 3px 3px 0px 2px rgba(0, 0, 0, 0.25);
}

.bold {
  font-size: 32px;
  font-weight: 900;
}

.nickname-instructions {
  font-size: 14px;
  text-align: center;
}

.nickname-instructions-header {
  font-size: 20px;
  font-weight: 900;
  margin-bottom: var(--spacing-1x);
}
</style>
