# Confluencia

Confluencia is an interactive, esoteric, and philosophical web experience. It visualizes world philosophies, religions, and wisdom traditions (such as Buddhism, Stoicism, Sufism, and Taoism) on a magnificent 3D tilted plateau. 

The application merges a rich, glassmorphism-based HTML/CSS user interface with a deep, magical WebGL background featuring fluid rivers of light that connect the realms of knowledge.

## Features

- **Interactive 3D Plateau**: A visually stunning 2.5D/3D interface where knowledge cards float above an ancient, mystical background.
- **Magical Rivers (WebGL)**: Custom-built fluid light rivers using Three.js Catmull-Rom splines, advanced GLSL noise shaders, and Bloom post-processing to create a breathing, magical atmosphere.
- **Deep Perspective UI**: Advanced CSS perspective transformations (`rotateX`) combined with perfectly aligned Three.js cameras to blend the DOM and the WebGL canvas seamlessly.
- **Glassmorphism & Ambient Styling**: High-end UI design with complex blur filters, glowing borders, and dynamic shadows.

## Tech Stack

- **Framework**: SvelteKit / Svelte 5
- **Language**: TypeScript
- **3D Engine**: Three.js wrapped with [Threlte](https://threlte.xyz/)
- **Styling**: Vanilla CSS (CSS Variables, Grid/Flexbox, 3D Transforms)
- **Animations**: GSAP & CSS Transitions

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open `http://localhost:5173` in your browser.
