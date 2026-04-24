import { createServerFn } from "@tanstack/react-start";

// ---------------------------------------------------------------------------
// HMAC-SHA256 signing helper (uses Web Crypto API — works in Cloudflare Workers)
// ---------------------------------------------------------------------------
async function signHmac(secret: string, message: string): Promise<string> {
	const key = await crypto.subtle.importKey(
		"raw",
		new TextEncoder().encode(secret),
		{ name: "HMAC", hash: "SHA-256" },
		false,
		["sign"],
	);
	const signature = await crypto.subtle.sign(
		"HMAC",
		key,
		new TextEncoder().encode(message),
	);
	return Array.from(new Uint8Array(signature))
		.map((b) => b.toString(16).padStart(2, "0"))
		.join("");
}

// ---------------------------------------------------------------------------
// Build HMAC-signed request headers for Digesty merchant API
// canonical: {timestamp}.{METHOD}.{path}.{rawBody}
// ---------------------------------------------------------------------------
async function buildMerchantHeaders(
	method: string,
	path: string,
	body: string,
	appId: string,
	appSecret: string,
): Promise<Record<string, string>> {
	const timestamp = Math.floor(Date.now() / 1000);
	const canonical = `${timestamp}.${method}.${path}.${body}`;
	const signature = await signHmac(appSecret, canonical);

	return {
		"Content-Type": "application/json",
		"X-App-Id": appId,
		"X-Timestamp": timestamp.toString(),
		"X-Signature": signature,
	};
}

// ---------------------------------------------------------------------------
// Server types
// ---------------------------------------------------------------------------
export interface PaymentOrderResult {
	order: {
		id: string;
		status: string;
		amount: number;
		currency: string;
		description: string | null;
		expires_at: string | null;
	};
	checkout_token: string;
	checkout_url: string;
}

export interface CreateOrderInput {
	itemId: string;
	itemName: string;
	amount: number;
	idempotencyKey: string;
}

// ---------------------------------------------------------------------------
// createPaymentOrder — runs on the server (Cloudflare Worker)
// Calls POST /api/v2/payment-orders on Digesty worker with HMAC auth
// ---------------------------------------------------------------------------
export const createPaymentOrder = createServerFn({ method: "POST" })
	.inputValidator((data: CreateOrderInput) => data)
	.handler(async ({ data }): Promise<PaymentOrderResult> => {
		const appId = process.env["MERCHANT_APP_ID"] ?? "";
		const appSecret = process.env["MERCHANT_APP_SECRET"] ?? "";
		const apiUrl =
			process.env["DIGESTY_API_URL"] ?? "https://worker.digesty.ai";

		if (!appId || !appSecret) {
			throw new Error(
				"Merchant credentials not configured. Set MERCHANT_APP_ID and MERCHANT_APP_SECRET.",
			);
		}

		const path = "/api/v2/payment-orders";
		const requestBody = JSON.stringify({
			amount: data.amount,
			description: `Purchase: ${data.itemName}`,
			idempotency_key: data.idempotencyKey,
		});

		const headers = await buildMerchantHeaders(
			"POST",
			path,
			requestBody,
			appId,
			appSecret,
		);

		const response = await fetch(`${apiUrl}${path}`, {
			method: "POST",
			headers,
			body: requestBody,
		});

		if (!response.ok) {
			const errText = await response.text().catch(() => "Unknown error");
			throw new Error(
				`Digesty API error ${response.status}: ${errText}`,
			);
		}

		const json = (await response.json()) as {
			data: PaymentOrderResult;
		};

		return json.data;
	});

// ---------------------------------------------------------------------------
// getPaymentOrderStatus — check order status by ID
// ---------------------------------------------------------------------------
export const getPaymentOrderStatus = createServerFn({ method: "GET" })
	.inputValidator((data: { orderId: string }) => data)
	.handler(async ({ data }) => {
		const appId = process.env["MERCHANT_APP_ID"] ?? "";
		const appSecret = process.env["MERCHANT_APP_SECRET"] ?? "";
		const apiUrl =
			process.env["DIGESTY_API_URL"] ?? "https://worker.digesty.ai";

		if (!appId || !appSecret) {
			throw new Error("Merchant credentials not configured.");
		}

		const path = `/api/v2/payment-orders/${data.orderId}`;
		const headers = await buildMerchantHeaders(
			"GET",
			path,
			"",
			appId,
			appSecret,
		);

		const response = await fetch(`${apiUrl}${path}`, {
			method: "GET",
			headers,
		});

		if (!response.ok) {
			throw new Error(`Digesty API error ${response.status}`);
		}

		return response.json() as Promise<{
			data: {
				id: string;
				status: string;
				amount: number;
				currency: string;
				paid_at: string | null;
			};
		}>;
	});
