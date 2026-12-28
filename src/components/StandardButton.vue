<script setup lang="ts">
import { ref } from "vue";

const props = defineProps<{
  onClick: () => void;
  isDisabled?: boolean;
}>();

const pressAudio = new Audio("./sounds/button-down.mp3");
pressAudio.preservesPitch = false;
pressAudio.preload = "auto";
const releaseAudio = new Audio("./sounds/button-up.mp3");
releaseAudio.preservesPitch = false;
releaseAudio.preload = "auto";

function getRandomPitch() {
  const maxRate = 1.2;
  const minRate = 0.8;
  return Math.random() * (maxRate - minRate) + minRate;
}

let isDown = ref(false);
let isDebounceActive = false;

const onDown = () => {
  if (isDown.value || props.isDisabled || isDebounceActive) return;

  pressAudio.currentTime = 0;
  pressAudio.playbackRate = getRandomPitch();
  pressAudio.play();
  isDown.value = true;
};

const onUp = () => {
  if (!isDown.value || props.isDisabled) return;
  isDown.value = false;
};

const click = () => {
  if (props.isDisabled || isDebounceActive) return;

  releaseAudio.currentTime = 0;
  releaseAudio.playbackRate = getRandomPitch();
  releaseAudio.play();
  isDown.value = false;

  isDebounceActive = true;
  setTimeout(() => {
    isDebounceActive = false;
    props.onClick();
  }, 250);
};
</script>

<template>
  <button
    :class="{ 'is-down': isDown }"
    :disabled="isDisabled"
    @pointerdown="onDown"
    @pointerleave="onUp"
    @click="click"
  >
    <slot />
  </button>
</template>

<style scoped>
button {
  all: unset;
  text-align: center;
  position: relative;
  height: 64px;
  width: fit-content;
  padding: 0 var(--spacing-4x);
  box-sizing: border-box;
  border-radius: 100px;
  background-color: white;
  outline: 2px solid var(--primary-dark);
  outline-offset: -1px;
  box-shadow: var(--sharp-shadow);
  color: var(--primary-dark);
  font-size: 24px;
  font-weight: 800;
  -webkit-tap-highlight-color: transparent;
  top: 0;
  left: 0;
  transition:
    top var(--timing-fast) ease-in-out,
    left var(--timing-fast) ease-in-out,
    box-shadow var(--timing-fast) ease-in-out;
}

button:disabled {
  opacity: 30%;
}

button:not(:disabled):hover {
  cursor: pointer;
}

button:not(:disabled).is-down {
  top: 2px;
  left: 2px;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.25);
}
</style>
