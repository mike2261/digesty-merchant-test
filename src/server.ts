import {
	createStartHandler,
	defaultStreamHandler,
} from "@tanstack/react-start/server";

const handler = createStartHandler(defaultStreamHandler);

export default {
	async fetch(...args: Parameters<typeof handler>) {
		const response = await handler(...args);
		// Required for popup/redirect flows from within iframes
		response.headers.set(
			"Cross-Origin-Opener-Policy",
			"same-origin-allow-popups",
		);
		return response;
	},
};
