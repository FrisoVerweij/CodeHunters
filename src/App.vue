<script setup lang="ts">
import { onMounted, ref } from "vue";

// This code is untested because it will be removed anyway.
const responseText = ref<string | null>(null);

onMounted(async () => {
  const response = await fetch("./api/test");
  responseText.value = await response.text();
});
</script>

<template>{{ responseText }}</template>
