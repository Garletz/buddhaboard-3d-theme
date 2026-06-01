<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';
  import PlatformPrayerFlags from '$lib/PlatformPrayerFlags.svelte';
  import MagicalCurrents from '$lib/buddhaboard/platform/MagicalCurrents.svelte';
  import Card from '$lib/components/Card.svelte';
  import { currents } from '$lib/data/currents';
  
  let bootModule: any;

  onMount(async () => {
    if (browser) {
      bootModule = await import('$lib/buddhaboard/boot');
      bootModule.initBuddhachannel();
    }
  });

  onDestroy(() => {
    if (browser && bootModule) {
      bootModule.destroyBuddhachannel();
    }
  });
</script>

<svelte:head>
  <title>Confluencia - Le carrefour des sagesses du monde</title>
  <meta name="description" content="Plateforme 3D immersive des pensées et spiritualités du monde" />
</svelte:head>

<!-- Toolbox Container is dynamically injected into body by boot.ts but we can leave the UI to it -->
<div id="scene" class="scene">
  <div id="sky-menu-container"></div>
  <div id="action-pillars-container"></div>

  <div id="background" class="background">
      <img src="/fond3.jpg" alt="Background" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; z-index: -1;" />
      <div style="position: absolute; inset: 0; background: rgba(0, 0, 0, 0.4); pointer-events: none;"></div>
  </div>

  <PlatformPrayerFlags />

  <MagicalCurrents />

  <div id="platform-wrapper" class="platform-wrapper">
      <div id="platform" class="platform">
          <div class="platform__top" id="platform-top">
              <!-- Couches du cylindre 3D (Tranche) générées dynamiquement -->
              {#each Array(15) as _, i}
                  <div class="platform__cylinder-layer" 
                       style="transform: translateZ(-{(i + 1) * 2.5}px); 
                              z-index: {-i}; 
                              background: {i === 14 ? 'rgba(255, 255, 255, 0.15)' : `rgba(255, 255, 255, ${0.05 - i*0.002})`};
                              box-shadow: {i === 14 ? '0 15px 40px rgba(255, 255, 255, 0.2)' : 'none'};">
                  </div>
              {/each}

              <!-- Boucle sur les courants générés dynamiquement -->
              {#each currents as current}
                <Card {current} />
              {/each}
          </div> <!-- Closes platform__top -->

          <button type="button" class="platform-reload" id="platform-reload-cards" aria-label="Recharger les cartes" title="Réinitialiser les positions">
              ↻
          </button>
      </div>
  </div>
</div>
