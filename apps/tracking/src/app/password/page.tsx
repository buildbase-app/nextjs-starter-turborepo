export default async function PasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ domain?: string; key?: string; error?: string }>;
}) {
  const { domain, key, error } = await searchParams;

  if (!domain || !key) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          fontFamily: "system-ui",
        }}
      >
        <p>Invalid link.</p>
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        fontFamily: "system-ui",
        backgroundColor: "#f9fafb",
      }}
    >
      <div
        style={{
          backgroundColor: "#fff",
          borderRadius: "12px",
          padding: "32px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
          maxWidth: "400px",
          width: "100%",
        }}
      >
        <h2 style={{ margin: "0 0 8px", fontSize: "20px", fontWeight: 600 }}>Password Required</h2>
        <p style={{ margin: "0 0 24px", color: "#6b7280", fontSize: "14px" }}>
          This link is password protected. Enter the password to continue.
        </p>

        {error && (
          <div
            style={{
              backgroundColor: "#fef2f2",
              border: "1px solid #fecaca",
              borderRadius: "8px",
              padding: "12px",
              marginBottom: "16px",
              color: "#dc2626",
              fontSize: "14px",
            }}
          >
            Incorrect password. Please try again.
          </div>
        )}

        <form action="/api/verify-password" method="POST">
          <input type="hidden" name="domain" value={domain} />
          <input type="hidden" name="key" value={key} />

          <label
            htmlFor="password"
            style={{ display: "block", fontSize: "14px", fontWeight: 500, marginBottom: "6px" }}
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            name="password"
            required
            autoFocus
            placeholder="Enter password"
            style={{
              width: "100%",
              padding: "10px 12px",
              border: "1px solid #d1d5db",
              borderRadius: "8px",
              fontSize: "14px",
              outline: "none",
              boxSizing: "border-box",
            }}
          />

          <button
            type="submit"
            style={{
              width: "100%",
              marginTop: "16px",
              padding: "10px",
              backgroundColor: "#111827",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              fontSize: "14px",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Continue
          </button>
        </form>
      </div>
    </div>
  );
}
