import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@hsiabo/content': path.resolve(__dirname, 'packages/content/src/index.ts'),
      '@hsiabo/game-core': path.resolve(__dirname, 'packages/game-core/src/index.ts'),
      '@hsiabo/cloud-client': path.resolve(__dirname, 'packages/cloud-client/src/index.ts')
    }
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    testTimeout: 15000
  }
});
