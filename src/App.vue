<script setup lang="ts">
import { onMounted, ref } from "vue";

const responseText = ref<string | null>(null);

onMounted(async () => {
  const response = await fetch("./api/test");
  responseText.value = await response.text();
});
</script>

<template>{{ responseText }}</template>
