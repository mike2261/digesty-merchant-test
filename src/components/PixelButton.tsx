import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "gold" | "primary" | "danger" | "ghost";

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: Variant;
	loading?: boolean;
	children: ReactNode;
}

export function PixelButton({
	variant = "primary",
	loading = false,
	children,
	disabled,
	className = "",
	...props
}: PixelButtonProps) {
	const variantClass = {
		gold: "pixel-btn-gold",
		primary: "pixel-btn-primary",
		danger: "pixel-btn-danger",
		ghost: "pixel-btn-ghost",
	}[variant];

	return (
		<button
			{...props}
			disabled={disabled || loading}
			className={`pixel-btn ${variantClass} ${className}`}
		>
			{loading ? (
				<>
					<span className="pixel-spinner inline-block" />
					<span>LOADING...</span>
				</>
			) : (
				children
			)}
		</button>
	);
}
