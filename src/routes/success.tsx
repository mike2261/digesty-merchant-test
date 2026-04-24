import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PixelButton } from "#/components/PixelButton";
import { getPaymentOrderStatus } from "#/lib/payment";

interface SuccessSearch {
	order_id?: string;
}

export const Route = createFileRoute("/success")({
	validateSearch: (search: Record<string, unknown>): SuccessSearch => ({
		order_id: typeof search["order_id"] === "string" ? search["order_id"] : undefined,
	}),
	component: SuccessPage,
});

type OrderStatus = "loading" | "paid" | "pending" | "cancelled" | "expired" | "unknown";

function SuccessPage() {
	const search = useSearch({ from: "/success" }) as SuccessSearch;
	const order_id = search.order_id;
	const [orderStatus, setOrderStatus] = useState<OrderStatus>("loading");
	const [paidAt, setPaidAt] = useState<string | null>(null);
	const [amount, setAmount] = useState<number | null>(null);

	useEffect(() => {
		if (!order_id) {
			setOrderStatus("unknown");
			return;
		}

		let active = true;

		const checkStatus = async () => {
			try {
				const result = await getPaymentOrderStatus({
					data: { orderId: order_id },
				});
				if (!active) return;
				const status = result.data.status as OrderStatus;
				setOrderStatus(status);
				setAmount(result.data.amount);
				if (result.data.paid_at) setPaidAt(result.data.paid_at);

				// Poll if still pending/processing
				if (status === "pending" || status === "loading") {
					setTimeout(checkStatus, 3000);
				}
			} catch {
				if (active) setOrderStatus("unknown");
			}
		};

		checkStatus();
		return () => { active = false; };
	}, [order_id]);

	return (
		<div
			style={{
				minHeight: "100vh",
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				justifyContent: "center",
				padding: "32px 16px",
				position: "relative",
				zIndex: 1,
			}}
		>
			<div
				className="pixel-box"
				style={{
					maxWidth: "480px",
					width: "100%",
					padding: "32px",
					textAlign: "center",
				}}
			>
				{/* Status Icon */}
				<div style={{ fontSize: "48px", marginBottom: "16px", lineHeight: "1" }}>
					{orderStatus === "loading" && "⏳"}
					{orderStatus === "paid" && "🎉"}
					{orderStatus === "pending" && "⏳"}
					{orderStatus === "cancelled" && "❌"}
					{orderStatus === "expired" && "⌛"}
					{orderStatus === "unknown" && "❓"}
				</div>

				{/* Status heading */}
				<h1
					style={{
						fontSize: "15px",
						margin: "0 0 8px",
						color:
							orderStatus === "paid"
								? "var(--px-green)"
								: orderStatus === "loading" || orderStatus === "pending"
								  ? "var(--px-gold)"
								  : "var(--px-red)",
					}}
				>
					{orderStatus === "loading" && "CHECKING..."}
					{orderStatus === "paid" && "PAYMENT CONFIRMED!"}
					{orderStatus === "pending" && "AWAITING PAYMENT..."}
					{orderStatus === "cancelled" && "ORDER CANCELLED"}
					{orderStatus === "expired" && "ORDER EXPIRED"}
					{orderStatus === "unknown" && "STATUS UNKNOWN"}
				</h1>

				{/* Order details */}
				{order_id && (
					<div
						className="pixel-box-bright my-4"
						style={{ padding: "12px", textAlign: "left" }}
					>
						<div
							className="flex flex-col gap-2"
							style={{ fontSize: "13px" }}
						>
							<div className="flex justify-between">
								<span style={{ color: "var(--px-muted)" }}>ORDER ID</span>
								<span
									style={{
										color: "var(--px-cyan)",
										fontFamily: "monospace",
										wordBreak: "break-all",
									}}
								>
									{order_id.slice(0, 8)}...
								</span>
							</div>
							{amount !== null && (
								<div className="flex justify-between">
									<span style={{ color: "var(--px-muted)" }}>AMOUNT</span>
									<span style={{ color: "var(--px-gold)" }}>⭐ {amount}</span>
								</div>
							)}
							{paidAt && (
								<div className="flex justify-between">
									<span style={{ color: "var(--px-muted)" }}>PAID AT</span>
									<span style={{ color: "var(--px-green)" }}>
										{new Date(paidAt).toLocaleString()}
									</span>
								</div>
							)}
							<div className="flex justify-between">
								<span style={{ color: "var(--px-muted)" }}>STATUS</span>
								<span
									style={{
										color:
											orderStatus === "paid"
												? "var(--px-green)"
												: orderStatus === "loading" || orderStatus === "pending"
												  ? "var(--px-gold)"
												  : "var(--px-red)",
										textTransform: "uppercase",
									}}
								>
									{orderStatus === "loading" ? "LOADING..." : orderStatus}
								</span>
							</div>
						</div>
					</div>
				)}

				{/* Message */}
				<p
					style={{
						fontSize: "13px",
						color: "var(--px-muted)",
						lineHeight: "1.8",
						margin: "0 0 20px",
					}}
				>
					{orderStatus === "paid" &&
						"Your items have been added to your inventory. Thank you for your purchase!"}
					{orderStatus === "pending" &&
						"Your payment is still being processed. This page will update automatically."}
					{orderStatus === "cancelled" &&
						"Your order was cancelled. No credits were charged."}
					{orderStatus === "expired" &&
						"Your order has expired. Please try again."}
					{orderStatus === "unknown" &&
						"Could not fetch order status. Please check your account or contact support."}
					{orderStatus === "loading" && "Fetching order status..."}
				</p>

				{/* Loading bar for pending */}
				{(orderStatus === "loading" || orderStatus === "pending") && (
					<div
						style={{
							height: "8px",
							backgroundColor: "var(--px-surface-2)",
							border: "2px solid var(--px-border)",
							marginBottom: "20px",
							overflow: "hidden",
						}}
					>
						<div
							style={{
								height: "100%",
								backgroundColor: "var(--px-gold)",
								animation: "progress-bar 2s ease-in-out infinite",
								width: "40%",
							}}
						/>
					</div>
				)}

				{/* CTA buttons */}
				<div className="flex flex-col gap-3">
					<Link to="/">
						<PixelButton variant="primary" className="w-full justify-center">
							← BACK TO SHOP
						</PixelButton>
					</Link>
					{orderStatus === "paid" && (
						<Link to="/">
							<PixelButton variant="gold" className="w-full justify-center">
								🛒 SHOP MORE
							</PixelButton>
						</Link>
					)}
				</div>
			</div>

			{/* Pixel art confetti for paid */}
			{orderStatus === "paid" && (
				<div
					style={{
						position: "fixed",
						top: 0,
						left: 0,
						right: 0,
						bottom: 0,
						pointerEvents: "none",
						overflow: "hidden",
						zIndex: 0,
					}}
					aria-hidden="true"
				>
					{Array.from({ length: 20 }).map((_, i) => (
						<div
							// biome-ignore lint/suspicious/noArrayIndexKey: static decorative list
							key={i}
							style={{
								position: "absolute",
								left: `${(i * 5) % 100}%`,
								top: "-20px",
								fontSize: "12px",
								animation: `fall ${1.5 + (i % 3) * 0.5}s linear ${(i * 0.15) % 2}s infinite`,
							}}
						>
							{["⭐", "💎", "✨", "🎉", "⚡"][i % 5]}
						</div>
					))}
				</div>
			)}

			<style>{`
        @keyframes progress-bar {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(350%); }
        }
        @keyframes fall {
          from { transform: translateY(-20px) rotate(0deg); opacity: 1; }
          to   { transform: translateY(110vh) rotate(360deg); opacity: 0.3; }
        }
      `}</style>
		</div>
	);
}
