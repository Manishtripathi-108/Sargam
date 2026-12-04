import { parseEnv } from './src/config/env';
import { defineConfig } from 'tsdown';

export default defineConfig({
    entry: ['src/server.ts'],
    format: ['esm'],
    platform: 'node',
    outDir: 'dist',
    clean: true,
    dts: false,
    sourcemap: true,
    fixedExtension: false,
    plugins: [
        {
            name: 'validate-env',
            buildStart() {
                parseEnv();
            },
        },
    ],
});
