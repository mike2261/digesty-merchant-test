/**
 * True when the page is running outside an iframe (direct / standalone mode).
 * Safe to call during SSR — returns false on the server.
 */
export function isStandaloneMode(): boolean {
	if (typeof window === "undefined") return false;
	return window === window.top;
}
