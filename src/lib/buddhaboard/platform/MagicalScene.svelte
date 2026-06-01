<script lang="ts">
  import { T, useTask, useThrelte } from '@threlte/core';
  import { EffectComposer, RenderPass, EffectPass, BloomEffect } from 'postprocessing';
  import * as THREE from 'three';

  const { renderer, camera, scene } = useThrelte();

  // 1. Define the 7 specific rivers with colors and sinuous (meandering) paths
  const riverConfigs = [
    {
      id: 'lumieres', // Haut-Gauche
      segments: 600,
      colorCore: '#ffffff',
      colorAura: '#a0d8ff',
      points: [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-1200, 0, -800),
        new THREE.Vector3(-1800, 0, -2200),
        new THREE.Vector3(-4000, 0, -5000),
        new THREE.Vector3(-8000, 200, -10000),
        new THREE.Vector3(-18000, 800, -25000)
      ]
    },
    {
      id: 'reel_ir', // Haut-Centre (Jaune)
      segments: 800,
      colorCore: '#ffffff',
      colorAura: '#ffdd55',
      points: [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(400, 0, -1500),
        new THREE.Vector3(-400, 0, -3000),
        new THREE.Vector3(0, 0, -8000),
        new THREE.Vector3(0, 200, -15000),
        new THREE.Vector3(0, 800, -30000)
      ]
    },
    {
      id: 'religions', // Haut-Droit
      segments: 600,
      colorCore: '#ffffff',
      colorAura: '#55ffdd',
      points: [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(1200, 0, -800),
        new THREE.Vector3(1800, 0, -2200),
        new THREE.Vector3(4000, 0, -5000),
        new THREE.Vector3(8000, 200, -10000),
        new THREE.Vector3(18000, 800, -25000)
      ]
    },
    {
      id: 'modernes', // Milieu-Droit
      segments: 250,
      colorCore: '#ffffff',
      colorAura: '#f0e6ff',
      points: [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(300, 0, -100),
        new THREE.Vector3(800, 0, 100),
        new THREE.Vector3(1300, 0, -100),
        new THREE.Vector3(1800, 0, 0)
      ]
    },
    {
      id: 'sagesses', // Bas-Droit
      segments: 250,
      colorCore: '#ffffff',
      colorAura: '#88ffaa',
      points: [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(300, 0, 300),
        new THREE.Vector3(500, 0, 800),
        new THREE.Vector3(900, 0, 1100),
        new THREE.Vector3(1200, 0, 1500)
      ]
    },
    {
      id: 'philos_center_left', // Milieu-Gauche (Orange)
      segments: 250,
      colorCore: '#ffffff',
      colorAura: '#ffaa55',     
      points: [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-400, 0, 150),  // Petit zigzag extérieur
        new THREE.Vector3(-800, 0, -50),  // Petit zigzag intérieur
        new THREE.Vector3(-1300, 0, 50),  // Petit zigzag extérieur
        new THREE.Vector3(-1800, 0, 0)
      ]
    },
    {
      id: 'sagesse_bas_gauche', // Bas-Gauche
      segments: 250,
      colorCore: '#ffffff',
      colorAura: '#ffdd88',
      points: [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-500, 0, 800),
        new THREE.Vector3(-900, 0, 1100),
        new THREE.Vector3(-1200, 0, 1500)
      ]
    }
  ];

  // Map configs to Three.js CatmullRom curves and independent uniform objects
  const rivers = riverConfigs.map(config => {
    return {
      ...config,
      curve: new THREE.CatmullRomCurve3(config.points, false, 'catmullrom', 0.5),
      uniformsCore: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uColor: { value: new THREE.Color(config.colorCore) },
        uOpacity: { value: 1.0 }
      },
      uniformsAura: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uColor: { value: new THREE.Color(config.colorAura) },
        uOpacity: { value: 0.5 }
      }
    };
  });

  // 2. Custom Fluid Shader
  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 pos = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    }
  `;

  const fragmentShader = `
    varying vec2 vUv;
    uniform float uTime;
    uniform float uProgress;
    uniform vec3 uColor;
    uniform float uOpacity;

    float random (in vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
    }

    float noise (in vec2 st) {
        vec2 i = floor(st);
        vec2 f = fract(st);
        float a = random(i);
        float b = random(i + vec2(1.0, 0.0));
        float c = random(i + vec2(0.0, 1.0));
        float d = random(i + vec2(1.0, 1.0));
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a)* u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
    }

    void main() {
      vec2 flowUv = vUv;
      flowUv.x -= uTime * 0.4;
      
      // EXTREME OPTIMIZATION: Only 1 noise layer + 1 cheap trigonometric ripple
      float n1 = noise(flowUv * vec2(16.0, 8.0) - vec2(uTime * 0.15, 0.0));
      float ripple = sin(flowUv.x * 40.0 + uTime * 2.0) * sin(flowUv.y * 20.0 - uTime);
      float fluid = (n1 * 0.7) + (ripple * 0.15) + 0.15;
      
      // Soft radial fading
      float edgeFade = sin(vUv.y * 3.14159);
      edgeFade = smoothstep(0.0, 0.8, edgeFade);
      
      // Ajustement du fondu : distance très courte car les rivières sont immenses
      float lengthFade = smoothstep(0.0, 0.01, vUv.x) * smoothstep(1.0, 0.95, vUv.x);
      
      // Intro Animation: Draws the river outward smoothly
      float growFade = smoothstep(uProgress + 0.05, uProgress - 0.05, vUv.x);
      
      float alpha = fluid * edgeFade * lengthFade * growFade;
      alpha = smoothstep(0.2, 0.8, alpha) * 1.2;

      gl_FragColor = vec4(uColor, alpha * uOpacity);
    }
  `;

  let introProgress = 0;

  useTask((delta) => {
    let updatingProgress = false;
    if (introProgress < 1.1) {
      introProgress += delta * 0.35; // Grows fully in ~3 seconds
      updatingProgress = true;
    }
    
    for (const river of rivers) {
      river.uniformsCore.uTime.value += delta;
      river.uniformsAura.uTime.value += delta * 0.8;
      
      // Optimize: Only send uniforms to GPU if they are actually changing
      if (updatingProgress) {
        river.uniformsCore.uProgress.value = introProgress;
        river.uniformsAura.uProgress.value = introProgress;
      }
    }
  });

  // 3. Postprocessing (Bloom)
  let composer: EffectComposer;

  $effect(() => {
    const oldAutoClear = renderer.autoClear;
    renderer.autoClear = false;

    composer = new EffectComposer(renderer, {
      multisampling: Math.min(4, renderer.capabilities.maxSamples)
    });

    composer.addPass(new RenderPass(scene, camera.current));

    const bloomEffect = new BloomEffect({
      intensity: 2.2,
      luminanceThreshold: 0.2,
      luminanceSmoothing: 0.8,
      mipmapBlur: true
    });
    
    composer.addPass(new EffectPass(camera.current, bloomEffect));

    return () => {
      renderer.autoClear = oldAutoClear;
      composer.dispose();
    };
  });

  useTask(() => {
    if (composer) {
      composer.render();
    }
  }, { render: true });

  const platformTilt = (24 * Math.PI) / 180;

</script>

<T.PerspectiveCamera
  makeDefault
  position={[0, 0, 820]}
  fov={45}
  far={50000}
/>

<!-- Wrap all rivers in a Group that matches the CSS platform rotation -->
<T.Group rotation.x={platformTilt}>
  {#each rivers as river}
    <!-- CORE FLUID TUBE (Bright) -->
    <T.Mesh>
      <T.TubeGeometry args={[river.curve, river.segments, 3.5, 12, false]} />
      <T.ShaderMaterial
        {vertexShader}
        {fragmentShader}
        uniforms={river.uniformsCore}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </T.Mesh>

    <!-- AURA FLUID TUBE (Colored & Wide) -->
    <T.Mesh>
      <T.TubeGeometry args={[river.curve, river.segments, 14, 12, false]} />
      <T.ShaderMaterial
        {vertexShader}
        {fragmentShader}
        uniforms={river.uniformsAura}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </T.Mesh>
  {/each}
</T.Group>
