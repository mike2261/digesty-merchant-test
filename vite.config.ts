import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

// @cloudflare/vite-plugin is used by `wrangler dev` for local CF runtime simulation.
// Plain `vite dev` / `vite build` does not need it.

export default defineConfig({
	server: {
		port: 3001,
	},
	plugins: [
		tsConfigPaths({ projects: ["./tsconfig.json"] }),
		tanstackStart({ target: "cloudflare-worker" }),
		viteReact(),
		tailwindcss(),
	],
});
