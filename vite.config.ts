import {defineConfig} from 'vite';

// Use Vite's asset graph for the HTML, CSS and imports. Only public/ is copied verbatim.
export default defineConfig({
  base: './',
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
