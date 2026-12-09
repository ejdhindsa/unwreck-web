import { unwreck } from '@unwreck/core/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
    plugins: [vue(), unwreck()],
    optimizeDeps: {
        exclude: ['@unwreck/core'],
    },
    server: {
        proxy: {
            '/api': {
                target: 'http://127.0.0.1:3000',
                changeOrigin: true,
            },
            '/health': {
                target: 'http://127.0.0.1:3000',
                changeOrigin: true,
            },
        },
    },
    test: {
        environment: 'jsdom',
        include: ['src/**/*.spec.ts'],
    },
})
