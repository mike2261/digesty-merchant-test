import { createFileRoute } from "@tanstack/react-router";
import { ItemCard } from "#/components/ItemCard";
import { UserInfo } from "#/components/UserInfo";
import { SHOP_ITEMS } from "#/lib/items";

export const Route = createFileRoute("/")({
  component: StorePage,
});

function StorePage() {
  return (
    <div
      style={{
        minHeight: "100vh",
        position: "relative",
        zIndex: 1,
      }}
    >
      {/* ── Header ────────────────────────────── */}
      <header
        style={{
          borderBottom: "3px solid var(--px-border)",
          backgroundColor: "rgba(26, 28, 44, 0.98)",
          position: "sticky",
          top: 0,
          zIndex: 50,
          backdropFilter: "blur(4px)",
        }}
      >
        <div
          style={{
            maxWidth: "1000px",
            margin: "0 auto",
            padding: "12px 16px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          {/* Logo */}
          <div>
            <h1
              style={{
                fontSize: "32px",
                color: "var(--px-gold)",
                margin: 0,
                letterSpacing: "0.05em",
                textShadow: "2px 2px 0 rgba(0,0,0,0.8)",
              }}
            >
              ⚔ DUNGEON SHOP
            </h1>
            <p
              style={{
                fontSize: "15px",
                color: "var(--px-muted)",
                margin: "4px 0 0",
                letterSpacing: "0.1em",
              }}
            >
              DIGESTY MERCHANT DEMO
            </p>
          </div>

          {/* User HUD */}
          <UserInfo />
        </div>
      </header>

      {/* ── Main content ──────────────────────── */}
      <main
        style={{
          maxWidth: "1000px",
          margin: "0 auto",
          padding: "32px 16px 64px",
        }}
      >
        {/* Welcome banner */}
        <div className="pixel-box mb-8" style={{ padding: "16px 20px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <span style={{ fontSize: "24px" }}>🏰</span>
            <div>
              <p
                style={{
                  fontSize: "9px",
                  color: "var(--px-gold)",
                  margin: "0 0 4px",
                }}
              >
                WELCOME, ADVENTURER!
              </p>
              <p
                style={{
                  fontSize: "7px",
                  color: "var(--px-muted)",
                  margin: 0,
                  lineHeight: "1.8",
                }}
              >
                Browse our wares. Pay with Digesty Credits.
                <span className="blink" style={{ color: "var(--px-gold)" }}>
                  _
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Section heading */}
        <div
          className="flex items-center gap-4 mb-6"
          style={{
            borderBottom: "2px solid var(--px-border)",
            paddingBottom: "12px",
          }}
        >
          <h2 style={{ fontSize: "10px", margin: 0, color: "var(--px-text)" }}>
            🛒 ITEMS FOR SALE
          </h2>
          <span style={{ fontSize: "7px", color: "var(--px-muted)" }}>
            {SHOP_ITEMS.length} items available
          </span>
        </div>

        {/* Items grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: "16px",
          }}
        >
          {SHOP_ITEMS.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>

        {/* Footer note */}
        <div
          className="pixel-box mt-12"
          style={{ padding: "12px 16px", textAlign: "center" }}
        >
          <p
            style={{
              fontSize: "7px",
              color: "var(--px-muted)",
              margin: 0,
              lineHeight: "1.8",
            }}
          >
            Payments processed securely via{" "}
            <span style={{ color: "var(--px-cyan)" }}>DIGESTY</span> credit
            system.
            <br />
            This is a merchant SDK demo app.
          </p>
        </div>
      </main>
    </div>
  );
}
