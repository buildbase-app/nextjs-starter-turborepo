import { getLinkByDomainKey } from "@cms/database";
import { headers } from "next/headers";

export default async function InspectPage({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key } = await searchParams;
  const headersList = await headers();
  const host = headersList.get("host")?.split(":")[0] || "mtiny.link";

  if (!key) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <p style={styles.error}>Invalid link.</p>
        </div>
      </div>
    );
  }

  const link = await getLinkByDomainKey(host, key.toLowerCase());

  if (!link) {
    return (
      <div style={styles.container}>
        <div style={styles.card}>
          <h2 style={styles.heading}>Link Not Found</h2>
          <p style={styles.muted}>
            The link{" "}
            <strong>
              {host}/{key}
            </strong>{" "}
            does not exist.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <p style={styles.label}>Short Link</p>
        <p style={styles.shortLink}>{link.shortLink}</p>

        <div style={styles.divider} />

        <p style={styles.label}>Destination</p>
        <a href={link.url} style={styles.url} rel="noopener noreferrer">
          {link.url}
        </a>

        {link.title && (
          <>
            <p style={{ ...styles.label, marginTop: "16px" }}>Title</p>
            <p style={styles.value}>{link.title}</p>
          </>
        )}

        {link.description && (
          <>
            <p style={{ ...styles.label, marginTop: "16px" }}>Description</p>
            <p style={styles.value}>{link.description}</p>
          </>
        )}

        <div style={styles.divider} />

        <div style={styles.statsRow}>
          <div>
            <p style={styles.label}>Clicks</p>
            <p style={styles.stat}>{link.clicks.toLocaleString()}</p>
          </div>
          <div>
            <p style={styles.label}>Created</p>
            <p style={styles.stat}>{new Date(link.createdAt).toLocaleDateString()}</p>
          </div>
        </div>

        <a href={link.shortLink} style={styles.button}>
          Visit Link
        </a>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "100vh",
    fontFamily: "system-ui, -apple-system, sans-serif",
    backgroundColor: "#f9fafb",
    padding: "16px",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: "12px",
    padding: "32px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
    maxWidth: "480px",
    width: "100%",
  },
  heading: {
    margin: "0 0 8px",
    fontSize: "20px",
    fontWeight: 600,
  },
  label: {
    margin: "0 0 4px",
    fontSize: "12px",
    fontWeight: 500,
    color: "#6b7280",
    textTransform: "uppercase" as const,
    letterSpacing: "0.05em",
  },
  shortLink: {
    margin: 0,
    fontSize: "18px",
    fontWeight: 600,
    fontFamily: "monospace",
    color: "#111827",
  },
  url: {
    fontSize: "14px",
    color: "#2563eb",
    wordBreak: "break-all" as const,
    textDecoration: "none",
  },
  value: {
    margin: 0,
    fontSize: "14px",
    color: "#374151",
  },
  muted: {
    margin: 0,
    fontSize: "14px",
    color: "#6b7280",
  },
  error: {
    margin: 0,
    fontSize: "14px",
    color: "#dc2626",
  },
  divider: {
    borderTop: "1px solid #e5e7eb",
    margin: "20px 0",
  },
  statsRow: {
    display: "flex",
    gap: "32px",
    marginBottom: "24px",
  },
  stat: {
    margin: 0,
    fontSize: "20px",
    fontWeight: 600,
    color: "#111827",
  },
  button: {
    display: "block",
    textAlign: "center" as const,
    padding: "10px",
    backgroundColor: "#111827",
    color: "#fff",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: 500,
    textDecoration: "none",
  },
};
