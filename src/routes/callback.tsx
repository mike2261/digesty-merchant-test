import { useMiniApp } from "@digesty/miniapp-sdk-react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/callback")({
	component: CallbackPage,
});

function CallbackPage() {
	const { state, isBootstrapping } = useMiniApp();
	const navigate = useNavigate();

	useEffect(() => {
		if (isBootstrapping) return;
		if (state.status === "authenticated") {
			navigate({ to: "/", replace: true });
		}
	}, [isBootstrapping, state.status, navigate]);

	const isError = !isBootstrapping && state.status !== "authenticated";

	return (
		<div
			style={{
				minHeight: "100vh",
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				flexDirection: "column",
				gap: "24px",
				fontFamily: "'Press Start 2P', monospace",
				backgroundColor: "var(--px-bg)",
				color: "var(--px-text)",
			}}
		>
			{isError ? (
				<>
					<p style={{ fontSize: "13px", color: "var(--px-red)", textAlign: "center", lineHeight: 2 }}>
						✗ AUTH FAILED
					</p>
					<p style={{ fontSize: "11px", color: "var(--px-muted)", textAlign: "center", lineHeight: 2 }}>
						Could not complete login.
					</p>
					<button
						type="button"
						className="pixel-btn pixel-btn-primary"
						style={{ fontSize: "13px" }}
						onClick={() => navigate({ to: "/", replace: true })}
					>
						← BACK TO SHOP
					</button>
				</>
			) : (
				<>
					<span className="pixel-spinner" style={{ width: "24px", height: "24px" }} />
					<p style={{ fontSize: "13px", color: "var(--px-muted)", textAlign: "center", lineHeight: 2 }}>
						AUTHENTICATING...
					</p>
				</>
			)}
		</div>
	);
}
