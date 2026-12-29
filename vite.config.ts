import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { portfolio } from './src/data/index.ts';
import { createLlmsText } from './src/llms.ts';

/** Adds llms.txt to the build and to the dev server. */
function llmsText(): Plugin {
    return {
        name: 'llms-text',
        configureServer(server) {
            server.middlewares.use('/llms.txt', (_request, response) => {
                response.setHeader('Content-Type', 'text/plain; charset=utf-8');
                response.end(createLlmsText(portfolio));
            });
        },
        generateBundle() {
            this.emitFile({ type: 'asset', fileName: 'llms.txt', source: createLlmsText(portfolio) });
        }
    };
}

export default defineConfig({
    // Relative paths, so that a build also works from a version folder such as /v1/.
    base: './',
    plugins: [llmsText()],
    test: {
        environment: 'jsdom',
        include: ['tests/**/*.test.ts'],
        restoreMocks: true
    }
});
