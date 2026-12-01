import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const COMPAT_TARGETS = [
  'chrome >= 79',
  'firefox >= 78',
  'edge >= 79',
  'safari >= 13',
];

const BUILD_VERSION = String(Date.now());

function versionJsonPlugin(): Plugin {
  return {
    name: 'version-json-plugin',
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify({ version: BUILD_VERSION }),
      });
    },
  };
}

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(BUILD_VERSION),
  },
  plugins: [
    react(),
    legacy({
      targets: COMPAT_TARGETS,
      modernTargets: COMPAT_TARGETS,
      modernPolyfills: true,
    }),
    versionJsonPlugin(),
  ],
});
