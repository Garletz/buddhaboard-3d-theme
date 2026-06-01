# Buddhaboard Module (Confluencia)

This directory contains the core visual and interactive engine of the Confluencia application, often referred to as the "Buddhaboard" or the "Magical Plateau".

It represents the intersection of our 2D DOM UI (the knowledge cards) and our WebGL 3D environment (the fluid rivers and the cosmic background).

## Architecture & Structure

### `/platform`
Contains the Three.js and Threlte logic.
- **`MagicalScene.svelte`**: The heart of the 3D WebGL background. 
  - Manages the `CatmullRomCurve3` splines that define the paths of the 7 magical rivers (Lumières, Réel/Ir, Religions, etc.).
  - Implements a highly optimized, custom GLSL fragment shader simulating fluid dynamics using procedural trigonometric ripples and noise.
  - Handles the Post-Processing pipeline (Bloom) to give the rivers their glowing "Aura" and "Core" effects.
  - Implements the GSAP-style intro animation logic via a custom `uProgress` uniform, drawing the rivers organically from the center on load.

### `/styles`
Contains the architectural CSS that builds the 3D perspective illusion.
- **`platform.css`**: Defines the `rotateX(24deg)` perspective tilt that maps the HTML UI onto the 3D ground plane. Handles the glassmorphism of the central plateau disc.
- **`ui/`**: Advanced stylesheets for the ambient UI, glowing effects, and typography.

### `/ui`
Contains the Svelte components for the user interface overlay.
- Represents the floating knowledge cards (Buddhism, Taoism, Stoicism, etc.).
- Manages hover interactions, layout positioning on the tilted plane, and content projection.

## Current Development Focus
- **Performance Optimization**: Balancing high-quality 3D curves (up to 800 tubular segments for long paths) with low radius poly-counts to prevent GPU thermal throttling.
- **Shader Efficiency**: Stripping out expensive procedural 2D noise algorithms in favor of mathematical sine-wave approximations to maintain 60FPS on laptops.
- **Perspective Mathematics**: Precisely aligning Catmull-Rom Z/X coordinates so the 3D WebGL rivers never visually overlap each other when projected onto the 2D screen through the 24-degree tilted CSS platform.
