import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [viteReact(), tailwindcss()],
  build: { 
    outDir: 'dist-minimal5',
    rollupOptions: { input: '/tmp/test-index.html' }
  }
})
