<script setup lang="ts">
defineProps<{
  placeholder: string;
}>();

const modelValue = defineModel<string>();
</script>

<template>
  <input type="text" v-model="modelValue" :placeholder="placeholder" />
</template>

<style scoped>
input[type="text"] {
  all: unset;
  height: 64px;
  width: 300px;
  background-color: var(--primary-light);
  border-radius: var(--spacing-2x);
  outline: dashed 3px var(--primary-dark);
  padding: var(--spacing-2x);
  box-sizing: border-box;
  color: var(--primary-dark);
  font-size: 20px;
  text-align: center;
  font-weight: 900;
}

input::placeholder {
  color: white;
  opacity: 50%;
}
</style>
