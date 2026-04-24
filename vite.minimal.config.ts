import { defineConfig } from "vite";
export default defineConfig({
  build: { outDir: 'dist-minimal', lib: { entry: 'src/styles/global.css', formats: ['es'] } }
})
