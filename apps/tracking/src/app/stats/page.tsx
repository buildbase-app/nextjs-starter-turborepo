import { headers } from "next/headers";
import { getLinkByDomainKey, getClickCount, getClicksByGroup } from "@cms/database";

interface StatsPageProps {
  searchParams: Promise<{ key?: string }>;
}

export default async function StatsPage({ searchParams }: StatsPageProps) {
  const { key } = await searchParams;
  const headersList = await headers();
  const host = headersList.get("host")?.split(":")[0] || "mtiny.link";

  if (!key) {
    return renderError("No link key provided");
  }

  const link = await getLinkByDomainKey(host, key);

  if (!link || !link.publicStats) {
    return renderError("Stats are not available for this link");
  }

  const filters = {
    workspaceId: (link as unknown as { workspaceId: string }).workspaceId || "",
    linkId: link.id,
  };

  const [totalClicks, countries, devices, referrers] = await Promise.all([
    getClickCount(filters),
    getClicksByGroup(filters, "country"),
    getClicksByGroup(filters, "device"),
    getClicksByGroup(filters, "referer"),
  ]);

  return (
    <html>
      <head>
        <title>Stats: {link.shortLink}</title>
        <meta name="robots" content="noindex" />
      </head>
      <body style={styles.body}>
        <div style={styles.container}>
          <h1 style={styles.heading}>Link Stats</h1>
          <div style={styles.linkInfo}>
            <p style={styles.shortLink}>{link.shortLink}</p>
            <p style={styles.destination}>{link.url}</p>
          </div>

          <div style={styles.statCard}>
            <span style={styles.statValue}>{totalClicks.toLocaleString()}</span>
            <span style={styles.statLabel}>Total Clicks</span>
          </div>

          {renderTable("Top Countries", countries)}
          {renderTable("Top Devices", devices)}
          {renderTable("Top Referrers", referrers)}
        </div>
      </body>
    </html>
  );
}

function renderError(message: string) {
  return (
    <html>
      <head>
        <title>Stats Not Available</title>
      </head>
      <body style={styles.body}>
        <div style={styles.container}>
          <h1 style={styles.heading}>{message}</h1>
        </div>
      </body>
    </html>
  );
}

function renderTable(title: string, data: Array<{ key: string; clicks: number }>) {
  if (!data.length) return null;
  return (
    <div style={styles.section}>
      <h2 style={styles.sectionTitle}>{title}</h2>
      <table style={styles.table}>
        <tbody>
          {data.map(row => (
            <tr key={row.key} style={styles.tableRow}>
              <td style={styles.tableCell}>{row.key}</td>
              <td style={styles.tableCellRight}>{row.clicks.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  body: {
    margin: 0,
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    backgroundColor: "#f5f5f5",
    color: "#333",
  },
  container: {
    maxWidth: 600,
    margin: "40px auto",
    padding: "0 20px",
  },
  heading: {
    fontSize: 24,
    fontWeight: 600,
    marginBottom: 20,
  },
  linkInfo: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
    border: "1px solid #e0e0e0",
  },
  shortLink: {
    fontWeight: 600,
    fontSize: 16,
    margin: "0 0 4px",
  },
  destination: {
    fontSize: 14,
    color: "#666",
    margin: 0,
    wordBreak: "break-all" as const,
  },
  statCard: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 20,
    marginBottom: 20,
    border: "1px solid #e0e0e0",
    textAlign: "center" as const,
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
  },
  statValue: {
    fontSize: 36,
    fontWeight: 700,
  },
  statLabel: {
    fontSize: 14,
    color: "#666",
    marginTop: 4,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 600,
    marginBottom: 8,
  },
  table: {
    width: "100%",
    backgroundColor: "#fff",
    borderRadius: 8,
    border: "1px solid #e0e0e0",
    borderCollapse: "collapse" as const,
  },
  tableRow: {
    borderBottom: "1px solid #f0f0f0",
  },
  tableCell: {
    padding: "10px 12px",
    fontSize: 14,
  },
  tableCellRight: {
    padding: "10px 12px",
    fontSize: 14,
    textAlign: "right" as const,
    fontWeight: 600,
  },
};
