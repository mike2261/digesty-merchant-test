import { MiniAppProvider } from "@digesty/miniapp-sdk-react";
import {
	createRootRoute,
	HeadContent,
	Scripts,
} from "@tanstack/react-router";
import globalCss from "../styles/global.css?url";

export const Route = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1",
			},
			{ title: "Pixel Dungeon Shop | Digesty Merchant Demo" },
			{
				name: "description",
				content: "A pixel-style RPG shop — Digesty merchant SDK demo",
			},
		],
		links: [{ rel: "stylesheet", href: globalCss }],
	}),
	// shellComponent renders the full HTML document shell.
	// Use {children} here — NOT <Outlet />. <Outlet /> belongs in a regular component.
	shellComponent: Shell,
});

function Shell({ children }: { children: React.ReactNode }) {
	const appID = import.meta.env["VITE_MERCHANT_APP_ID"] ?? "digesty-merchant-test";
	const apiURL = import.meta.env["VITE_DIGESTY_API_URL"] ?? "https://worker.digesty.ai";
	const digestyOrigin = import.meta.env["VITE_DIGESTY_ORIGIN"] ?? "https://digesty.vn";

	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<HeadContent />
			</head>
			<body>
				<MiniAppProvider
					config={{
						appID,
						apiURL,
						digestyOrigin,
						autoRefresh: true,
					}}
					bootstrap="auto"
				>
					{children}
				</MiniAppProvider>
				<Scripts />
			</body>
		</html>
	);
}
