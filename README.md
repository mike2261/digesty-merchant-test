# Digesty Merchant Test App 🏰

A pixel-style RPG shop for testing the Digesty MiniApp SDK embed mode and Payment Order API.

## Stack

Same as `digesty-frontend-v2`:
- **Framework**: TanStack Start (React 19 + TanStack Router v1 + Vite)
- **Styling**: Tailwind CSS v4 + "Press Start 2P" pixel font
- **State**: Jotai
- **Deployment**: Cloudflare Workers

## Architecture

```
digesty-merchant-test/
├── src/
│   ├── routes/
│   │   ├── __root.tsx        # Root layout — MiniAppProvider (embed mode SDK init)
│   │   ├── index.tsx         # Pixel shop — item grid
│   │   └── success.tsx       # Post-payment confirmation page
│   ├── components/
│   │   ├── PixelButton.tsx   # Pixel-styled button
│   │   ├── ItemCard.tsx      # Shop item card with buy flow
│   │   └── UserInfo.tsx      # HUD showing SDK auth state / user claims
│   ├── lib/
│   │   ├── items.ts          # Shop item catalog
│   │   └── payment.ts        # TanStack server functions — HMAC signing + Digesty API calls
│   ├── vendor/               # Vendored SDK source (from digesty-worker packages/)
│   │   ├── miniapp-protocol/
│   │   ├── miniapp-sdk/
│   │   └── miniapp-sdk-react/
│   └── server.ts             # Cloudflare Worker entry
├── wrangler.toml             # Cloudflare config
└── .env.example              # Environment variables reference
```

## Payment Flow

```
User clicks "Buy"
  → Client calls createPaymentOrder() server function
    → Server signs request with HMAC-SHA256
    → Calls POST /api/v2/payment-orders on Digesty Worker
    → Returns { order, checkout_url }
  → If embedded (iframe): window.open(checkout_url, '_blank')
  → If standalone: window.location.href = checkout_url
User approves on Digesty checkout page
  → Digesty redirects to /success?order_id=xxx (app's registered redirect URL)
Success page polls GET /api/v2/payment-orders/:id for final status
```

## HMAC Signing

Every merchant API request is signed:

```
canonical = {timestamp}.{METHOD}.{path}.{rawBody}
X-Signature = hex(HMAC-SHA256(MERCHANT_APP_SECRET, canonical))
```

Headers sent:
- `X-App-Id: your-app-id`
- `X-Timestamp: unix-seconds`
- `X-Signature: hex-hmac`

## Setup

### 1. Register your app

Register a merchant app in Digesty's admin panel to get:
- `MERCHANT_APP_ID` — your app identifier (public)
- `MERCHANT_APP_SECRET` — your HMAC signing secret (keep private)
- Configure your `redirect_url` as: `https://your-deployed-url.workers.dev/success`

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your values
```

For local dev, the `.env` file is used. For Cloudflare deployment, set secrets via:

```bash
wrangler secret put MERCHANT_APP_SECRET
```

And update `wrangler.toml` vars:
```toml
[vars]
MERCHANT_APP_ID = "your-actual-app-id"
DIGESTY_API_URL = "https://worker.digesty.ai"
DIGESTY_ORIGIN = "https://digesty.vn"
```

### 3. Install & develop

```bash
npm install
npm run dev          # TanStack Start dev server on :3001
```

For local Cloudflare Worker simulation:
```bash
wrangler dev         # Runs with workerd runtime
```

### 4. Deploy to Cloudflare

```bash
npm run build        # Build client + server
wrangler deploy      # Deploy to Cloudflare Workers
```

Your app will be live at: `https://digesty-merchant-test.your-account.workers.dev`

### 5. Test in Digesty

1. Register your app URL in Digesty's miniapp registry
2. Open the app from Digesty — it will embed in an iframe
3. The SDK auto-initializes in embed mode, gets the user's JWT
4. Click any item's "Buy Now" button to trigger a payment order
5. Approve the payment on Digesty's checkout page
6. Return to `/success` to see the order confirmation

## Environment Variables

| Variable | Where | Description |
|---|---|---|
| `VITE_MERCHANT_APP_ID` | Client | App ID for SDK config (non-sensitive) |
| `VITE_DIGESTY_API_URL` | Client | Digesty API base URL |
| `VITE_DIGESTY_ORIGIN` | Client | Digesty origin for SDK postMessage |
| `MERCHANT_APP_ID` | Server | Same app ID used in HMAC headers |
| `MERCHANT_APP_SECRET` | Server 🔒 | HMAC signing secret — never expose client-side |
| `DIGESTY_API_URL` | Server | Digesty Worker API base URL |

## SDK Integration

The MiniApp SDK runs in **embed mode** — it detects the Digesty parent frame via
`postMessage` handshake, extracts the JWT launch token from the URL hash, and makes
the user's claims available via `useMiniApp()`.

```tsx
import { useMiniApp } from "@digesty/miniapp-sdk-react";

function MyComponent() {
  const { state } = useMiniApp();

  if (state.status === "authenticated") {
    console.log(state.claims?.sub);    // User ID
    console.log(state.claims?.email);  // Email (if scope granted)
    console.log(state.claims?.name);   // Display name
  }
}
```
