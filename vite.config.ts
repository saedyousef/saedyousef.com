import { defineConfig } from 'vitest/config';

export default defineConfig({
    // Relative paths, so that a build also works from a version folder such as /v1/.
    base: './',
    test: {
        environment: 'jsdom',
        include: ['tests/**/*.test.ts'],
        restoreMocks: true
    }
});
