import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

/** Shared 1200×630 social-share card in the site's dark & gold style. */
export function ogCard({ brand, title, subtitle, footer }: { brand: string; title: string; subtitle: string; footer?: string }) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "70px 80px",
          background: "radial-gradient(70% 80% at 75% 35%, #2b2418 0%, #0a0a0b 65%)",
          color: "#f2ede4",
          fontFamily: "serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="44" height="44" viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="22.5" fill="none" stroke="#c9a96e" strokeWidth="3.2" />
            {[0, 60, 120, 180, 240, 300].map((r) => (
              <path key={r} d="M32 9.5 L40.5 27.5" stroke="#c9a96e" strokeWidth="3.2" strokeLinecap="round" transform={`rotate(${r} 32 32)`} />
            ))}
            <circle cx="32" cy="32" r="6.5" fill="#c9a96e" />
          </svg>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 8, color: "#c9a96e" }}>{brand.toUpperCase()}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: title.length > 40 ? 68 : 82, lineHeight: 1.04, maxWidth: 1000 }}>{title}</div>
          <div style={{ marginTop: 28, fontSize: 28, color: "#a7a198", fontFamily: "sans-serif" }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ display: "flex", height: 2, width: 220, background: "#c9a96e" }} />
          {footer && <div style={{ display: "flex", fontSize: 22, color: "#a7a198", fontFamily: "sans-serif" }}>{footer}</div>}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
