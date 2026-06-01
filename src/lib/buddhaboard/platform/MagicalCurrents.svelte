<script lang="ts">
  import { Canvas } from '@threlte/core';
  import MagicalScene from './MagicalScene.svelte';
</script>

<div class="magical-currents-canvas">
  <Canvas>
    <MagicalScene />
  </Canvas>
</div>

<style>
  .magical-currents-canvas {
    position: fixed; /* Fixed so it doesn't scroll away */
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    pointer-events: none; /* Let clicks pass through to HTML cards */
    z-index: 1; /* Above .background (0), but below .platform-wrapper (10) */
  }
</style>
