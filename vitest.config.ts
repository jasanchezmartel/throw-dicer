import { defineConfig } from 'vitest/config'

export default defineConfig({
    test: {
        environment: 'jsdom',
        globals: true,
        include: ['specs/**/*.ts', 'specs/**/*.spec.ts']
    }
})
