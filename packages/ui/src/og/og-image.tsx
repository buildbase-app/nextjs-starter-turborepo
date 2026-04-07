import { SiteConfig } from "@cms/utils/config";
export interface OGImageProps {
  appName?: string;
  badge?: string;
  title?: string;
  titleGradient?: string;
  subtitle?: string;
}

/**
 * Shared OG image JSX design — used by all apps via next/og ImageResponse.
 * Compatible with Satori (inline styles + flexbox only, no CSS grid).
 */
export function OGImage({
  appName = "EmailBuilder Studio",
  badge = "Visual Email Builder",
  title = "Build emails that",
  titleGradient = "actually convert.",
  subtitle = "Drag-and-drop editor · Multi-provider sending · Real-time analytics",
}: OGImageProps) {
  return (
    <div
      style={{
        width: "1200px",
        height: "630px",
        display: "flex",
        flexDirection: "column",
        background: "#0F0F23",
        position: "relative",
        overflow: "hidden",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      {/* Grid overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(99,102,241,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.07) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          display: "flex",
        }}
      />

      {/* Top radial glow */}
      <div
        style={{
          position: "absolute",
          top: "-180px",
          left: "50%",
          transform: "translateX(-50%)",
          width: "900px",
          height: "520px",
          background:
            "radial-gradient(ellipse at center, rgba(99,102,241,0.32) 0%, rgba(6,182,212,0.12) 45%, transparent 70%)",
          display: "flex",
        }}
      />

      {/* Bottom-right cyan glow */}
      <div
        style={{
          position: "absolute",
          bottom: "-100px",
          right: "-80px",
          width: "420px",
          height: "420px",
          background: "radial-gradient(ellipse at center, rgba(6,182,212,0.18) 0%, transparent 65%)",
          display: "flex",
        }}
      />

      {/* Left purple glow */}
      <div
        style={{
          position: "absolute",
          bottom: "20px",
          left: "-80px",
          width: "340px",
          height: "340px",
          background: "radial-gradient(ellipse at center, rgba(139,92,246,0.14) 0%, transparent 65%)",
          display: "flex",
        }}
      />

      {/* ── Left content ────────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          bottom: 0,
          width: "680px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "72px 64px 72px 80px",
        }}
      >
        {/* Logo row */}
        <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "44px" }}>
          <div
            style={{
              width: "50px",
              height: "50px",
              borderRadius: "14px",
              background: "linear-gradient(135deg, #6366F1, #06B6D4)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 28px rgba(99,102,241,0.55)",
            }}
          >
            {/* Email icon SVG */}
            <svg width="26" height="26" viewBox="0 0 24 24" fill="white">
              <path d="M20 4H4C2.9 4 2 4.9 2 6v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4.7l-8 5.3-8-5.3V6l8 5.3L20 6v2.7z" />
            </svg>
          </div>
          <span
            style={{
              fontSize: "22px",
              fontWeight: 700,
              color: "rgba(255,255,255,0.88)",
              letterSpacing: "-0.3px",
            }}
          >
            {appName}
          </span>
        </div>

        {/* Badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            border: "1px solid rgba(99,102,241,0.4)",
            background: "rgba(99,102,241,0.12)",
            borderRadius: "100px",
            padding: "6px 16px",
            marginBottom: "28px",
            alignSelf: "flex-start",
          }}
        >
          <div
            style={{
              width: "7px",
              height: "7px",
              borderRadius: "50%",
              background: "#818CF8",
              boxShadow: "0 0 8px #6366F1",
            }}
          />
          <span
            style={{
              fontSize: "12px",
              fontWeight: 600,
              color: "rgba(165,170,255,0.9)",
              letterSpacing: "0.8px",
              textTransform: "uppercase",
            }}
          >
            {badge}
          </span>
        </div>

        {/* Headline */}
        <div style={{ display: "flex", flexDirection: "column", marginBottom: "22px" }}>
          <span
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-2px",
              color: "#ffffff",
            }}
          >
            {title}
          </span>
          <span
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-2px",
              background: "linear-gradient(90deg, #818CF8 0%, #06B6D4 100%)",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            {titleGradient}
          </span>
        </div>

        {/* Subtitle */}
        <p
          style={{
            fontSize: "20px",
            fontWeight: 400,
            color: "rgba(255,255,255,0.42)",
            lineHeight: 1.5,
            margin: 0,
            marginBottom: "44px",
          }}
        >
          {subtitle}
        </p>

        {/* Feature pills */}
        <div style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>
          {["Drag & drop editor", "6+ providers", "Real-time tracking", "Free tier"].map(f => (
            <div
              key={f}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "7px",
                fontSize: "13px",
                color: "rgba(255,255,255,0.45)",
                fontWeight: 500,
              }}
            >
              <div
                style={{
                  width: "18px",
                  height: "18px",
                  borderRadius: "50%",
                  background: "rgba(16,185,129,0.15)",
                  border: "1px solid rgba(16,185,129,0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "10px",
                  color: "#10B981",
                  fontWeight: 700,
                }}
              >
                ✓
              </div>
              {f}
            </div>
          ))}
        </div>
      </div>

      {/* ── Right card mockup ────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          right: "72px",
          top: "50%",
          transform: "translateY(-50%)",
          width: "330px",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "20px",
            overflow: "hidden",
            boxShadow: "0 32px 80px rgba(0,0,0,0.55), 0 0 0 1px rgba(99,102,241,0.2)",
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Window chrome */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "12px 16px",
              borderBottom: "1px solid rgba(255,255,255,0.07)",
              background: "rgba(255,255,255,0.03)",
            }}
          >
            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#EF4444" }} />
            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#F59E0B" }} />
            <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#10B981" }} />
            <div
              style={{
                marginLeft: "auto",
                marginRight: "auto",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "6px",
                padding: "3px 10px",
                fontSize: "9px",
                color: "rgba(255,255,255,0.3)",
                fontFamily: "monospace",
                display: "flex",
              }}
            >
              {SiteConfig.publicAppUrl}
            </div>
          </div>

          {/* App body */}
          <div style={{ display: "flex", height: "260px" }}>
            {/* Sidebar */}
            <div
              style={{
                width: "80px",
                borderRight: "1px solid rgba(255,255,255,0.07)",
                padding: "12px 8px",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <div
                style={{
                  fontSize: "8px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  color: "rgba(255,255,255,0.25)",
                  marginBottom: "6px",
                }}
              >
                Blocks
              </div>
              {["Text", "Button", "Image", "Divider", "Column"].map(b => (
                <div
                  key={b}
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    borderRadius: "6px",
                    padding: "4px 8px",
                    fontSize: "9px",
                    color: "rgba(255,255,255,0.4)",
                    textAlign: "center",
                    display: "flex",
                    justifyContent: "center",
                  }}
                >
                  {b}
                </div>
              ))}
            </div>

            {/* Canvas */}
            <div
              style={{
                flex: 1,
                background: "rgba(0,0,0,0.25)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "12px",
              }}
            >
              <div
                style={{
                  width: "100%",
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "12px",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {/* Email header */}
                <div
                  style={{
                    background: "linear-gradient(135deg, #6366F1, #4F46E5)",
                    padding: "16px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <div
                    style={{ height: "7px", width: "80%", borderRadius: "4px", background: "rgba(255,255,255,0.3)" }}
                  />
                  <div
                    style={{ height: "5px", width: "55%", borderRadius: "4px", background: "rgba(255,255,255,0.15)" }}
                  />
                </div>
                {/* Email body */}
                <div style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "5px" }}>
                  <div
                    style={{ height: "5px", width: "100%", borderRadius: "3px", background: "rgba(255,255,255,0.1)" }}
                  />
                  <div
                    style={{ height: "5px", width: "85%", borderRadius: "3px", background: "rgba(255,255,255,0.08)" }}
                  />
                  <div
                    style={{ height: "5px", width: "70%", borderRadius: "3px", background: "rgba(255,255,255,0.08)" }}
                  />
                  <div
                    style={{
                      marginTop: "8px",
                      height: "20px",
                      width: "70px",
                      borderRadius: "6px",
                      background: "linear-gradient(90deg, #6366F1, #06B6D4)",
                      display: "flex",
                      alignSelf: "center",
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "10px 16px",
              borderTop: "1px solid rgba(255,255,255,0.07)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                fontSize: "9px",
                color: "rgba(255,255,255,0.35)",
              }}
            >
              <div
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  background: "#10B981",
                  boxShadow: "0 0 6px #10B981",
                }}
              />
              Live preview
            </div>
            <div
              style={{
                background: "linear-gradient(135deg, #6366F1, #4F46E5)",
                borderRadius: "8px",
                padding: "5px 12px",
                fontSize: "9px",
                fontWeight: 700,
                color: "white",
                display: "flex",
              }}
            >
              Send Email →
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
