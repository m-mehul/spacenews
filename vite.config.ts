import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages serves the site from /spacenews/; the deploy workflow sets BASE_PATH.
  base: process.env.BASE_PATH || '/',
  plugins: [tailwindcss(), react()],
  build: {
    // three.js alone minifies to ~740 kB and cannot be split further. It is
    // lazy-loaded with the hero scene (not on the critical path), so the limit
    // is raised just above it rather than hiding real regressions.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      output: {
        // Keep the heavy 3D libraries in their own long-cached chunks; they are
        // only requested once the lazy hero scene loads.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|zustand)[\\/]/, priority: 20 },
            { name: 'three', test: /node_modules[\\/]three[\\/]/, priority: 10 },
            { name: 'r3f', test: /node_modules[\\/](@react-three|three-stdlib|troika|camera-controls|maath)/, priority: 10 },
          ],
        },
      },
    },
  },
})
