export default async function CloakedPage({ searchParams }: { searchParams: Promise<{ url?: string }> }) {
  const params = await searchParams;
  const url = params.url;

  if (!url) {
    return <div>Invalid URL</div>;
  }

  return (
    <iframe
      src={url}
      style={{
        width: "100%",
        height: "100vh",
        border: "none",
        margin: 0,
        padding: 0,
      }}
      title="Cloaked content"
    />
  );
}
