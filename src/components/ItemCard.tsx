import { useState } from "react";
import type { ShopItem } from "#/lib/items";
import { RARITY_LABELS } from "#/lib/items";
import { createPaymentOrder } from "#/lib/payment";
import { PixelButton } from "./PixelButton";

interface ItemCardProps {
	item: ShopItem;
}

type BuyState =
	| { status: "idle" }
	| { status: "loading" }
	| { status: "success"; checkoutUrl: string; orderId: string }
	| { status: "error"; message: string };

export function ItemCard({ item }: ItemCardProps) {
	const [buyState, setBuyState] = useState<BuyState>({ status: "idle" });

	const handleBuy = async () => {
		setBuyState({ status: "loading" });

		try {
			const idempotencyKey = `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2)}`;

			const result = await createPaymentOrder({
				data: {
					itemId: item.id,
					itemName: item.name,
					amount: item.price,
					idempotencyKey,
				},
			});

			setBuyState({
				status: "success",
				checkoutUrl: result.checkout_url,
				orderId: result.order.id,
			});

			// Open checkout URL
			const isEmbedded = typeof window !== "undefined" && window !== window.top;
			if (isEmbedded) {
				// In embed mode (inside Digesty iframe): open in new tab
				window.open(result.checkout_url, "_blank", "noopener,noreferrer");
			} else {
				// Standalone mode: redirect in same tab
				window.location.href = result.checkout_url;
			}
		} catch (err) {
			setBuyState({
				status: "error",
				message: err instanceof Error ? err.message : "Unknown error",
			});
		}
	};

	const handleRetry = () => setBuyState({ status: "idle" });

	return (
		<div className="item-card p-4 flex flex-col gap-3">
			{/* Rarity badge */}
			<div className="flex justify-between items-start">
				<span className={`rarity-badge rarity-${item.rarity}`}>
					{RARITY_LABELS[item.rarity]}
				</span>
				<span
					style={{ color: "var(--px-muted)", fontSize: "13px" }}
					className="uppercase"
				>
					{item.category}
				</span>
			</div>

			{/* Icon */}
			<div
				className="text-center py-3"
				style={{ fontSize: "40px", lineHeight: "1" }}
				role="img"
				aria-label={item.name}
			>
				{item.icon}
			</div>

			{/* Name */}
			<h3
				style={{
					fontSize: "14px",
					color: "var(--px-text)",
					margin: 0,
					lineHeight: "1.6",
				}}
			>
				{item.name}
			</h3>

			{/* Description */}
			<p
				style={{
					fontSize: "13px",
					color: "var(--px-muted)",
					margin: 0,
					lineHeight: "1.8",
				}}
			>
				{item.description}
			</p>

			{/* Stats */}
			{item.stats && item.stats.length > 0 && (
				<div
					className="pixel-box-bright p-2 flex flex-col gap-1"
					style={{ fontSize: "13px" }}
				>
					{item.stats.map((stat) => (
						<div
							key={stat.label}
							className="flex justify-between"
						>
							<span style={{ color: "var(--px-muted)" }}>{stat.label}</span>
							<span style={{ color: "var(--px-cyan)" }}>{stat.value}</span>
						</div>
					))}
				</div>
			)}

			{/* Lore */}
			<p
				style={{
					fontSize: "13px",
					color: "var(--px-muted)",
					fontStyle: "italic",
					margin: 0,
					lineHeight: "1.8",
					opacity: 0.7,
				}}
			>
				"{item.lore}"
			</p>

			{/* Price & Buy */}
			<div className="mt-auto pt-2 border-t-2 flex flex-col gap-2" style={{ borderColor: "var(--px-border)" }}>
				<div className="flex justify-between items-center">
					<span style={{ fontSize: "13px", color: "var(--px-muted)" }}>PRICE</span>
					<span
						style={{ fontSize: "15px", color: "var(--px-gold)", fontWeight: "bold" }}
					>
						⭐ {item.price}
					</span>
				</div>

				{buyState.status === "idle" && (
					<PixelButton variant="gold" onClick={handleBuy} className="w-full justify-center">
						BUY NOW
					</PixelButton>
				)}

				{buyState.status === "loading" && (
					<PixelButton variant="gold" loading className="w-full justify-center">
						BUY NOW
					</PixelButton>
				)}

				{buyState.status === "success" && (
					<div className="flex flex-col gap-2">
						<div
							className="text-center py-2 pixel-box"
							style={{ fontSize: "13px", color: "var(--px-green)" }}
						>
							✓ ORDER CREATED!
						</div>
						<a
							href={buyState.checkoutUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="pixel-btn pixel-btn-primary w-full justify-center text-center"
							style={{ textDecoration: "none", fontSize: "13px" }}
						>
							OPEN CHECKOUT →
						</a>
						<PixelButton
							variant="ghost"
							onClick={handleRetry}
							className="w-full justify-center"
						>
							BUY ANOTHER
						</PixelButton>
					</div>
				)}

				{buyState.status === "error" && (
					<div className="flex flex-col gap-2">
						<div
							className="pixel-box p-2"
							style={{ fontSize: "13px", color: "var(--px-red)", lineHeight: "1.8" }}
						>
							✗ ERROR: {buyState.message}
						</div>
						<PixelButton variant="ghost" onClick={handleRetry} className="w-full justify-center">
							RETRY
						</PixelButton>
					</div>
				)}
			</div>
		</div>
	);
}
