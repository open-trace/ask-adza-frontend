import { defineConfig } from 'vite'
import path from 'path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@stripe/react-stripe-js': path.resolve(__dirname, './src/shims/stripe-react.tsx'),
      '@stripe/stripe-js': path.resolve(__dirname, './src/shims/stripe-js.ts'),
    },
  },
})
