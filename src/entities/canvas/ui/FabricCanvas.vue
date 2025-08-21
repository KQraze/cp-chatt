<template>
  <canvas ref="canvasRef"></canvas>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useCanvasStore } from '../model';
import { useEventListener } from '@vueuse/core';

const canvasStore = useCanvasStore()
const canvasRef = ref<HTMLCanvasElement | null>(null)

useEventListener('resize', canvasStore.resizeCanvas);

onMounted(() => {
  canvasStore.initCanvas(canvasRef.value!);
  canvasStore.resizeCanvas();
})
</script>

<style scoped>
canvas {
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
}
</style>
