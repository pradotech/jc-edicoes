import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const COMPAT_TARGETS = [
  'chrome >= 79',
  'firefox >= 78',
  'edge >= 79',
  'safari >= 13',
];

export default defineConfig({
  plugins: [
    react(),
    legacy({
      targets: COMPAT_TARGETS,
      modernTargets: COMPAT_TARGETS,
      modernPolyfills: true,
    }),
  ],
});
