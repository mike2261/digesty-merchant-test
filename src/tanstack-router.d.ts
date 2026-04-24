// @tanstack/react-router@1.168.x was published without bundled .d.ts files.
// The package works at runtime; this declaration satisfies TypeScript type resolution.
// The actual types will be available once the package includes .d.ts in dist/esm/.
declare module "@tanstack/react-router" {
	// Core router types
	export function createRouter(options: unknown): unknown;
	export function createRootRoute(options: unknown): unknown;
	export function createFileRoute(path: string): (options: unknown) => unknown;
	export function useSearch(opts: unknown): unknown;

	// Components
	export const Link: React.FC<{ to: string; children?: React.ReactNode; [key: string]: unknown }>;
	export const Outlet: React.FC;
	export const HeadContent: React.FC;
	export const Scripts: React.FC;
	export const RouterProvider: React.FC<{ router: unknown }>;

	// Types
	export interface Register {
		router: unknown;
	}
	export type RouteTree<A, B, C> = unknown;
}

import type React from "react";
