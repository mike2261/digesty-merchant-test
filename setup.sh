#!/usr/bin/env bash
# First-time setup for digesty-merchant-test
set -e

echo "📦 Installing dependencies..."
npm install

echo ""
echo "✅ Done! Next steps:"
echo ""
echo "  1. Copy .env.example to .env and fill in your credentials:"
echo "     cp .env.example .env"
echo ""
echo "  2. Start dev server:"
echo "     npm run dev"
echo ""
echo "  3. Or deploy to Cloudflare:"
echo "     npm run build"
echo "     wrangler secret put MERCHANT_APP_SECRET"
echo "     wrangler deploy"
echo ""
echo "  See README.md for full documentation."
