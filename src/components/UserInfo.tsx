import { useMiniApp } from "@digesty/miniapp-sdk-react";
import { isStandaloneMode } from "#/lib/auth";

export function UserInfo() {
	const { client, state, ready, isBootstrapping } = useMiniApp();

	if (isBootstrapping) {
		return (
			<div className="hud-panel px-4 py-2 flex items-center gap-3">
				<span className="pixel-spinner inline-block" />
				<span style={{ fontSize: "13px", color: "var(--px-muted)" }}>
					CONNECTING...
				</span>
			</div>
		);
	}

	if (state.status === "authenticated" && state.claims) {
		const claims = state.claims;
		const displayName =
			claims.name ??
			claims.email?.split("@")[0] ??
			`USER#${claims.sub.slice(0, 6)}`;

		const modeLabel = state.mode === "embed" ? "EMBED" : "DIRECT";
		const modeColor = state.mode === "embed" ? "var(--px-cyan)" : "var(--px-purple)";
		const expiresIn = state.expiresAt
			? Math.max(0, Math.floor((state.expiresAt - Date.now()) / 1000 / 60))
			: null;

		return (
			<div className="hud-panel px-4 py-2 flex items-center gap-4 flex-wrap">
				{/* Status dot */}
				<div className="flex items-center gap-2">
					<span
						style={{
							width: "8px",
							height: "8px",
							backgroundColor: "var(--px-green)",
							display: "inline-block",
							boxShadow: "0 0 6px var(--px-green)",
						}}
					/>
					<span style={{ fontSize: "13px", color: "var(--px-green)" }}>
						ONLINE
					</span>
				</div>

				{/* Divider */}
				<span style={{ color: "var(--px-border)", fontSize: "13px" }}>│</span>

				{/* User name */}
				<span style={{ fontSize: "13px", color: "var(--px-text)" }}>
					👤 {displayName.toUpperCase()}
				</span>

				{/* Mode badge */}
				<span
					className="rarity-badge"
					style={{ color: modeColor, borderColor: modeColor }}
				>
					{modeLabel}
				</span>

				{/* Token expiry */}
				{expiresIn !== null && (
					<span style={{ fontSize: "13px", color: "var(--px-muted)" }}>
						⏱ {expiresIn}m
					</span>
				)}

				{/* Refreshing indicator */}
				{state.isRefreshing && (
					<span style={{ fontSize: "13px", color: "var(--px-gold)" }}>
						↻ REFRESHING
					</span>
				)}
			</div>
		);
	}

	// SDK done bootstrapping, no token found
	if (ready) {
		// Direct/standalone: show PKCE login button
		if (isStandaloneMode()) {
			return <DirectLoginButton onLogin={() => client.startDirectLaunch()} />;
		}

		// Inside iframe but unauthenticated — embed flow failed / edge case
		return (
			<div className="hud-panel px-4 py-2">
				<span style={{ fontSize: "13px", color: "var(--px-muted)" }}>
					◌ GUEST MODE
				</span>
			</div>
		);
	}

	// Error state
	return (
		<div className="hud-panel px-4 py-2">
			<span style={{ fontSize: "13px", color: "var(--px-red)" }}>
				✗ AUTH ERROR
			</span>
		</div>
	);
}

interface DirectLoginButtonProps {
	onLogin: () => Promise<void>;
}

function DirectLoginButton({ onLogin }: DirectLoginButtonProps) {
	const handleClick = () => {
		// startDirectLaunch() generates PKCE verifier → stores in sessionStorage →
		// redirects to {digestyOrigin}/apps/{appID}/launch?code_challenge={challenge}
		// On return, MiniAppProvider bootstrap="auto" detects ?launch_code and
		// calls handleCallback() → POST /launch/exchange → authenticated direct mode
		onLogin().catch(() => {
			// redirect already happened or failed silently; nothing to do
		});
	};

	return (
		<button
			type="button"
			className="pixel-btn pixel-btn-primary"
			style={{ fontSize: "13px" }}
			onClick={handleClick}
		>
			⚔ LOGIN WITH DIGESTY
		</button>
	);
}
